'use client';

import { useState } from 'react';
import Sidebar from '@/app/ui/Sidebar';

export const metadata = { title: 'CRM Aqua' };

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);

  return (
    <html lang="es">
      <body className="bg-slate-50 min-h-dvh">
        {/* botón hamburguesa (mobile) */}
        <button
          className="fixed top-3 left-3 z-50 lg:hidden h-9 w-9 rounded-md border bg-white"
          onClick={() => setOpen(true)}
          aria-label="Abrir menú"
        >
          ☰
        </button>

        
      </body>
    </html>
  );
}
