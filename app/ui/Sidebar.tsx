'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import useSWR from 'swr';
import { useEffect, useState } from 'react';
import {
  LayoutDashboard, List, LogOut, ChevronLeft, ChevronRight,
} from 'lucide-react';

type Session = { role:'admin'|'vendor'; vendorName?:string } | null;
const fetcher = (u:string)=>fetch(u).then(r=>r.json());

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data } = useSWR<{session?:Session}>('/api/session', fetcher);

  // Rol por sesión o por URL (fallback)
  const role = data?.session?.role ?? (pathname.startsWith('/admin') ? 'admin' : 'vendor');

  // === Colapso persistente (localStorage) + CSS var para layout ===
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => {
    const saved = localStorage.getItem('sidebar_collapsed') === '1';
    setCollapsed(saved);
    document.documentElement.style.setProperty('--sidebar-w', saved ? '72px' : '260px');
  }, []);
  const toggle = () => {
    setCollapsed(c => {
      const next = !c;
      localStorage.setItem('sidebar_collapsed', next ? '1' : '0');
      document.documentElement.style.setProperty('--sidebar-w', next ? '72px' : '260px');
      return next;
    });
  };

  const items = role === 'admin'
    ? [
        { href: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { href: '/admin/listado',   label: 'Listado',   icon: List }, // ← usa /admin/listado
      ]
    : [
        { href: '/vendedor/dashboard-vendedor', label: 'Dashboard', icon: LayoutDashboard },
        { href: '/vendedor/listado',            label: 'Listado',   icon: List },
      ];

  async function handleLogout() {
    try { await fetch('/api/logout', { method: 'POST' }); } catch {}
    router.replace('/login');
  }

  return (
    <aside className="sticky top-0 h-screen w-[var(--sidebar-w)] shrink-0 bg-[#0b82be] text-white transition-[width] duration-200">
      <div className="relative h-full flex flex-col">
        {/* Botón flecha (siempre visible) */}
        <button
          onClick={toggle}
          aria-label="Contraer/expandir"
          className="absolute -right-3 top-4 grid h-7 w-7 place-items-center rounded-full bg-[#0b82be] ring-1 ring-white/40 shadow"
        >
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>

        <div className="px-4 pt-6 pb-2 text-sm font-semibold opacity-80 select-none">
          {!collapsed ? 'CRM Aqua' : ' '}
        </div>

        <nav className="mt-2 flex-1 space-y-1 px-2">
          {items.map(({ href, label, icon: Icon }) => {
            const active = pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={`group flex items-center gap-3 rounded-xl px-3 py-2 ring-1 ring-white/10 hover:bg-white/10 ${active ? 'bg-white/15' : ''}`}
              >
                <Icon size={18} />
                {!collapsed && <span className="truncate">{label}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="px-2 pb-4">
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2 ring-1 ring-white/10 hover:bg-white/10"
          >
            <LogOut size={18} />
            {!collapsed && <span>Salir</span>}
          </button>
        </div>
      </div>
    </aside>
  );
}
