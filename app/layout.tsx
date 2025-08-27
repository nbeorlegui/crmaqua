// src/app/layout.tsx
import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'CRM Aqua' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      {/* Compact global: base ~14–15px */}
      <body className="min-h-screen text-[14px] sm:text-[15px]">
        {children}
      </body>
    </html>
  );
}
