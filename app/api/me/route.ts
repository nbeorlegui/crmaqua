import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const COOKIE = 'aqua_session';

export async function GET() {
  const raw = cookies().get(COOKIE)?.value;
  let me: any = null;
  try {
    if (raw) me = JSON.parse(Buffer.from(raw, 'base64').toString('utf8'));
  } catch {}
  // me = { u, role, name }
  return NextResponse.json({ ok: true, me });
}
