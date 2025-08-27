// src/app/admin/layout.tsx
import Sidebar from '@/app/ui/Sidebar';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-50 to-white">
      <div className="grid md:grid-cols-[auto_1fr]">
        {/* Desktop sticky + Mobile drawer están dentro de Sidebar.tsx */}
        <Sidebar />
        <main className="min-w-0 px-4 md:px-6 lg:px-8 py-4">
          {children}
        </main>
      </div>
    </div>
  );
}
