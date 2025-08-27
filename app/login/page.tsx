// app/login/page.tsx
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import LoginForm from './LoginForm';

export const dynamic = 'force-dynamic';

export default function LoginPage() {
  const raw = cookies().get('crm_session')?.value;
  if (raw) {
    try {
      const s = JSON.parse(raw) as { role: 'admin' | 'vendor'; vendorName?: string };
      if (s?.role === 'admin') redirect('/admin/dashboard');
      if (s?.role === 'vendor') redirect('/vendedor/dashboard-vendedor');
    } catch {}
  }
  return <LoginForm />;
}
