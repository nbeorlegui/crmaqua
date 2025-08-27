// app/api/session/route.ts
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export const dynamic = 'force-dynamic';

type Session = {
  role: 'admin' | 'vendor';
  username: string;
  vendorName?: string;
};

export async function GET() {
  const raw = cookies().get('crm_session')?.value;
  let session: Session | null = null;
  try {
    if (raw) session = JSON.parse(raw);
  } catch {}
  return NextResponse.json({ session });
}
