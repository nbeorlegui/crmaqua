'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

export default function LoginForm() {
  const router = useRouter();
  const sp = useSearchParams();
  const next = sp.get('next');
  const [u, setU] = useState('');
  const [p, setP] = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setLoading(true);

    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: u, password: p }),
    });

    if (!res.ok) {
      setErr('Usuario o contraseña inválidos');
      setLoading(false);
      return;
    }

    // leer rol y redirigir
    const s = await fetch('/api/session', { cache: 'no-store' }).then(r => r.json());
    const role: 'admin'|'vendor'|undefined = s?.session?.role;

    if (next) {
      router.replace(next);
      return;
    }

    if (role === 'admin') router.replace('/admin/dashboard');
    else if (role === 'vendor') router.replace('/vendedor/dashboard-vendedor');
    else router.replace('/login');
  }

  return (
    <div className="min-h-[70vh] grid place-items-center">
      <form onSubmit={onSubmit} className="w-[min(92vw,440px)] rounded-2xl bg-white p-6 shadow-xl ring-1 ring-slate-200">
        <h1 className="text-2xl font-semibold text-center mb-2">Iniciar sesión</h1>
        <p className="text-center text-slate-500 mb-6">CRM Aqua</p>

        <label className="block text-sm mb-1">Usuario</label>
        <input
          className="w-full rounded-xl border px-3 py-2 mb-3 focus:outline-none focus:ring-4 focus:ring-[#0693e3]/20 focus:border-[#0693e3]"
          value={u} onChange={e => setU(e.target.value)}
        />

        <label className="block text-sm mb-1">Contraseña</label>
        <input
          type="password"
          className="w-full rounded-xl border px-3 py-2 mb-4 focus:outline-none focus:ring-4 focus:ring-[#0693e3]/20 focus:border-[#0693e3]"
          value={p} onChange={e => setP(e.target.value)}
        />

        {err && <div className="text-red-600 text-sm mb-3">{err}</div>}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-[#0693e3] text-white py-2.5 hover:brightness-105 active:brightness-95 transition"
        >
          {loading ? 'Ingresando…' : 'Ingresar'}
        </button>

        <div className="mt-4 text-xs text-slate-500 text-center">
          Usuario: <b>admin</b> / <b>franco</b> / <b>fernando</b><br />
          Contraseña: <b>admin123</b> / <b>franco123</b> / <b>fe</b>
        </div>
      </form>
    </div>
  );
}
