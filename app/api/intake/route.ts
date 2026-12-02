import { NextResponse } from 'next/server';
import { handleMessage } from '@/lib/intake';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  const { sessionId, text } = b ?? {};
  if (typeof sessionId !== 'string' || !UUID.test(sessionId) || typeof text !== 'string' || !text.trim() || text.length > 2000)
    return NextResponse.json({ error: 'bad request' }, { status: 400 });
  try {
    const { reply, record } = await handleMessage(sessionId, text);
    return NextResponse.json({ reply, done: record !== null });
  } catch {
    console.error('intake_route_failed');
    return NextResponse.json({ error: 'unavailable' }, { status: 500 });
  }
}
