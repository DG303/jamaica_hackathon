import { test, expect, vi, beforeEach, afterEach } from 'vitest';
vi.mock('./claude', () => ({ claudeTurn: vi.fn() }));
process.env.DB_PATH = ':memory:';
import { claudeTurn } from './claude';
import { handleMessage, _sessions } from './intake';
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
  expect(await handleMessage('s3', 'hi')).toEqual({ reply: APOLOGY, record: null });
  expect(_sessions.has('s3')).toBe(false); expect(allNeeds(getDb())).toHaveLength(0);
});
test('session idle >30 min is dropped, no partial record', async () => {
  vi.useFakeTimers(); queue({ reply: 'Which parish?', need_record: null }); await handleMessage('s4', 'hi');
  vi.advanceTimersByTime(31 * 60_000); queue({ reply: 'Hello', need_record: null }); await handleMessage('other', 'x');
  expect(_sessions.has('s4')).toBe(false); expect(allNeeds(getDb())).toHaveLength(0);
});
