import { handleMessage } from '../../../lib/intake';
import { extractTextMessages, sendWhatsAppText, validMetaSignature } from '../../../lib/whatsapp';

export const runtime = 'nodejs';
export const _seen = new Set<string>(); // Meta redelivers; dedupe on message id
export const _pending = new Set<Promise<void>>(); // lets tests await the fire-and-forget work
const VOICE = "Voice notes aren't supported yet — please type your message.";

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  if (q.get('hub.mode') === 'subscribe' && q.get('hub.verify_token') === process.env.WHATSAPP_VERIFY_TOKEN)
    return new Response(q.get('hub.challenge') ?? '', { status: 200, headers: { 'Content-Type': 'text/plain' } });
  return new Response('Forbidden', { status: 403 });
}

async function process1(from: string, text: string | null) {
  try {
    await sendWhatsAppText(from, text === null ? VOICE : (await handleMessage(from, text)).reply);
  } catch {
    console.error('WhatsApp message handling failed'); // never log from/text
  }
}

export async function POST(req: Request) {
  const raw = await req.text();
  const secret = process.env.WHATSAPP_APP_SECRET;
  if (!secret || !validMetaSignature(secret, raw, req.headers.get('x-hub-signature-256')))
    return new Response('Forbidden', { status: 403 });
  let payload: unknown;
  try { payload = JSON.parse(raw); } catch { return new Response('ok', { status: 200 }); }
  for (const m of extractTextMessages(payload)) {
    if (_seen.has(m.id)) continue;
    _seen.add(m.id);
    // ponytail: fire-and-forget is fine on a long-lived local next dev; needs a queue on serverless.
    const p = process1(m.from, m.text).finally(() => _pending.delete(p));
    _pending.add(p);
  }
  return new Response('ok', { status: 200 });
}
