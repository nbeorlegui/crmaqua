import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  const GAS_URL = process.env.GAS_URL!;
  const GAS_TOKEN = process.env.GAS_TOKEN!;
  const body = await req.json();

  try {
    const r = await fetch(`${GAS_URL}?token=${encodeURIComponent(GAS_TOKEN)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    const data = await r.json();
    return NextResponse.json(data, { status: 200 });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Error' }, { status: 500 });
  }
}
