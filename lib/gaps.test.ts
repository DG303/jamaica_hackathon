import { test, expect } from 'vitest';
import { deriveMap, islandTotal, gapsFor, suppress, rng, ShownRow } from './gaps';
import { PARISHES, type NeedRecord } from './schema';

const BR: Record<string, number> = Object.fromEntries(PARISHES.map(p => [p, 2]));
BR['St. Thomas'] = 0;
const W = { needValue: 40, recoveryReach: 40, partnerCoverage: 20 };
const rec = (o: Partial<NeedRecord> = {}): NeedRecord => ({
  parish: 'St. Elizabeth', sector: 'Food & bakery', damage_category: 'roof', need_band: '1m_5m',
  hurricane_impact: true, recovery_status: 'unaware', aware_of_any_programme: false, has_collateral: false,
  missing_docs: ['tax_compliance_certificate', 'bookkeeping_records'], owner_category: 'women', ...o,
});
const row = (rs: NeedRecord[], p = 'St. Elizabeth') => deriveMap(rs, BR, W, 5).find(r => r.parish === p)!;

test('complementary suppression: 5 farmers + 1 baker → only "Other sectors combined: 6"', () => {
  const se = row([...Array(5).fill(rec({ sector: 'Farming & fishing', hurricane_impact: false, recovery_status: null })), rec({})]) as ShownRow;
  expect(se.sectors).toEqual([]); expect(se.otherSectorsN).toBe(6);
});
test('parish under 5 is hidden and carries no numbers', () => {
  expect(row([rec({})])).toEqual({ parish: 'St. Elizabeth', branches: 2, shown: false });
});
test('empty parish is indistinguishable from hidden one', () => {
  const rs = [rec({})];
  expect(Object.keys(row(rs, 'Portland'))).toEqual(Object.keys(row(rs)));
});
test('recovery reach gap counts declined and waiting as not reached; funded as reached', () => {
  const rs = ['unaware', 'declined', 'applied_waiting', 'aware_not_applied', 'funded'].map(s => rec({ recovery_status: s as any }));
  const se = row(rs) as ShownRow;
  expect(se.recoveryReachGap).toBeCloseTo(0.8);
  expect(se.affected).toBe(5);
  expect(se.valueJmd).toBe(5 * 2_500_000);
  expect(se.needPerBranchJmd).toBe(5 * 2_500_000 / 2);
  expect(se.recoveryBreakdown).toEqual([]); expect(se.otherStatusesN).toBe(5);
});
test('fewer than 5 affected → recoveryReachGap null and affected unpublished', () => {
  const se = row([...Array(5).fill(rec({ hurricane_impact: false, recovery_status: null })), rec({})]) as ShownRow;
  expect(se.recoveryReachGap).toBeNull(); expect(se.affected).toBeNull();
  expect(se.recoveryBreakdown).toEqual([]); expect(se.otherStatusesN).toBe(0);
});
test('hidden recovery statuses merge into otherStatusesN', () => {
  const rs = [...Array(6).fill(rec()), ...Array(4).fill(rec({ recovery_status: 'funded' })), rec({ recovery_status: 'declined' })];
  const se = row(rs) as ShownRow;
  expect(se.recoveryBreakdown).toEqual([{ status: 'unaware', n: 6 }]); expect(se.otherStatusesN).toBe(5);
});
test('island total suppressed under k', () => { expect(islandTotal([rec({})], 5)).toBeNull(); expect(islandTotal(Array(5).fill(rec()), 5)).toBe(5); });
test('zero branches → needPerBranchJmd null, partnerCoverageGap 1', () => {
  const st = row(Array(5).fill(rec({ parish: 'St. Thomas' })), 'St. Thomas') as ShownRow;
  expect(st.needPerBranchJmd).toBeNull(); expect(st.partnerCoverageGap).toBe(1);
});
test('gapsFor and rng', () => {
  expect(gapsFor(rec())).toEqual(['recoveryReach', 'awareness', 'readiness', 'collateral']);
  expect(gapsFor(rec({ recovery_status: 'funded', aware_of_any_programme: true, has_collateral: true, missing_docs: [] }))).toEqual([]);
  expect(rng(1)()).toBe(rng(1)());
  expect([...suppress([{ key: 'a', n: 2 }, { key: 'b', n: 6 }], 5)].sort()).toEqual(['a', 'b']);
});
