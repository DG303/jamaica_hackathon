import { test, expect, vi, beforeEach } from 'vitest';
vi.mock('@/lib/intake', () => ({ handleMessage: vi.fn() }));
import { handleMessage } from '@/lib/intake';
import { POST } from './route';

const id = '123e4567-e89b-42d3-a456-426614174000';
const req = (b: unknown) => new Request('http://x/api/intake', { method: 'POST', body: typeof b === 'string' ? b : JSON.stringify(b) });
beforeEach(() => { vi.mocked(handleMessage).mockReset(); vi.mocked(handleMessage).mockResolvedValue({ reply: 'hi', record: null }); });

test.each([
  ['empty text', { sessionId: id, text: '' }],
  ['whitespace text', { sessionId: id, text: '   \n ' }],
  ['text too long', { sessionId: id, text: 'a'.repeat(2001) }],
  ['non-string text', { sessionId: id, text: 5 }],
  ['bad sessionId', { sessionId: 'nope', text: 'hi' }],
  ['missing sessionId', { text: 'hi' }],
  ['malformed JSON', '{not json'],
])('400 on %s, handleMessage not called', async (_n, body) => {
  expect((await POST(req(body))).status).toBe(400);
  expect(handleMessage).not.toHaveBeenCalled();
});

test('valid body returns reply and done:false', async () => {
  const res = await POST(req({ sessionId: id, text: 'hello' }));
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ reply: 'hi', done: false });
});

test('done:true when a record is returned', async () => {
  vi.mocked(handleMessage).mockResolvedValue({ reply: 'bye', record: {} as never });
  expect(await (await POST(req({ sessionId: id, text: 'x' }))).json()).toEqual({ reply: 'bye', done: true });
});

test('500 without stack when handleMessage rejects', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.mocked(handleMessage).mockRejectedValue(new Error('secret boom'));
  const res = await POST(req({ sessionId: id, text: 'x' }));
  expect(res.status).toBe(500);
  const t = await res.text();
  expect(JSON.parse(t)).toEqual({ error: 'unavailable' });
  expect(t).not.toMatch(/boom|at /);
});
