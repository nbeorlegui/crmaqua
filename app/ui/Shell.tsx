'use client';

import { useEffect } from 'react';
import Sidebar from './Sidebar';

export default function Shell({ children }: { children: React.ReactNode }) {
  // valor inicial de la variable CSS
  useEffect(() => {
    const saved = localStorage.getItem('sidebar_collapsed') === '1';
    if (!document.documentElement.style.getPropertyValue('--sidebar-w')) {
      document.documentElement.style.setProperty('--sidebar-w', saved ? '72px' : '260px');
    }
  }, []);

  return (
    <div className="min-h-screen grid grid-cols-[var(--sidebar-w)_1fr] bg-slate-50">
      <Sidebar />
      <main className="min-w-0">{children}</main>
    </div>
  );
}
