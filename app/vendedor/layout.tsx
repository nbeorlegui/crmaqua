'use client';

import { useEffect } from 'react';
import Sidebar from '@/app/ui/Sidebar';

export default function VendorLayout({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const saved = localStorage.getItem('sidebar_collapsed') === '1';
    if (!document.documentElement.style.getPropertyValue('--sidebar-w')) {
      document.documentElement.style.setProperty('--sidebar-w', saved ? '72px' : '260px');
    }
  }, []);

  return (
    <div className="min-h-screen grid grid-cols-[var(--sidebar-w)_1fr]">
      <Sidebar />
      <main className="min-w-0 bg-slate-50 p-4 lg:p-6">{children}</main>
    </div>
  );
}
