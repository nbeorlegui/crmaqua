import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const urlIn = new URL(req.url);
  const limit = urlIn.searchParams.get('limit') ?? '2000';
  const GAS_URL = process.env.GAS_URL!;
  const GAS_TOKEN = process.env.GAS_TOKEN!;

  const url = `${GAS_URL}?token=${encodeURIComponent(GAS_TOKEN)}&limit=${encodeURIComponent(limit)}`;
  try {
    const r = await fetch(url, { cache: 'no-store' });
    const data = await r.json();
    return NextResponse.json(data, { status: 200 });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Error' }, { status: 500 });
  }
}
