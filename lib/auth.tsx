// lib/auth.ts (server-only)
import { cookies } from 'next/headers';

export const COOKIE = 'crm_user';

type Session = { role: 'admin' | 'seller'; vendor?: string };

export function setSession(session: Session) {
  cookies().set(COOKIE, JSON.stringify(session), {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,          // 7 días
    secure: process.env.NODE_ENV === 'production', // IMPORTANT: false en localhost
  });
}

export function getSession(): Session | null {
  try {
    const raw = cookies().get(COOKIE)?.value;
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

export function clearSession() {
  cookies().set(COOKIE, '', { path: '/', maxAge: 0 });
}
