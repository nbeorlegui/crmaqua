'use client';

import { Loader2 } from 'lucide-react';

export default function LoadingOverlay({
  show,
  text = 'Cargando datos…',
}: { show: boolean; text?: string }) {
  return (
    <div
      className={`fixed inset-0 z-[60] flex items-center justify-center
                  bg-white/70 backdrop-blur-sm transition-opacity duration-300
                  ${show ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
      aria-hidden={!show}
    >
      <div className="flex items-center gap-3 rounded-xl bg-white px-4 py-3 shadow-lg ring-1 ring-slate-200">
        <Loader2 className="h-5 w-5 animate-spin text-[#0693e3]" />
        <span className="text-sm text-slate-700">{text}</span>
      </div>
    </div>
  );
}
