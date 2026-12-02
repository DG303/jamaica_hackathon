import { test, expect, vi, beforeEach } from 'vitest';
import { createHmac } from 'node:crypto';
vi.mock('./intake', () => ({ handleMessage: vi.fn(), markReplyUndelivered: vi.fn() }));
import { handleMessage } from './intake';
import { validMetaSignature, extractTextMessages, sendWhatsAppText, _pending, _seen } from './whatsapp';
import { GET, POST } from '../app/api/whatsapp/route';

const SECRET = 'shh';
const sign = (b: string, s = SECRET) => 'sha256=' + createHmac('sha256', s).update(b).digest('hex');
const payload = (msgs: unknown[]) => ({ entry: [{ changes: [{ value: { messages: msgs } }] }] });
const text = (id: string) => ({ from: '18765550100', id, type: 'text', text: { body: 'hi' } });
const post = (body: string, sig: string | null) => new Request('http://x/api/whatsapp', { method: 'POST', body,
  headers: sig ? { 'x-hub-signature-256': sig } : {} }) as never;

beforeEach(() => {
  Object.assign(process.env, { WHATSAPP_APP_SECRET: SECRET, WHATSAPP_VERIFY_TOKEN: 'vt', WHATSAPP_TOKEN: 'tok',
    WHATSAPP_PHONE_NUMBER_ID: '123', WHATSAPP_GRAPH_VERSION: 'v23.0' });
  _seen.clear();
  vi.mocked(handleMessage).mockReset().mockResolvedValue({ reply: 'ok', record: null });
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 200 })));
});

test('signature validation', () => {
  const b = '{"a":1}';
  expect(validMetaSignature(SECRET, b, sign(b))).toBe(true);
  expect(validMetaSignature(SECRET, '{"a":2}', sign(b))).toBe(false);
  expect(validMetaSignature(SECRET, b, null)).toBe(false);
  expect(validMetaSignature(SECRET, b, sign(b).slice(7))).toBe(false);
  expect(validMetaSignature(SECRET, b, 'sha256=abc')).toBe(false);
});

test('extractTextMessages', () => {
  expect(extractTextMessages(payload([text('m1'), { from: '1', id: 'm2', type: 'audio' }]))).toEqual([
    { from: '18765550100', text: 'hi', id: 'm1', type: 'text' }, { from: '1', text: null, id: 'm2', type: 'audio' }]);
  expect(extractTextMessages({ entry: [{ changes: [{ value: { statuses: [{}] } }] }] })).toEqual([]);
  expect(extractTextMessages(null)).toEqual([]);
});

test('sendWhatsAppText posts to Graph API', async () => {
  await sendWhatsAppText('1876', 'yo');
  const [url, init] = vi.mocked(fetch).mock.calls[0];
  expect(url).toBe('https://graph.facebook.com/v23.0/123/messages');
  expect((init as RequestInit).headers).toMatchObject({ Authorization: 'Bearer tok' });
  expect(JSON.parse((init as RequestInit).body as string)).toEqual({ messaging_product: 'whatsapp', to: '1876', type: 'text', text: { body: 'yo' } });
});

test('GET verification', async () => {
  const g = (t: string) => GET(new Request(`http://x/api/whatsapp?hub.mode=subscribe&hub.verify_token=${t}&hub.challenge=42`));
  const ok = await g('vt');
  expect(ok.status).toBe(200); expect(await ok.text()).toBe('42');
  expect((await g('bad')).status).toBe(403);
});

test('POST bad signature -> 403, no handleMessage', async () => {
  const b = JSON.stringify(payload([text('a')]));
  expect((await POST(post(b, sign(b, 'wrong')))).status).toBe(403);
  expect((await POST(post(b, null))).status).toBe(403);
  expect(handleMessage).not.toHaveBeenCalled();
  expect(fetch).not.toHaveBeenCalled();
});

test('POST valid: replies, dedupes, voice note', async () => {
  const b = JSON.stringify(payload([text('a'), { from: '18765550100', id: 'v', type: 'audio' }]));
  expect((await POST(post(b, sign(b)))).status).toBe(200);
  await Promise.all(_pending);
  expect(handleMessage).toHaveBeenCalledTimes(1);
  expect(handleMessage).toHaveBeenCalledWith('18765550100', 'hi');
  const sent = vi.mocked(fetch).mock.calls.map(c => JSON.parse((c[1] as RequestInit).body as string).text.body);
  expect(sent).toEqual(expect.arrayContaining(['ok', "Voice notes aren't supported yet — please type your message."]));
  await POST(post(b, sign(b))); await Promise.all(_pending);
  expect(handleMessage).toHaveBeenCalledTimes(1);
});

test('missing app secret -> 403', async () => {
  delete process.env.WHATSAPP_APP_SECRET;
  const b = JSON.stringify(payload([text('a')]));
  expect((await POST(post(b, sign(b)))).status).toBe(403);
  expect(handleMessage).not.toHaveBeenCalled();
});

test('non-audio non-text types are ignored silently', async () => {
  const b = JSON.stringify(payload([{ from: '1', id: 'r', type: 'reaction' }, { from: '1', id: 's', type: 'sticker' }]));
  await POST(post(b, sign(b))); await Promise.all(_pending);
  expect(fetch).not.toHaveBeenCalled();
  expect(handleMessage).not.toHaveBeenCalled();
});

test('non-2xx Graph response logs only the status', async () => {
  vi.mocked(fetch).mockResolvedValue(new Response('{"error":"secret detail 18765550100"}', { status: 401 }));
  const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
  await sendWhatsAppText('18765550100', 'private text');
  const logged = JSON.stringify(spy.mock.calls);
  expect(spy).toHaveBeenCalledTimes(1);
  expect(logged).toContain('401');
  expect(logged).not.toMatch(/18765550100|private text|secret detail|tok/);
  spy.mockRestore();
});

test('missing WHATSAPP_GRAPH_VERSION is a config error: static log, no fetch', async () => {
  delete process.env.WHATSAPP_GRAPH_VERSION;
  const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
  await sendWhatsAppText('18765550100', 'private text');
  expect(fetch).not.toHaveBeenCalled(); expect(spy.mock.calls).toEqual([['whatsapp_not_configured']]);
  spy.mockRestore();
});
test('sendWhatsAppText reports delivery', async () => {
  expect(await sendWhatsAppText('1876', 'yo')).toBe(true);
  vi.mocked(fetch).mockResolvedValue(new Response('{}', { status: 400 }));
  vi.spyOn(console, 'error').mockImplementation(() => {});
  expect(await sendWhatsAppText('1876', 'yo')).toBe(false);
});
