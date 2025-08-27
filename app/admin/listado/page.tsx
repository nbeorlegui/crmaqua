'use client';

import useSWR from 'swr';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Calendar, ChevronDown, Filter, RotateCcw, Eye, X,
} from 'lucide-react';

const fetcher = (u: string) => fetch(u).then(r => r.json());

/* ========= TYPES ========= */
type Lead = {
  id?: string;
  fecha: string;
  nombre?: string;
  provincia?: string;
  vendedor?: string;
  interes?: string;
  lugar?: string;
  contactado?: string;  // "si" | "no" | "—" | variantes
  estado?: string;      // Interesado | No interesado | Curioso | —
  capital?: string | number;
  email?: string;
  telefono?: string;
  wpp?: string;         // "Whatsapp" | "Llamado" | "—"
  notas?: string;
};

/* ========= HELPERS ========= */
const fmtDateTime = (iso?: string) => {
  if (!iso) return '';
  const d = new Date(iso); if (isNaN(d.getTime())) return iso;
  const p = (n:number)=> String(n).padStart(2,'0');
  return `${p(d.getDate())}/${p(d.getMonth()+1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
};
function vendorPillClass(v?: string): string {
  const s = (v ?? '').trim().toLowerCase();
  if (!s) return 'badge badge--empty';
  if (s.includes('franco'))   return 'badge badge--franco';
  if (s.includes('fernando')) return 'badge badge--fernando';
  return 'badge badge--empty';
}
function toBoolLabel(v?: string) {
  const s = (v ?? '').trim().toLowerCase();
  if (!s || s === '—' || s === '-') return '—';
  if (['si','sí','s','true','1','yes'].includes(s)) return 'si';
  if (['no','n','false','0'].includes(s)) return 'no';
  return '—';
}
function toWppLabel(v?: string) {
  const s = (v ?? '').trim().toLowerCase();
  if (!s || s === '—' || s === '-') return '—';
  if (s.startsWith('whats')) return 'Whatsapp';
  if (s.startsWith('llam'))  return 'Llamado';
  return '—';
}
function cleanDigits(s?: string) { return (s ?? '').replace(/[^\d+]/g, ''); }
function isMobile() {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /Mobi|Android|iPhone|iPad|iPod|Opera Mini|IEMobile/i.test(ua) || (navigator as any).maxTouchPoints > 1;
}

/** ⛳ Ajustá esta URL a tu Apps Script / API */
const UPDATE_URL = process.env.NEXT_PUBLIC_APPSCRIPT_UPDATE_URL || '/api/leads/update';

/** Guarda un campo puntual del lead (Apps Script / API) */
async function saveLeadField(lead: Lead, field: keyof Lead, value: any) {
  const id = lead.id || `${lead.fecha}-${lead.email || lead.telefono || lead.nombre}`;
  await fetch(UPDATE_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, field, value }),
  });
}

/* ========= PAGE ========= */
export default function ListadoGeneralPage() {
  const router = useRouter();

  // 1) redirección por rol (si entra un vendedor acá, va a su dashboard)
  const { data: sessionResp } = useSWR('/api/session', fetcher);
  useEffect(() => {
    const role = sessionResp?.session?.role;
    if (role === 'vendor') router.replace('/vendedor/dashboard-vendedor');
  }, [sessionResp, router]);

  // 2) datos
  const { data, mutate } = useSWR<{ items: Lead[] }>(
    '/api/leads?limit=5000',
    fetcher,
    { refreshInterval: 60_000 }
  );

  const rows: Lead[] = useMemo(
    () => (data?.items ?? []).slice().sort((a,b) => (a.fecha > b.fecha ? -1 : 1)),
    [data]
  );

  // opciones únicas
  const provincias = useMemo(() => Array.from(new Set(rows.map(r => (r.provincia ?? '').trim()).filter(Boolean))).sort(), [rows]);
  const intereses  = useMemo(() => Array.from(new Set(rows.map(r => (r.interes   ?? '').trim()).filter(Boolean))).sort(), [rows]);
  const lugares    = useMemo(() => Array.from(new Set(rows.map(r => (r.lugar     ?? '').trim()).filter(Boolean))).sort(), [rows]);
  const estadosOpt = ['Interesado', 'No interesado', 'Curioso', '—'] as const;
  const wppOpt     = ['Whatsapp', 'Llamado', '—'] as const;

  // filtros UI
  type Vend = 'Todos' | 'Franco Distefano' | 'Fernando Tijeras' | 'Sin asignar';
  const [vend, setVend] = useState<Vend>('Todos');
  const [prov, setProv] = useState<string>('');
  const [inter, setInter] = useState<string>('');
  const [lug, setLug] = useState<string>('');
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [cont, setCont] = useState<'Todos'|'si'|'no'|'—'>('Todos');

  const [applied, setApplied] = useState({
    vend: 'Todos' as Vend, prov: '', inter: '', lug: '',
    cont: 'Todos' as 'Todos'|'si'|'no'|'—', desde: '', hasta: ''
  });

  function inRange(r: Lead, d1?:string, d2?:string) {
    if (!d1 && !d2) return true;
    const t = new Date(r.fecha).getTime();
    if (d1 && t < new Date(d1 + 'T00:00:00').getTime()) return false;
    if (d2 && t > new Date(d2 + 'T23:59:59').getTime()) return false;
    return true;
  }
  function matchesVendor(r:Lead, v: Vend) {
    if (v === 'Todos') return true;
    const vr = (r.vendedor ?? '').trim();
    if (v === 'Sin asignar') return vr === '';
    return vr === v;
  }
  function matchesContact(r:Lead, c: 'Todos'|'si'|'no'|'—') {
    if (c === 'Todos') return true;
    return toBoolLabel(r.contactado) === c;
  }

  const filtered = useMemo(() => rows.filter(r =>
    matchesVendor(r, applied.vend) &&
    (!applied.prov  || (r.provincia ?? '').trim() === applied.prov) &&
    (!applied.inter || (r.interes   ?? '').trim() === applied.inter) &&
    (!applied.lug   || (r.lugar     ?? '').trim() === applied.lug) &&
    matchesContact(r, applied.cont) &&
    inRange(r, applied.desde, applied.hasta)
  ), [rows, applied]);

  // paginación
  const PER_PAGE = 12;
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [applied, rows]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const pageRows = useMemo(() => filtered.slice((page-1)*PER_PAGE, (page-1)*PER_PAGE + PER_PAGE), [filtered, page]);

  // modal detalle
  const [detail, setDetail] = useState<Lead | null>(null);
  function closeModal() { setDetail(null); }

  // guardado por fila
  const [savingKey, setSavingKey] = useState<string | null>(null);
  function keyFor(lead: Lead) {
    return lead.id || `${lead.fecha}-${lead.email || lead.telefono || lead.nombre}`;
  }

  async function handleUpdate(lead: Lead, field: keyof Lead, value: any) {
    const k = keyFor(lead);
    setSavingKey(`${k}:${String(field)}`);
    mutate(curr => {
      if (!curr) return curr;
      const next = { ...curr };
      next.items = curr.items.map(it => (keyFor(it) === k ? { ...it, [field]: value } : it));
      return next;
    }, { revalidate: false });

    try { await saveLeadField(lead, field, value); mutate(); }
    finally { setSavingKey(null); }
  }

  function handleEmailClick(email?: string) {
    if (!email) return; window.location.href = `mailto:${email}`;
  }
  function handlePhoneClick(phone?: string) {
    if (!phone) return;
    const digits = cleanDigits(phone);
    if (isMobile()) window.location.href = `tel:${digits}`;
    else window.open(`https://wa.me/${digits.startsWith('+') ? digits.slice(1) : digits}`, '_blank', 'noopener,noreferrer');
  }

  return (
    <>
      <LoadingOverlay show={!data} text="Cargando datos…" />

      <div className="space-y-4">
        {/* Filtros */}
        <div className="rounded-2xl shadow-lg border border-cyan-100/70 bg-white/90 backdrop-blur px-4 md:px-6 py-4">
          <div className="grid gap-3 md:grid-cols-6">
            {/* Vendedor */}
            <SelectField label="Vendedor" value={vend} onChange={v=>setVend(v as any)}>
              <option>Todos</option>
              <option>Franco Distefano</option>
              <option>Fernando Tijeras</option>
              <option>Sin asignar</option>
            </SelectField>

            {/* Provincia */}
            <SelectField label="Provincia" value={prov} onChange={setProv}>
              <option value="">Todas</option>
              {provincias.map(p => <option key={p} value={p}>{p}</option>)}
            </SelectField>

            {/* Interés */}
            <SelectField label="Interés" value={inter} onChange={setInter}>
              <option value="">Todos</option>
              {intereses.map(p => <option key={p} value={p}>{p}</option>)}
            </SelectField>

            {/* Lugar */}
            <SelectField label="Lugar físico" value={lug} onChange={setLug}>
              <option value="">Todos</option>
              {lugares.map(p => <option key={p} value={p}>{p}</option>)}
            </SelectField>

            {/* Contactado */}
            <SelectField label="Contactado" value={cont} onChange={v=>setCont(v as any)}>
              <option>Todos</option>
              <option value="si">si</option>
              <option value="no">no</option>
              <option value="—">—</option>
            </SelectField>

            {/* Fechas */}
            <DateField label="Desde" value={desde} onChange={setDesde} />
            <DateField label="Hasta" value={hasta} onChange={setHasta} />

            {/* acciones */}
            <div className="md:col-span-2 flex items-end gap-2">
              <button
                onClick={() => setApplied({ vend, prov, inter, lug, cont, desde, hasta })}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0693e3] text-white px-4 py-2 shadow hover:brightness-95 active:brightness-90 focus:outline-none focus:ring-4 focus:ring-[#0693e3]/30 transition"
              >
                <Filter size={16} /> Aplicar
              </button>
              <button
                onClick={() => { setVend('Todos'); setProv(''); setInter(''); setLug(''); setCont('Todos'); setDesde(''); setHasta(''); setApplied({ vend:'Todos', prov:'', inter:'', lug:'', cont:'Todos', desde:'', hasta:'' }); }}
                className="inline-flex items-center gap-2 rounded-xl border border-cyan-200/80 text-[#f97316] px-4 py-2 bg-white hover:bg-cyan-50/50 active:bg-cyan-50 focus:outline-none focus:ring-4 focus:ring-[#f97316]/20 transition"
              >
                <RotateCcw size={16} /> Limpiar
              </button>
            </div>
          </div>
        </div>

        {/* Tabla */}
        <div className="table-wrap">
          <div className="px-4 py-3 bg-gradient-to-r from-blue-50 to-cyan-50 border-b">
            <h2 className="font-semibold">Listado (últimos {filtered.length} leads)</h2>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-[1600px] w-full">
              <thead className="table-head">
                <tr>
                  <th className="th w-[90px]">Ver</th>
                  <th className="th">Fecha & Hora</th>
                  <th className="th">Nombre</th>
                  <th className="th">Provincia</th>
                  <th className="th">Vendedor</th>
                  <th className="th">Interés</th>
                  <th className="th">Lugar físico</th>
                  <th className="th">Capital (USD)</th>
                  <th className="th">Contactado</th>
                  <th className="th">WPP</th>
                  <th className="th">Email lead</th>
                  <th className="th">Teléfono lead</th>
                  <th className="th">Estado</th>
                  <th className="th">Notas</th>
                </tr>
              </thead>

              <tbody>
                {pageRows.map((r, i) => {
                  const k = keyFor(r);
                  return (
                    <tr key={`${r.fecha}-${i}`} className="tr">
                      <td className="td">
                        <button
                          onClick={() => setDetail(r)}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[13px] ring-1 ring-[#0693e3]/40 text-[#0693e3] hover:bg-[#0693e3]/10 active:bg-[#0693e3]/15 transition"
                          title="Ver detalle"
                        >
                          <Eye size={16} /> Ver
                        </button>
                      </td>

                      <td className="td">{fmtDateTime(r.fecha)}</td>
                      <td className="td">{r.nombre ?? ''}</td>
                      <td className="td uppercase tracking-wide text-slate-700">{r.provincia ?? ''}</td>
                      <td className="td"><span className={vendorPillClass(r.vendedor)}>{r.vendedor || 'Sin asignar'}</span></td>
                      <td className="td">{r.interes ?? ''}</td>
                      <td className="td">{r.lugar ?? ''}</td>
                      <td className="td">{r.capital ?? ''}</td>

                      <td className="td">
                        <div className="relative inline-block">
                          <select
                            value={toBoolLabel(r.contactado)}
                            onChange={e => handleUpdate(r, 'contactado', e.target.value)}
                            className="appearance-none rounded-lg bg-slate-50 border border-slate-300 px-3 py-1.5 pr-8 text-sm focus:border-[#0693e3] focus:ring-2 focus:ring-[#0693e3]/20"
                          >
                            <option value="—">—</option>
                            <option value="si">si</option>
                            <option value="no">no</option>
                          </select>
                          <ChevronDown size={14} className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-slate-500" />
                        </div>
                      </td>

                      <td className="td">
                        <div className="relative inline-block">
                          <select
                            value={toWppLabel(r.wpp)}
                            onChange={(e) => handleUpdate(r, 'wpp', e.target.value)}
                            className="appearance-none rounded-lg bg-slate-50 border border-slate-300 px-3 py-1.5 pr-8 text-sm focus:border-[#0693e3] focus:ring-2 focus:ring-[#0693e3]/20"
                          >
                            {wppOpt.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                          </select>
                          <ChevronDown size={14} className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-slate-500" />
                        </div>
                      </td>

                      <td className="td">
                        {r.email ? (
                          <button
                            onClick={() => handleEmailClick(r.email)}
                            className="rounded-full bg-blue-50 text-blue-700 px-3 py-1 text-xs ring-1 ring-blue-200 hover:bg-blue-100"
                            title={r.email}
                          >
                            {r.email}
                          </button>
                        ) : '—'}
                      </td>

                      <td className="td">
                        {r.telefono ? (
                          <button
                            onClick={() => handlePhoneClick(r.telefono)}
                            className="rounded-full bg-slate-100 text-slate-800 px-3 py-1 text-xs ring-1 ring-slate-300 hover:bg-slate-200"
                            title="Clic para contactar"
                          >
                            {r.telefono}
                          </button>
                        ) : '—'}
                      </td>

                      <td className="td">
                        <div className="relative inline-block">
                          <select
                            value={(r.estado && (estadosOpt as readonly string[]).includes(r.estado)) ? r.estado : '—'}
                            onChange={(e) => handleUpdate(r, 'estado', e.target.value)}
                            className="appearance-none rounded-lg bg-slate-50 border border-slate-300 px-3 py-1.5 pr-8 text-sm focus:border-[#0693e3] focus:ring-2 focus:ring-[#0693e3]/20"
                          >
                            {estadosOpt.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                          </select>
                          <ChevronDown size={14} className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-slate-500" />
                        </div>
                      </td>

                      <td className="td">
                        <textarea
                          defaultValue={r.notas ?? ''}
                          placeholder="Agregar notas..."
                          onBlur={(e) => {
                            if (e.currentTarget.value !== (r.notas ?? '')) {
                              handleUpdate(r, 'notas', e.currentTarget.value);
                            }
                          }}
                          className="w-[260px] min-h-[42px] rounded-lg bg-white border border-slate-300 px-3 py-2 text-sm focus:border-[#0693e3] focus:ring-2 focus:ring-[#0693e3]/20"
                        />
                      </td>
                    </tr>
                  );
                })}

                {!pageRows.length && (
                  <tr>
                    <td className="px-4 py-8 text-center text-sm text-slate-500" colSpan={14}>
                      Sin datos para mostrar.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between px-4 py-3 border-t text-sm bg-white/60">
            <div>
              Mostrando <strong>{filtered.length ? (page - 1) * PER_PAGE + 1 : 0}–{Math.min(filtered.length, page * PER_PAGE)}</strong> de <strong>{filtered.length}</strong>
            </div>
            <div className="flex gap-2">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} className="btn-ghost" disabled={page === 1}>«</button>
              <span className="px-2 select-none">{page}/{totalPages}</span>
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} className="btn-ghost" disabled={page === totalPages}>»</button>
            </div>
          </div>
        </div>

        {/* MODAL detalle */}
        {detail && (
          <>
            <div className="fixed inset-0 bg-black/40 z-50" onClick={closeModal} />
            <div role="dialog" aria-modal="true" className="fixed z-50 left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[min(92vw,920px)]">
              <div className="rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200 overflow-hidden">
                <div className="flex items-center justify-between px-5 py-3 bg-gradient-to-r from-blue-50 to-cyan-50 border-b">
                  <div className="font-semibold">Detalle del lead</div>
                  <button onClick={closeModal} className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-slate-100" aria-label="Cerrar">
                    <X size={18} />
                  </button>
                </div>

                <div className="px-5 py-4 max-h-[72vh] overflow-auto">
                  <div className="grid sm:grid-cols-2 gap-x-6 gap-y-3">
                    <Field label="Fecha & hora" value={fmtDateTime(detail.fecha)} />
                    <Field label="Nombre" value={detail.nombre} />
                    <Field label="Provincia" value={detail.provincia} />
                    <Field label="Vendedor" value={<span className={vendorPillClass(detail.vendedor)}>{detail.vendedor || 'Sin asignar'}</span>} />
                    <Field label="Interés" value={detail.interes} />
                    <Field label="Lugar físico" value={detail.lugar} />
                    <Field label="Capital (USD)" value={detail.capital} />

                    <div>
                      <div className="text-[12px] text-slate-500">Contactado</div>
                      <div className="relative mt-0.5 inline-block">
                        <select
                          value={toBoolLabel(detail.contactado)}
                          onChange={e => { handleUpdate(detail, 'contactado', e.target.value); setDetail(d => d && ({ ...d, contactado: e.target.value })); }}
                          className="appearance-none rounded-lg bg-slate-50 border border-slate-300 px-3 py-1.5 pr-8 text-sm focus:border-[#0693e3] focus:ring-2 focus:ring-[#0693e3]/20"
                        >
                          <option value="—">—</option>
                          <option value="si">si</option>
                          <option value="no">no</option>
                        </select>
                        <ChevronDown size={14} className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-slate-500" />
                      </div>
                    </div>

                    <div>
                      <div className="text-[12px] text-slate-500">WPP</div>
                      <div className="relative mt-0.5 inline-block">
                        <select
                          value={toWppLabel(detail.wpp)}
                          onChange={e => { handleUpdate(detail, 'wpp', e.target.value); setDetail(d => d && ({ ...d, wpp: e.target.value })); }}
                          className="appearance-none rounded-lg bg-slate-50 border border-slate-300 px-3 py-1.5 pr-8 text-sm focus:border-[#0693e3] focus:ring-2 focus:ring-[#0693e3]/20"
                        >
                          <option value="Whatsapp">Whatsapp</option>
                          <option value="Llamado">Llamado</option>
                          <option value="—">—</option>
                        </select>
                        <ChevronDown size={14} className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-slate-500" />
                      </div>
                    </div>

                    <div className="sm:col-span-2">
                      <div className="text-[12px] text-slate-500">Notas</div>
                      <textarea
                        defaultValue={detail.notas ?? ''}
                        placeholder="Agregar notas..."
                        onBlur={(e) => {
                          if (e.currentTarget.value !== (detail.notas ?? '')) {
                            handleUpdate(detail, 'notas', e.currentTarget.value);
                            setDetail(d => d && ({ ...d, notas: e.currentTarget.value }));
                          }
                        }}
                        className="mt-0.5 w-full min-h-[90px] rounded-lg bg-white border border-slate-300 px-3 py-2 text-sm focus:border-[#0693e3] focus:ring-2 focus:ring-[#0693e3]/20"
                      />
                    </div>
                  </div>
                </div>

                <div className="px-5 py-3 bg-slate-50/70 border-t">
                  <div className="flex justify-end">
                    <button onClick={closeModal} className="inline-flex items-center rounded-xl text-white px-4 py-2" style={{ backgroundColor: '#0693e3' }}>
                      Cerrar
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}

/* ===== small UI bits ===== */

function LoadingOverlay({ show, text }:{ show:boolean; text?:string }) {
  if (!show) return null;
  return (
    <div className="fixed inset-0 z-40 grid place-items-center bg-white/70">
      <div className="flex items-center gap-3 text-[#0693e3]">
        <span className="h-5 w-5 rounded-full border-2 border-current border-t-transparent animate-spin" />
        <span className="font-medium">{text ?? 'Cargando...'}</span>
      </div>
    </div>
  );
}

function Field({ label, value }: { label: string; value?: React.ReactNode }) {
  return (
    <div>
      <div className="text-[12px] text-slate-500">{label}</div>
      <div className="mt-0.5 text-[15px] text-slate-900">{value ?? '—'}</div>
    </div>
  );
}
function SelectField({ label, value, onChange, children }:{ label: string; value: string; onChange: (v: string)=>void; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs text-slate-500 mb-1">{label}</label>
      <div className="relative">
        <select value={value} onChange={(e)=>onChange(e.target.value)} className="w-full appearance-none rounded-xl bg-cyan-50/60 border border-cyan-200/70 px-3 py-2 pr-9 text-slate-800 outline-none focus:border-[#0693e3] focus:bg-white focus:ring-4 focus:ring-[#0693e3]/20 transition">
          {children}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
      </div>
    </div>
  );
}
function DateField({ label, value, onChange }:{ label:string; value:string; onChange:(v:string)=>void }) {
  return (
    <div>
      <label className="block text-xs text-slate-500 mb-1">{label}</label>
      <div className="relative">
        <input type="date" value={value} onChange={e=>onChange(e.target.value)} className="w-full rounded-xl bg-cyan-50/60 border border-cyan-200/70 px-3 py-2 pr-9 text-slate-800 outline-none focus:border-[#0693e3] focus:bg-white focus:ring-4 focus:ring-[#0693e3]/20 transition" />
        <Calendar className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
      </div>
    </div>
  );
}
