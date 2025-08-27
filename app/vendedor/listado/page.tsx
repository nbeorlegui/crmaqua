'use client';

import useSWR from 'swr';
import { useEffect, useMemo, useState } from 'react';
import {
  Calendar, ChevronDown, Filter, RotateCcw, Eye, X,
  Users, CalendarDays, CalendarRange, PhoneOff, UserX,
} from 'lucide-react';

import type { LucideIcon } from 'lucide-react';

/* ===== Helpers seguros (única definición) ===== */
function cleanDigits(s: unknown): string {
  const str = typeof s === 'string' ? s : String(s ?? '');
  return str.replace(/[^\d+]/g, ''); // deja dígitos y '+'
}

function isMobile(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /Mobi|Android|iPhone|iPad|iPod|Opera Mini|IEMobile/i.test(ua)
    || (navigator as any).maxTouchPoints > 1;
}

function handlePhoneClick(phone?: string | number) {
  if (!phone) return;
  const digits = cleanDigits(phone);
  if (!digits) return;

  if (isMobile()) {
    window.location.href = `tel:${digits}`;
  } else {
    const to = digits.startsWith('+') ? digits.slice(1) : digits;
    window.open(`https://wa.me/${to}`, '_blank', 'noopener,noreferrer');
  }
}

// para KPIs
function isNoContact(v: unknown) {
  const s = String(v ?? '').trim().toLowerCase();
  return s === '' || s === '—' || s === 'no' || s === '0' || s === 'false';
}
/* ============================================== */

const BRAND = '#0693e3';
const fetcher = (url: string) => fetch(url).then(r => r.json());

type Lead = {
  id?: string;
  fecha: string;
  nombre?: string;
  provincia?: string;
  vendedor?: string;
  interes?: string;
  lugar?: string;
  contactado?: string;
  estado?: string;
  capital?: string | number;
  email?: string;
  telefono?: string;
  wpp?: string;
  notas?: string;
};

const fmtDateTime = (iso?: string) => {
  if (!iso) return '';
  const d = new Date(iso); if (isNaN(d.getTime())) return iso;
  const p = (n:number)=> String(n).padStart(2,'0');
  return `${p(d.getDate())}/${p(d.getMonth()+1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
};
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

// ajusta esta URL si usas Apps Script
const UPDATE_URL = process.env.NEXT_PUBLIC_APPSCRIPT_UPDATE_URL || '/api/leads/update';

async function saveLeadField(lead: Lead, field: keyof Lead, value: any) {
  const id = lead.id || `${lead.fecha}-${lead.email || lead.telefono || lead.nombre}`;
  await fetch(UPDATE_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, field, value }),
  });
}

export default function SellerListado() {
  const { data: sess } = useSWR<{ session?: { vendorName?: string } }>('/api/session', fetcher);
  const vendorName = (sess?.session?.vendorName ?? '').trim();

  const { data, mutate } = useSWR<{ items: Lead[] }>('/api/leads?limit=5000', fetcher, { refreshInterval: 60_000 });

  const rows: Lead[] = useMemo(
    () => (data?.items ?? [])
      .filter(r => (r.vendedor ?? '').trim() === vendorName)
      .slice().sort((a,b) => (a.fecha > b.fecha ? -1 : 1)),
    [data, vendorName]
  );

  const provincias = useMemo(() => Array.from(new Set(rows.map(r => (r.provincia ?? '').trim()).filter(Boolean))).sort(), [rows]);
  const intereses  = useMemo(() => Array.from(new Set(rows.map(r => (r.interes   ?? '').trim()).filter(Boolean))).sort(), [rows]);
  const lugares    = useMemo(() => Array.from(new Set(rows.map(r => (r.lugar     ?? '').trim()).filter(Boolean))).sort(), [rows]);
  const estadosOpt = ['Interesado', 'No interesado', 'Curioso', '—'] as const;
  const wppOpt     = ['Whatsapp', 'Llamado', '—'] as const;

  // filtros (sin vendedor)
  const [prov, setProv]   = useState<string>('');
  const [inter, setInter] = useState<string>('');
  const [lug, setLug]     = useState<string>('');
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [cont, setCont]   = useState<'Todos'|'si'|'no'|'—'>('Todos');

  const [applied, setApplied] = useState({ prov:'', inter:'', lug:'', cont:'Todos' as 'Todos'|'si'|'no'|'—', desde:'', hasta:'' });

  function inRange(r: Lead, d1?:string, d2?:string) {
    if (!d1 && !d2) return true;
    const t = new Date(r.fecha).getTime();
    if (d1 && t < new Date(d1 + 'T00:00:00').getTime()) return false;
    if (d2 && t > new Date(d2 + 'T23:59:59').getTime()) return false;
    return true;
  }
  function matchesContact(r:Lead, c: 'Todos'|'si'|'no'|'—') {
    if (c === 'Todos') return true;
    return toBoolLabel(r.contactado) === c;
  }

  const filtered = useMemo(() => rows.filter(r =>
    (!applied.prov  || (r.provincia ?? '').trim() === applied.prov) &&
    (!applied.inter || (r.interes   ?? '').trim() === applied.inter) &&
    (!applied.lug   || (r.lugar     ?? '').trim() === applied.lug) &&
    matchesContact(r, applied.cont) &&
    inRange(r, applied.desde, applied.hasta)
  ), [rows, applied]);

  // ====== KPIs (mismos del dashboard vendedor) ======
  const kpis = useMemo(() => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const last7 = new Date(now.getTime() - 7*24*3600*1000);
    return {
      total: filtered.length,
      hoy: filtered.filter(r => new Date(r.fecha) >= today).length,
      ult7: filtered.filter(r => new Date(r.fecha) >= last7).length,
      sinContacto: filtered.filter(r => isNoContact(r.contactado)).length,
      sinAsignar: 0, // siempre 0 porque ya está filtrado por vendedor
    };
  }, [filtered]);
  // ===================================================

  // paginación
  const PER_PAGE = 12;
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [applied, rows]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const pageRows = useMemo(() => filtered.slice((page-1)*PER_PAGE, (page-1)*PER_PAGE + PER_PAGE), [filtered, page]);

  const [detail, setDetail] = useState<Lead | null>(null);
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
    if (!email) return;
    window.location.href = `mailto:${email}`;
  }

  return (
    <div className="space-y-4">
      {/* ===== KPI CARDS ===== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <KpiCard title="Leads (selección)" value={kpis.total}        icon={Users}         tone="blue"   />
        <KpiCard title="Hoy"                 value={kpis.hoy}         icon={CalendarDays}  tone="orange" />
        <KpiCard title="Últimos 7 días"      value={kpis.ult7}        icon={CalendarRange} tone="blue"   />
        <KpiCard title="Sin contacto"        value={kpis.sinContacto} icon={PhoneOff}      tone="slate"  />
        <KpiCard title="Sin asignar"         value={kpis.sinAsignar}  icon={UserX}         tone="slate"  />
      </div>

      {/* Filtros (sin vendedor) */}
      <div className="rounded-2xl shadow-lg border border-cyan-100/70 bg-white/90 backdrop-blur px-4 md:px-6 py-4">
        <div className="grid gap-3 md:grid-cols-6">
          <SelectField label="Provincia" value={prov} onChange={setProv}>
            <option value="">Todas</option>
            {provincias.map(p => <option key={p} value={p}>{p}</option>)}
          </SelectField>
          <SelectField label="Interés" value={inter} onChange={setInter}>
            <option value="">Todos</option>
            {intereses.map(p => <option key={p} value={p}>{p}</option>)}
          </SelectField>
          <SelectField label="Lugar físico" value={lug} onChange={setLug}>
            <option value="">Todos</option>
            {lugares.map(p => <option key={p} value={p}>{p}</option>)}
          </SelectField>
          <SelectField label="Contactado" value={cont} onChange={v=>setCont(v as any)}>
            <option>Todos</option>
            <option value="si">si</option>
            <option value="no">no</option>
            <option value="—">—</option>
          </SelectField>
          <DateField label="Desde" value={desde} onChange={setDesde} />
          <DateField label="Hasta" value={hasta} onChange={setHasta} />
          <div className="md:col-span-2 flex items-end gap-2">
            <button
              onClick={() => setApplied({ prov, inter, lug, cont, desde, hasta })}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0693e3] text-white px-4 py-2 shadow hover:brightness-95 active:brightness-90 focus:outline-none focus:ring-4 focus:ring-[#0693e3]/30 transition"
            >
              <Filter size={16} /> Aplicar
            </button>
            <button
              onClick={() => { setProv(''); setInter(''); setLug(''); setCont('Todos'); setDesde(''); setHasta(''); setApplied({ prov:'', inter:'', lug:'', cont:'Todos', desde:'', hasta:'' }); }}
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
                    <td className="td">{r.interes ?? ''}</td>
                    <td className="td">{r.lugar ?? ''}</td>
                    <td className="td">{r.capital ?? ''}</td>
                    <td className="td">
                      <SelectMini value={toBoolLabel(r.contactado)} onChange={(v)=>handleUpdate(r,'contactado',v)} options={['—','si','no']} />
                      {savingKey === `${k}:contactado` && <SavingDot />}
                    </td>
                    <td className="td">
                      <SelectMini value={toWppLabel(r.wpp)} onChange={(v)=>handleUpdate(r,'wpp',v)} options={['Whatsapp','Llamado','—']} />
                      {savingKey === `${k}:wpp` && <SavingDot />}
                    </td>
                    <td className="td">
                      {r.email ? (
                        <button onClick={()=>handleEmailClick(r.email)} className="rounded-full bg-blue-50 text-blue-700 px-3 py-1 text-xs ring-1 ring-blue-200 hover:bg-blue-100">{r.email}</button>
                      ) : '—'}
                    </td>
                    <td className="td">
                      {r.telefono ? (
                        <button onClick={()=>handlePhoneClick(r.telefono)} className="rounded-full bg-slate-100 text-slate-800 px-3 py-1 text-xs ring-1 ring-slate-300 hover:bg-slate-200">{r.telefono}</button>
                      ) : '—'}
                    </td>
                    <td className="td">
                      <SelectMini value={(r.estado && (estadosOpt as readonly string[]).includes(r.estado)) ? r.estado : '—'} onChange={(v)=>handleUpdate(r,'estado',v)} options={estadosOpt as unknown as string[]} />
                      {savingKey === `${k}:estado` && <SavingDot />}
                    </td>
                    <td className="td">
                      <textarea
                        defaultValue={r.notas ?? ''}
                        placeholder="Agregar notas..."
                        onBlur={(e)=>{ if (e.currentTarget.value !== (r.notas ?? '')) handleUpdate(r,'notas',e.currentTarget.value); }}
                        className="w-[260px] min-h-[42px] rounded-lg bg-white border border-slate-300 px-3 py-2 text-sm focus:border-[#0693e3] focus:ring-2 focus:ring-[#0693e3]/20"
                      />
                      {savingKey === `${k}:notas` && <SavingDot />}
                    </td>
                  </tr>
                );
              })}
              {!pageRows.length && (
                <tr><td className="px-4 py-8 text-center text-sm text-slate-500" colSpan={13}>Sin datos para mostrar.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between px-4 py-3 border-t text-sm bg-white/60">
          <div>Mostrando <strong>{filtered.length ? (page - 1) * PER_PAGE + 1 : 0}–{Math.min(filtered.length, page * PER_PAGE)}</strong> de <strong>{filtered.length}</strong></div>
          <div className="flex gap-2">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} className="btn-ghost" disabled={page === 1}>«</button>
            <span className="px-2 select-none">{page}/{totalPages}</span>
            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} className="btn-ghost" disabled={page === totalPages}>»</button>
          </div>
        </div>
      </div>

      {/* MODAL detalle (editable) */}
      {detail && (
        <>
          <div className="fixed inset-0 bg-black/40 z-50" onClick={()=>setDetail(null)} />
          <div role="dialog" aria-modal="true" className="fixed z-50 left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[min(92vw,920px)]">
            <div className="rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200 overflow-hidden">
              <div className="flex items-center justify-between px-5 py-3 bg-gradient-to-r from-blue-50 to-cyan-50 border-b">
                <div className="font-semibold">Detalle del lead</div>
                <button onClick={()=>setDetail(null)} className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-slate-100" aria-label="Cerrar">
                  <X size={18} />
                </button>
              </div>
              <div className="px-5 py-4 max-h-[72vh] overflow-auto">
                <div className="grid sm:grid-cols-2 gap-x-6 gap-y-3">
                  <Field label="Fecha & hora" value={fmtDateTime(detail.fecha)} />
                  <Field label="Nombre" value={detail.nombre} />
                  <Field label="Provincia" value={detail.provincia} />
                  <Field label="Interés" value={detail.interes} />
                  <Field label="Lugar físico" value={detail.lugar} />
                  <Field label="Capital (USD)" value={detail.capital} />

                  <div>
                    <div className="text-[12px] text-slate-500">Contactado</div>
                    <SelectMini value={toBoolLabel(detail.contactado)} onChange={(v)=>{ handleUpdate(detail,'contactado',v); setDetail(d=>d&&({...d,contactado:v})); }} options={['—','si','no']} />
                  </div>
                  <div>
                    <div className="text-[12px] text-slate-500">WPP</div>
                    <SelectMini value={toWppLabel(detail.wpp)} onChange={(v)=>{ handleUpdate(detail,'wpp',v); setDetail(d=>d&&({...d,wpp:v})); }} options={['Whatsapp','Llamado','—']} />
                  </div>
                  <div>
                    <div className="text-[12px] text-slate-500">Email</div>
                    {detail.email ? (
                      <button onClick={()=>handleEmailClick(detail.email)} className="mt-0.5 rounded-full bg-blue-50 text-blue-700 px-3 py-1 text-xs ring-1 ring-blue-200 hover:bg-blue-100">{detail.email}</button>
                    ) : <div className="mt-0.5 text-[15px] text-slate-900">—</div>}
                  </div>
                  <div>
                    <div className="text-[12px] text-slate-500">Teléfono</div>
                    {detail.telefono ? (
                      <button onClick={()=>handlePhoneClick(detail.telefono)} className="mt-0.5 rounded-full bg-slate-100 text-slate-800 px-3 py-1 text-xs ring-1 ring-slate-300 hover:bg-slate-200">{detail.telefono}</button>
                    ) : <div className="mt-0.5 text-[15px] text-slate-900">—</div>}
                  </div>
                  <div>
                    <div className="text-[12px] text-slate-500">Estado</div>
                    <SelectMini value={(detail.estado && (estadosOpt as readonly string[]).includes(detail.estado)) ? detail.estado : '—'} onChange={(v)=>{ handleUpdate(detail,'estado',v); setDetail(d=>d&&({...d,estado:v})); }} options={estadosOpt as unknown as string[]} />
                  </div>
                  <div className="sm:col-span-2">
                    <div className="text-[12px] text-slate-500">Notas</div>
                    <textarea
                      defaultValue={detail.notas ?? ''}
                      placeholder="Agregar notas..."
                      onBlur={(e)=>{ if (e.currentTarget.value !== (detail.notas ?? '')) { handleUpdate(detail,'notas',e.currentTarget.value); setDetail(d=>d&&({...d,notas:e.currentTarget.value})); } }}
                      className="mt-0.5 w-full min-h-[90px] rounded-lg bg-white border border-slate-300 px-3 py-2 text-sm focus:border-[#0693e3] focus:ring-2 focus:ring-[#0693e3]/20"
                    />
                  </div>
                </div>
              </div>
              <div className="px-5 py-3 bg-slate-50/70 border-t">
                <div className="flex justify-end">
                  <button onClick={()=>setDetail(null)} className="inline-flex items-center rounded-xl text-white px-4 py-2" style={{ backgroundColor: BRAND }}>
                    Cerrar
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/* UI helpers */
function SavingDot() { return <span className="ml-2 inline-block h-2 w-2 rounded-full bg-amber-400 animate-pulse align-middle" title="Guardando..." />; }
function Field({ label, value }: { label: string; value?: React.ReactNode }) {
  return (<div><div className="text-[12px] text-slate-500">{label}</div><div className="mt-0.5 text-[15px] text-slate-900">{value ?? '—'}</div></div>);
}
function SelectField({ label, value, onChange, children }:{ label:string; value:string; onChange:(v:string)=>void; children:React.ReactNode }) {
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
function SelectMini({ value, onChange, options }:{ value:string; onChange:(v:string)=>void; options:string[] }) {
  return (
    <div className="relative inline-block">
      <select value={value} onChange={e=>onChange(e.target.value)} className="appearance-none rounded-lg bg-slate-50 border border-slate-300 px-3 py-1.5 pr-8 text-sm focus:border-[#0693e3] focus:ring-2 focus:ring-[#0693e3]/20">
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
      <ChevronDown size={14} className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-slate-500" />
    </div>
  );
}

/* KPI Card */
function KpiCard({
  title, value, icon: Icon, tone = 'blue',
}: {
  title: string;
  value: React.ReactNode;
  icon: LucideIcon;                     // ✅ tipo correcto para iconos de lucide
  tone?: 'blue' | 'orange' | 'slate';
}) {
  const tones = {
    // ⚠️ Nota Tailwind: evita interpolar BRAND en los classnames (ver tip abajo)
    blue:   'bg-[#0693e3]/15 text-[#0693e3] ring-[#0693e3]/30',
    orange: 'bg-[#f97316]/15 text-[#ea580c] ring-[#f97316]/30',
    slate:  'bg-slate-200/60 text-slate-600 ring-slate-300/60',
  } as const;

  return (
    <div className="rounded-2xl bg-white shadow-lg p-4">
      <div className="flex items-start gap-3">
        <div className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ring-1 ${tones[tone]}`} aria-hidden>
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <div className="text-xs text-slate-500">{title}</div>
          <div className="mt-0.5 text-3xl font-bold tracking-tight">{value}</div>
        </div>
      </div>
    </div>
  );
}

