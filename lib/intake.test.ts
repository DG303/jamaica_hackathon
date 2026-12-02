import { test, expect, vi, beforeEach, afterEach } from 'vitest';
vi.mock('./claude', () => ({ claudeTurn: vi.fn() }));
process.env.DB_PATH = ':memory:';
import { claudeTurn } from './claude';
import { handleMessage, markReplyUndelivered, _sessions } from './intake';
import { CONSENT_MESSAGE, APOLOGY } from './prompts';
import { getDb, allNeeds } from './db';
import type { NeedRecord } from './schema';

const marcia: NeedRecord = { parish: 'St. Elizabeth', sector: 'Food & bakery', damage_category: 'roof', need_band: '1m_5m',
  hurricane_impact: true, recovery_status: 'aware_not_applied', aware_of_any_programme: false, has_collateral: false,
  missing_docs: ['tax_compliance_certificate'], owner_category: 'women' };
const queue = (...r: unknown[]) => r.forEach(x => vi.mocked(claudeTurn).mockResolvedValueOnce(x as never));

beforeEach(() => { _sessions.clear(); vi.mocked(claudeTurn).mockReset(); (getDb() as any).$client.exec('DELETE FROM needs'); });
afterEach(() => vi.useRealTimers());

test('saves record and discards transcript when Claude returns a complete record', async () => {
  queue({ reply: 'Thanks', need_record: marcia });
  const out = await handleMessage('s1', 'mi bakery roof gone');
  expect(out.record).toEqual(marcia); expect(_sessions.has('s1')).toBe(false);
  expect(allNeeds(getDb())).toHaveLength(1);
});
test('first reply carries consent message, second does not', async () => {
  queue({ reply: 'Which parish?', need_record: null }, { reply: 'Ok', need_record: null });
  expect((await handleMessage('s2', 'hi')).reply).toContain(CONSENT_MESSAGE);
  expect((await handleMessage('s2', 'x')).reply).toBe('Ok');
});
test('one failed turn is retried', async () => {
  queue(null, { reply: 'Hi', need_record: null });
  expect((await handleMessage('s5', 'hi')).reply).toContain('Hi');
});
test('two failed turns → apology, nothing saved, session gone', async () => {
  queue(null, null);
  const err = vi.spyOn(console, 'error').mockImplementation(() => {});
  expect(await handleMessage('s3', 'hi')).toEqual({ reply: APOLOGY, record: null });
  expect(claudeTurn).toHaveBeenCalledTimes(2);
  expect(err.mock.calls).toEqual([['intake_failed']]); err.mockRestore();
  expect(_sessions.has('s3')).toBe(false); expect(allNeeds(getDb())).toHaveLength(0);
});
test('session idle >30 min is dropped, no partial record', async () => {
  vi.useFakeTimers(); queue({ reply: 'Which parish?', need_record: null }); await handleMessage('s4', 'hi');
  vi.advanceTimersByTime(31 * 60_000); queue({ reply: 'Hello', need_record: null }); await handleMessage('other', 'x');
  expect(_sessions.has('s4')).toBe(false); expect(allNeeds(getDb())).toHaveLength(0);
});
test('concurrent messages on one key are serialized: one insert, one consent', async () => {
  queue({ reply: 'A', need_record: marcia }, { reply: 'B', need_record: marcia });
  const [a, b] = await Promise.all([handleMessage('c1', 'one'), handleMessage('c1', 'two')]);
  expect(allNeeds(getDb())).toHaveLength(2); // sequential: second starts a fresh session after first saved
  expect(a.reply).toContain(CONSENT_MESSAGE); expect(b.reply).toContain(CONSENT_MESSAGE);
  const calls = vi.mocked(claudeTurn).mock.calls.map(c => c[0].map(m => m.content));
  expect(calls).toEqual([['one', 'A'], ['two', 'B']]); // separate sessions (arrays are live refs)
});
test('concurrent non-final turns keep history order, consent once', async () => {
  queue({ reply: 'A', need_record: null }, { reply: 'B', need_record: null });
  const [a, b] = await Promise.all([handleMessage('c2', 'one'), handleMessage('c2', 'two')]);
  expect(a.reply).toContain(CONSENT_MESSAGE); expect(b.reply).toBe('B');
  expect(_sessions.get('c2')!.history.map(m => m.content)).toEqual(['one', 'A', 'two', 'B']);
});
test('insert failure -> apology, session gone', async () => {
  const db = getDb() as any; db.$client.exec('ALTER TABLE needs RENAME TO needs_x');
  const err = vi.spyOn(console, 'error').mockImplementation(() => {});
  try {
    queue({ reply: 'Thanks', need_record: marcia });
    expect(await handleMessage('i1', 'hi')).toEqual({ reply: APOLOGY, record: null });
    expect(_sessions.has('i1')).toBe(false); expect(err.mock.calls).toEqual([['intake_failed']]);
  } finally { err.mockRestore(); db.$client.exec('ALTER TABLE needs_x RENAME TO needs'); }
});
test('session capped at 20 user turns', async () => {
  vi.mocked(claudeTurn).mockResolvedValue({ reply: 'q', need_record: null });
  const err = vi.spyOn(console, 'error').mockImplementation(() => {});
  for (let i = 0; i < 20; i++) await handleMessage('cap', 'x');
  expect(await handleMessage('cap', 'x')).toEqual({ reply: APOLOGY, record: null });
  expect(_sessions.has('cap')).toBe(false); err.mockRestore();
});
test('STOP deletes the session without calling Claude, also for a brand-new session', async () => {
  queue({ reply: 'Which parish?', need_record: null });
  await handleMessage('s6', 'hi'); expect(_sessions.has('s6')).toBe(true);
  vi.mocked(claudeTurn).mockClear();
  expect(await handleMessage('s6', ' Stop ')).toEqual({ reply: 'Stopped. Nothing was saved.', record: null });
  expect(_sessions.has('s6')).toBe(false);
  expect(await handleMessage('s7', 'STOP')).toEqual({ reply: 'Stopped. Nothing was saved.', record: null });
  expect(_sessions.has('s7')).toBe(false); expect(claudeTurn).not.toHaveBeenCalled(); expect(allNeeds(getDb())).toHaveLength(0);
});
test('consent is re-shown when the reply carrying it was not delivered', async () => {
  queue({ reply: 'A', need_record: null }, { reply: 'B', need_record: null }, { reply: 'C', need_record: null });
  expect((await handleMessage('u1', 'hi')).reply).toContain(CONSENT_MESSAGE);
  markReplyUndelivered('u1');
  expect((await handleMessage('u1', 'hi')).reply).toBe(`${CONSENT_MESSAGE}\n\nB`);
  expect((await handleMessage('u1', 'x')).reply).toBe('C');
});
