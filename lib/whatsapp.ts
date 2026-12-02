import { createHmac, timingSafeEqual } from 'node:crypto';

export function validMetaSignature(appSecret: string, rawBody: string, header: string | null): boolean {
  if (!header?.startsWith('sha256=')) return false;
  const got = Buffer.from(header.slice(7), 'hex');
  const want = createHmac('sha256', appSecret).update(rawBody).digest();
  return got.length === want.length && timingSafeEqual(got, want);
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export function extractTextMessages(payload: unknown): { from: string; text: string | null; id: string }[] {
  const out: { from: string; text: string | null; id: string }[] = [];
  for (const e of (payload as any)?.entry ?? [])
    for (const c of e?.changes ?? [])
      for (const m of c?.value?.messages ?? [])
        out.push({ from: m.from, id: m.id, text: m.type === 'text' ? (m.text?.body ?? null) : null });
  return out;
}

export async function sendWhatsAppText(to: string, body: string): Promise<void> {
  const { WHATSAPP_GRAPH_VERSION: v, WHATSAPP_PHONE_NUMBER_ID: id, WHATSAPP_TOKEN: tok } = process.env;
  const res = await fetch(`https://graph.facebook.com/${v}/${id}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tok}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', to, type: 'text', text: { body } }),
  });
  if (!res.ok) console.error('WhatsApp send failed, status', res.status);
}
