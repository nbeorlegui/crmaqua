'use client';

import { useEffect, useRef, useState } from 'react';
import { Bell } from 'lucide-react';

/** Cualquier item que tenga al menos fecha + (email|tel|nombre) para “armar” una key */
type Keyable = { fecha: string; email?: string; telefono?: string; nombre?: string };

export function useNewLeadToast<T extends Keyable>(items?: T[]) {
  const [open, setOpen] = useState(false);
  const prevKey = useRef<string | null>(null);
  const firstLoad = useRef(true);

  useEffect(() => {
    if (!items || !items.length) return;

    // asumimos items ordenados desc por fecha (como en tu dashboard/listado)
    const top = items[0];
    const key = `${top.fecha}|${top.email || top.telefono || top.nombre || ''}`;

    if (firstLoad.current) {
      // primer carga: recordamos el último para no notificar histórico
      prevKey.current = key;
      firstLoad.current = false;
      return;
    }

    if (key && prevKey.current && key !== prevKey.current) {
      setOpen(true);
      prevKey.current = key;
    }
  }, [items]);

  return { open, setOpen };
}

export function NewLeadToast({
  open,
  onClose,
  text = 'Ingresó un nuevo contacto',
}: {
  open: boolean;
  onClose: () => void;
  text?: string;
}) {
  // autocierre suave
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(onClose, 4000);
    return () => clearTimeout(t);
  }, [open, onClose]);

  return (
    <div
      className={`fixed bottom-5 right-5 z-[60] transition-all duration-300
      ${open ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 pointer-events-none'}`}
      aria-live="polite"
    >
      <div className="flex items-start gap-3 rounded-2xl bg-white/95 backdrop-blur shadow-xl ring-1 ring-slate-200 px-4 py-3 min-w-[260px]">
        <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#0693e3]/15 text-[#0693e3] ring-1 ring-[#0693e3]/30">
          <Bell size={18} />
        </div>
        <div className="text-slate-900">
          <div className="font-semibold">¡Nuevo lead!</div>
          <div className="text-sm text-slate-600">{text}</div>
        </div>
      </div>
    </div>
  );
}
