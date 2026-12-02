import { createHmac, timingSafeEqual } from 'node:crypto';
import { handleMessage, markReplyUndelivered } from './intake';

export function validMetaSignature(appSecret: string, rawBody: string, header: string | null): boolean {
  if (!header?.startsWith('sha256=')) return false;
  const got = Buffer.from(header.slice(7), 'hex');
  const want = createHmac('sha256', appSecret).update(rawBody).digest();
  return got.length === want.length && timingSafeEqual(got, want);
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export function extractTextMessages(payload: unknown): { from: string; text: string | null; id: string; type: string }[] {
  const out: { from: string; text: string | null; id: string; type: string }[] = [];
  for (const e of (payload as any)?.entry ?? [])
    for (const c of e?.changes ?? [])
      for (const m of c?.value?.messages ?? [])
        out.push({ from: m.from, id: m.id, type: m.type, text: m.type === 'text' ? (m.text?.body ?? null) : null });
  return out;
}

export async function sendWhatsAppText(to: string, body: string): Promise<boolean> {
  const { WHATSAPP_GRAPH_VERSION: v, WHATSAPP_PHONE_NUMBER_ID: id, WHATSAPP_TOKEN: tok } = process.env;
  if (!v) { console.error('whatsapp_not_configured'); return false; }
  const res = await fetch(`https://graph.facebook.com/${v}/${id}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tok}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', to, type: 'text', text: { body } }),
  });
  if (!res.ok) {
    // Meta's error code/title carry no phone number or message text; safe to log, and it's how you debug a 400.
    const e = (await res.json().catch(() => ({})))?.error ?? {};
    console.error('WhatsApp send failed, status', res.status, 'code', e.code, e.error_subcode ?? '', e.error_user_title ?? e.message ?? '');
  }
  return res.ok;
}

export const _seen = new Set<string>();
export const _pending = new Set<Promise<void>>(); // lets tests await the fire-and-forget work
const VOICE = "Voice notes aren't supported yet — please type your message.";

async function reply(from: string, text: string | null) {
  try {
    const delivered = await sendWhatsAppText(from, text === null ? VOICE : (await handleMessage(from, text)).reply);
    if (!delivered && text !== null) markReplyUndelivered(from);
  } catch {
    console.error('WhatsApp message handling failed'); // never log from/text
  }
}

export function processMessages(payload: unknown): void {
  for (const m of extractTextMessages(payload)) {
    if (m.text === null && m.type !== 'audio') continue; // reactions, stickers, images: ignore silently
    // Marked seen before processing on purpose: no double replies; a failed reply is not retried.
    if (_seen.has(m.id)) continue;
    _seen.add(m.id);
    // ponytail: fire-and-forget is fine on a long-lived local next dev; needs a queue on serverless.
    const p: Promise<void> = reply(m.from, m.text).finally(() => _pending.delete(p));
    _pending.add(p);
  }
}
