import { processMessages, validMetaSignature } from '../../../lib/whatsapp';

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  if (q.get('hub.mode') === 'subscribe' && q.get('hub.verify_token') === process.env.WHATSAPP_VERIFY_TOKEN)
    return new Response(q.get('hub.challenge') ?? '', { status: 200, headers: { 'Content-Type': 'text/plain' } });
  return new Response('Forbidden', { status: 403 });
}

export async function POST(req: Request) {
  const raw = await req.text();
  const secret = process.env.WHATSAPP_APP_SECRET;
  if (!secret || !validMetaSignature(secret, raw, req.headers.get('x-hub-signature-256')))
    return new Response('Forbidden', { status: 403 });
  let payload: unknown;
  try { payload = JSON.parse(raw); } catch { return new Response('ok', { status: 200 }); }
  processMessages(payload);
  return new Response('ok', { status: 200 });
}
