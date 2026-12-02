import { test, expect, vi } from 'vitest';
vi.mock('@/lib/intake', () => ({ handleMessage: vi.fn(async () => ({ reply: 'hi', record: null })) }));
import { POST } from './route';

const id = '123e4567-e89b-42d3-a456-426614174000';
const req = (b: unknown) => new Request('http://x/api/intake', { method: 'POST', body: JSON.stringify(b) });

test('400 on empty text, long text, bad sessionId', async () => {
  expect((await POST(req({ sessionId: id, text: '' }))).status).toBe(400);
  expect((await POST(req({ sessionId: id, text: 'a'.repeat(2001) }))).status).toBe(400);
  expect((await POST(req({ sessionId: 'nope', text: 'hi' }))).status).toBe(400);
});

test('valid body returns reply and done:false', async () => {
  const res = await POST(req({ sessionId: id, text: 'hello' }));
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ reply: 'hi', done: false });
});
