// app/api/login/route.ts
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export async function POST(req: Request) {
  const { username, password } = await req.json();

  // Usuarios demo de tu pantalla de login:
  // admin/admin123 – franco/franco123 – fernando/fe
  let session: any = null;

  if (username === 'admin' && password === 'admin123') {
    session = { role: 'admin', username: 'admin' };
  } else if (username === 'franco' && password === 'franco123') {
    session = { role: 'vendor', username: 'franco', vendorName: 'Franco Distefano' };
  } else if (username === 'fernando' && (password === 'fe' || password === 'fernando123')) {
    session = { role: 'vendor', username: 'fernando', vendorName: 'Fernando Tijeras' };
  }

  if (!session) {
    return new NextResponse('Unauthorized', { status: 401 });
  }

  cookies().set('crm_session', JSON.stringify(session), {
    httpOnly: true,
    path: '/',
    sameSite: 'lax',
    // secure: true, // habilitar en prod HTTPS
    maxAge: 60 * 60 * 8, // 8h
  });

  return NextResponse.json({ ok: true });
}
