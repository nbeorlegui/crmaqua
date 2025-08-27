import React from 'react';
export function Card({ children, className = '' }: React.PropsWithChildren<{className?:string}>) {
  return <div className={`bg-white border border-slate-200 rounded-xl ${className}`}>{children}</div>;
}
export function Kpi({ label, value }: {label:string; value:React.ReactNode}) {
  return (
    <div className="p-3">
      <div className="text-xs text-slate-500 font-semibold">{label}</div>
      <div className="text-2xl font-extrabold">{value}</div>
    </div>
  );
}
