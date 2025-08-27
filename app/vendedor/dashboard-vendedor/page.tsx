'use client';

import useSWR from 'swr';
import { useMemo, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import type { LucideIcon } from 'lucide-react';
import {
  Users, CalendarDays, CalendarRange, PhoneOff,
  ChevronDown as IconChevronDown, Calendar as IconCalendar, Filter, RotateCcw,
} from 'lucide-react';
import {
  TrendChart, ProvincesChart, ContactChart, InterestChart, CapitalChart, PlaceChart,
} from '@/app/ui/Charts';

const fetcher = (u: string) => fetch(u).then(r => r.json());
const PRIMARY = '#0693e3';

/* ========= TYPES ========= */
type Lead = {
  fecha: string;
  nombre?: string;
  provincia?: string;
  vendedor?: string;
  interes?: string;
  lugar?: string;
  contactado?: string;
  estado?: string;
  capital?: string | number;
};

/* ========= HELPERS ========= */
function isNoContact(v: unknown) {
  const s = String(v ?? '').trim().toLowerCase();
  return s === '' || s === '—' || s === 'no' || s === '0' || s === 'false';
}
function bucketCapital(v: unknown) {
  const n = Number(String(v ?? '').replace(/[^\d]/g, '')) || 0;
  if (n < 10_000) return '<10k';
  if (n < 25_000) return '10k-25k';
  if (n < 50_000) return '25k-50k';
  if (n < 100_000) return '50k-100k';
  return '>100k';
}
const fmtDate = (iso?: string) => {
  if (!iso) return '';
  const d = new Date(iso); if (Number.isNaN(d.getTime())) return iso;
  const p = (n:number)=> String(n).padStart(2,'0');
  return `${p(d.getDate())}/${p(d.getMonth()+1)}/${d.getFullYear()}`;
};

/* ========= UI ========= */
function KpiCard({
  title, value, icon: Icon, tone = 'blue',
}: { title:string; value:React.ReactNode; icon:LucideIcon; tone?:'blue'|'orange'|'slate' }) {
  const tones = {
    blue:   `bg-[${PRIMARY}]/15 text-[${PRIMARY}] ring-[${PRIMARY}]/30`,
    orange: 'bg-[#f97316]/15 text-[#ea580c] ring-[#f97316]/30',
    slate:  'bg-slate-200/60 text-slate-600 ring-slate-300/60',
  } as const;
  return (
    <div className="rounded-2xl bg-white shadow-lg p-4">
      <div className="flex items-start gap-3">
        <div className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ring-1 ${tones[tone]}`} aria-hidden>
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <div className="text-xs text-slate-500">{title}</div>
          <div className="mt-0.5 text-3xl font-bold tracking-tight">{value}</div>
        </div>
      </div>
    </div>
  );
}

function DateField({ label, value, onChange }:{ label:string; value:string; onChange:(v:string)=>void }) {
  return (
    <div>
      <label className="block text-xs text-slate-500 mb-1">{label}</label>
      <div className="relative">
        <input
          type="date"
          value={value}
          onChange={e=>onChange(e.target.value)}
          className="w-full rounded-xl bg-cyan-50/60 border border-cyan-200/70 px-3 py-2 pr-9 text-slate-800 outline-none focus:border-[#0693e3] focus:bg-white focus:ring-4 focus:ring-[#0693e3]/20 transition"
        />
        <IconCalendar className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
      </div>
    </div>
  );
}

function ChartCard({ title, children }:{ title:string; children:React.ReactNode }) {
  return (
    <div className="card p-4">
      <h3 className="font-semibold text-sm mb-2">{title}</h3>
      {children}
    </div>
  );
}

/* ========= PAGE ========= */
export default function SellerDashboard() {
  const router = useRouter();

  // Sesión: si es admin, lo saco de esta ruta; si es vendor, tomo su vendorName
  const { data: sess } = useSWR<{ session?: { role:'admin'|'vendor'; vendorName?:string } }>('/api/session', fetcher);

  useEffect(() => {
    if (sess?.session?.role === 'admin') {
      router.replace('/admin/dashboard');
    }
  }, [sess, router]);

  const vendorName = (sess?.session?.vendorName ?? '').trim();

  // Datos
  const { data } = useSWR<{ items: Lead[] }>('/api/leads?limit=2000', fetcher, { refreshInterval: 60_000 });

  // ⚠️ Hasta que no tengamos vendorName, no mostramos nada (evita "Sin asignar")
  const allItems = useMemo(
    () => {
      if (!vendorName) return [] as Lead[];
      return (data?.items ?? [])
        .filter(r => (r.vendedor ?? '').trim() === vendorName)
        .sort((a,b)=> (a.fecha > b.fecha ? -1 : 1));
    },
    [data, vendorName]
  );

  // Filtros (solo fechas)
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [applied, setApplied] = useState({ desde:'', hasta:'' });

  function inRange(r:Lead, d1?:string, d2?:string) {
    if (!d1 && !d2) return true;
    const t = new Date(r.fecha).setHours(0,0,0,0);
    if (d1 && t < new Date(d1+'T00:00:00').getTime()) return false;
    if (d2 && t > new Date(d2+'T23:59:59').getTime()) return false;
    return true;
  }

  const filtered = useMemo(
    () => allItems.filter(r => inRange(r, applied.desde, applied.hasta)),
    [allItems, applied]
  );

  /* KPIs */
  const kpis = useMemo(() => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const last7 = new Date(now.getTime() - 7*24*3600*1000);
    return {
      total: filtered.length,
      hoy: filtered.filter(r => new Date(r.fecha) >= today).length,
      ult7: filtered.filter(r => new Date(r.fecha) >= last7).length,
      sinContacto: filtered.filter(r => isNoContact(r.contactado)).length,
      sinAsignar: 0, // nunca hay "sin asignar" porque ya filtramos por vendor
    };
  }, [filtered]);

  /* charts */
  const trend = useMemo(() => {
    if (!filtered.length) return { labels: [] as string[], data: [] as number[] };
    const d1 = applied.desde ? new Date(applied.desde) : new Date(Date.now() - 29 * 864e5);
    const d2 = applied.hasta ? new Date(applied.hasta) : new Date();
    d1.setHours(0,0,0,0); d2.setHours(0,0,0,0);
    const labels:string[] = [], keys:string[] = [], counts = new Map<string, number>();
    for (let d = new Date(d1); d <= d2; d.setDate(d.getDate()+1)) {
      const k = d.toISOString().slice(0,10);
      keys.push(k);
      labels.push(`${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}`);
      counts.set(k, 0);
    }
    for (const r of filtered) {
      const k = new Date(r.fecha).toISOString().slice(0,10);
      if (counts.has(k)) counts.set(k, (counts.get(k) || 0) + 1);
    }
    return { labels, data: keys.map(k => counts.get(k) || 0) };
  }, [filtered, applied]);

  const provinces = useMemo(() => {
    const m = new Map<string, number>();
    filtered.forEach(r => m.set((r.provincia ?? '—') || '—', (m.get((r.provincia ?? '—') || '—') || 0) + 1));
    const arr = Array.from(m.entries()).sort((a,b)=> b[1] - a[1]).slice(0,10);
    return { labels: arr.map(([k])=>k), values: arr.map(([,v])=>v) };
  }, [filtered]);

  const contact = useMemo(() => {
    const m = new Map<string, number>();
    filtered.forEach(r => {
      const k = String(r.contactado ?? '').trim().toLowerCase() || '—';
      m.set(k, (m.get(k) || 0) + 1);
    });
    const labels = Array.from(m.keys());
    const values = labels.map(l => m.get(l) || 0);
    return { labels, values };
  }, [filtered]);

  const interest = useMemo(() => {
    const m = new Map<string, number>();
    filtered.forEach(r => m.set((r.interes ?? '—') || '—', (m.get((r.interes ?? '—') || '—') || 0) + 1));
    const labels = Array.from(m.keys());
    const values = labels.map(l => m.get(l) || 0);
    return { labels, values };
  }, [filtered]);

  const capital = useMemo(() => {
    const order = ['<10k', '10k-25k', '25k-50k', '50k-100k', '>100k'];
    const m = new Map<string, number>(order.map(k => [k, 0]));
    filtered.forEach(r => m.set(bucketCapital(r.capital), (m.get(bucketCapital(r.capital)) || 0) + 1));
    return { labels: order, values: order.map(k => m.get(k) || 0) };
  }, [filtered]);

  const place = useMemo(() => {
    const m = new Map<string, number>();
    filtered.forEach(r => m.set((r.lugar ?? '—') || '—', (m.get((r.lugar ?? '—') || '—') || 0) + 1));
    const labels = Array.from(m.keys());
    const values = labels.map(l => m.get(l) || 0);
    return { labels, values };
  }, [filtered]);

  /* tabla + paginación */
  const PER_PAGE = 8;
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [applied, data]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const pageRows = useMemo(() => {
    const start = (page - 1) * PER_PAGE;
    return filtered.slice(start, start + PER_PAGE);
  }, [page, filtered]);

  return (
    <div className="space-y-4">
      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <KpiCard title="Leads (selección)" value={kpis.total}        icon={Users}         tone="blue"   />
        <KpiCard title="Hoy"                 value={kpis.hoy}         icon={CalendarDays}  tone="orange" />
        <KpiCard title="Últimos 7 días"      value={kpis.ult7}        icon={CalendarRange} tone="blue"   />
        <KpiCard title="Sin contacto"        value={kpis.sinContacto} icon={PhoneOff}      tone="slate"  />
        <KpiCard title="Sin asignar"         value={kpis.sinAsignar}  tone="slate"         icon={Users}  />
      </div>

      {/* Filtros (solo fechas) */}
      <div className="rounded-2xl shadow-lg border border-cyan-100/70 bg-white/90 backdrop-blur px-4 md:px-6 py-4">
        <div className="hidden md:flex items-center gap-2 text-cyan-700/80 mb-3">
          <div className="h-2 w-2 rounded-full" style={{ background: PRIMARY }} />
          <span className="text-sm font-medium">Filtros</span>
        </div>
        <div className="grid gap-3 items-end md:grid-cols-[minmax(180px,0.7fr)_minmax(180px,0.7fr)_auto]">
          <DateField label="Desde" value={desde} onChange={setDesde} />
          <DateField label="Hasta" value={hasta} onChange={setHasta} />
          <div className="flex gap-2">
            <button
              onClick={() => setApplied({ desde, hasta })}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0693e3] text-white px-4 py-2 shadow hover:brightness-95 active:brightness-90 focus:outline-none focus:ring-4 focus:ring-[#0693e3]/30 transition"
            >
              <Filter size={16} /> Aplicar
            </button>
            <button
              onClick={() => { setDesde(''); setHasta(''); setApplied({ desde:'', hasta:'' }); }}
              className="inline-flex items-center gap-2 rounded-xl border border-cyan-200/80 text-[#f97316] px-4 py-2 bg-white hover:bg-cyan-50/50 active:bg-cyan-50 focus:outline-none focus:ring-4 focus:ring-[#f97316]/20 transition"
            >
              <RotateCcw size={16} /> Limpiar
            </button>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        <ChartCard title="Tendencia diaria">
          <TrendChart data={trend.data} labels={trend.labels} />
        </ChartCard>
        <ChartCard title="Top provincias">
          <ProvincesChart labels={provinces.labels} values={provinces.values} />
        </ChartCard>
        <ChartCard title="Contactado">
          <ContactChart labels={contact.labels} values={contact.values} />
        </ChartCard>
        <ChartCard title="Interés">
          <InterestChart labels={interest.labels} values={interest.values} />
        </ChartCard>
        <ChartCard title="Lugar físico">
          <PlaceChart labels={place.labels} values={place.values} />
        </ChartCard>
        <ChartCard title="Capital (rangos USD)">
          <CapitalChart labels={capital.labels} values={capital.values} />
        </ChartCard>
      </div>

      {/* Tabla */}
      <div className="table-wrap">
        <div className="px-4 py-3 bg-gradient-to-r from-blue-50 to-cyan-50 border-b">
          <h2 className="font-semibold">Listado (últimos {filtered.length} leads)</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-[1050px] w-full">
            <thead className="table-head">
              <tr>
                <th className="th">Fecha</th>
                <th className="th">Nombre</th>
                <th className="th">Provincia</th>
                <th className="th">Interés</th>
                <th className="th">Lugar</th>
                <th className="th">Contactado</th>
                <th className="th">Estado</th>
              </tr>
            </thead>
            <tbody>
              {pageRows.map((r, i) => (
                <tr key={`${r.fecha}-${i}`} className="tr">
                  <td className="td">{fmtDate(r.fecha)}</td>
                  <td className="td">{r.nombre ?? ''}</td>
                  <td className="td uppercase tracking-wide text-slate-700">{r.provincia ?? ''}</td>
                  <td className="td">{r.interes ?? ''}</td>
                  <td className="td">{r.lugar ?? ''}</td>
                  <td className="td">{r.contactado ?? ''}</td>
                  <td className="td">{r.estado ?? ''}</td>
                </tr>
              ))}
              {!pageRows.length && (
                <tr>
                  <td className="px-4 py-8 text-center text-sm text-slate-500" colSpan={7}>
                    {(sess?.session?.role === 'vendor' && vendorName) ? 'Sin datos para mostrar.' : 'Cargando…'}
                  </td>
                </tr>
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
    </div>
  );
}
