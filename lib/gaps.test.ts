import { test, expect } from 'vitest';
import { deriveMap, islandTotal, gapsFor, suppress, rng, ShownRow } from './gaps';
import { synthetic } from './synthetic';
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
  const rs = ['unaware', 'declined', 'applied_waiting', 'aware_not_applied', 'funded'].map(s => rec({ recovery_status: s as NeedRecord['recovery_status'] }));
  const se = row(rs) as ShownRow;
  expect(se.recoveryReachGap).toBeNull(); // 4 not funded / 1 funded: complement < k
  expect(se.affected).toBe(5);
  expect(se.valueJmd).toBe(13_000_000); // 12.5M rounded to J$1M
  expect(se.needPerBranchJmd).toBe(6_500_000);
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

test('recoveryReachGap published when affected, not-funded and funded all pass k', () => {
  const rs = [...Array(5).fill(rec()), ...Array(5).fill(rec({ recovery_status: 'funded' }))];
  expect((row(rs) as ShownRow).recoveryReachGap).toBeCloseTo(0.5);
});
test('leak property: every implied count is 0 or >= 5', () => {
  const ok = (c: number) => expect(c === 0 || c >= 5, `count ${c}`).toBe(true);
  const hit = ['St. Elizabeth', 'Westmoreland', 'Hanover', 'St. James', 'Trelawny', 'Manchester'];
  const sets = [1, 2, 3, 4, 5, 6].flatMap(seed => [60, 150, 400].map(c => synthetic(seed, c, hit)));
  sets.push([...Array(5).fill(rec()), rec({ hurricane_impact: false, recovery_status: null })],
    [...Array(7).fill(rec()), ...Array(3).fill(rec({ hurricane_impact: false, recovery_status: null }))],
    [...Array(9).fill(rec()), rec({ recovery_status: 'funded' }), ...Array(5).fill(rec({ sector: 'Tourism' }))]);
  let shown = 0;
  for (const rs of sets) for (const r of deriveMap(rs, BR, W, 5)) {
    if (!r.shown) continue; shown++;
    ok(r.n);
    if (r.affected !== null) { ok(r.affected); ok(r.n - r.affected); }
    if (r.recoveryReachGap !== null) {
      expect(r.affected).not.toBeNull();
      const nf = Math.round(r.recoveryReachGap * r.affected!); ok(nf); ok(r.affected! - nf);
      const funded = r.affected! - nf; // gap shown + funded hidden: the rest of "other" must not be derivable
      if (funded > 0 && !r.recoveryBreakdown.some(b => b.status === 'funded')) ok(r.otherStatusesN - funded);
    }
    if (r.affected === null) { expect(r.recoveryReachGap).toBeNull(); expect(r.recoveryBreakdown).toEqual([]); expect(r.otherStatusesN).toBe(0); }
    for (const [g, v] of Object.entries(r.gapShares)) if (v !== null) {
      const c = Math.round(v * r.n); ok(c); ok(r.n - c);
      if (g === 'recoveryReach') { expect(r.affected).not.toBeNull(); ok(r.affected! - c); }
    }
    if (r.affected === null) expect(r.gapShares.recoveryReach).toBeNull();
    r.sectors.forEach(s => ok(s.n)); ok(r.otherSectorsN);
    ok(r.n - r.sectors.reduce((t, s) => t + s.n, 0));
    r.recoveryBreakdown.forEach(b => ok(b.n)); ok(r.otherStatusesN);
    if (r.affected !== null) ok(r.affected - r.recoveryBreakdown.reduce((t, b) => t + b.n, 0));
  }
  expect(shown).toBeGreaterThan(20);
});

test('gapShares.recoveryReach is null when the reach gap is withheld (funded = affected - share*n)', () => {
  const rs = [...Array(7).fill(rec()), ...Array(3).fill(rec({ recovery_status: 'funded' })),
    ...Array(20).fill(rec({ hurricane_impact: false, recovery_status: null }))];
  const se = row(rs) as ShownRow;
  expect(se.affected).toBe(10); expect(se.recoveryReachGap).toBeNull(); expect(se.gapShares.recoveryReach).toBeNull();
});
test('reach gap withheld when funded hides in a multi-status "other" (20 affected: 11 unaware, 3 declined, 6 funded)', () => {
  const rs = [...Array(11).fill(rec()), ...Array(3).fill(rec({ recovery_status: 'declined' })), ...Array(6).fill(rec({ recovery_status: 'funded' }))];
  const se = row(rs) as ShownRow;
  expect(se.otherStatusesN).toBe(9); expect(se.recoveryBreakdown).toEqual([{ status: 'unaware', n: 11 }]);
  expect(se.recoveryReachGap).toBeNull(); expect(se.gapShares.recoveryReach).toBeNull();
});
test('hidden parish does not influence shown rows via normalisation maxima', () => {
  const base = [...Array(10).fill(rec()), ...Array(8).fill(rec({ parish: 'Portland' }))];
  const hidden = [...Array(4).fill(rec({ parish: 'Kingston', need_band: 'over_30m' })), rec({ parish: 'Hanover' })]; // total 5: no extra cell hidden
  const br = { ...BR, Kingston: 1 }; // 4 records / 1 branch: highest n/branches, and hidden
  const a = deriveMap(base, br, W, 5), b = deriveMap([...base, ...hidden], br, W, 5);
  expect(b.find(r => r.parish === 'Kingston')!.shown).toBe(false);
  for (const p of ['St. Elizabeth', 'Portland']) expect(b.find(r => r.parish === p)).toEqual(a.find(r => r.parish === p));
});
test('valueJmd is rounded to J$1M', () => {
  const se = row(Array(5).fill(rec({ need_band: 'under_250k' }))) as ShownRow; // 5 x 150k = 750k
  expect(se.valueJmd).toBe(1_000_000); expect(se.needPerBranchJmd).toBe(500_000);
});

test('damage weight: higher ECLAC share destroyed raises score; no damage weight keeps the old score', () => {
  const rs = [...Array(6).fill(rec({})), ...Array(6).fill(rec({ parish: 'Hanover' }))];
  const W4 = { ...W, damage: 25 }, dmg = { 'St. Elizabeth': 0.28, Hanover: 0.14 };
  const se = deriveMap(rs, BR, W4, 5, dmg).find(r => r.parish === 'St. Elizabeth') as ShownRow;
  const ha = deriveMap(rs, BR, W4, 5, dmg).find(r => r.parish === 'Hanover') as ShownRow;
  expect(se.score).toBeGreaterThan(ha.score);
  expect(se.damageShare).toBe(0.28);
  expect((deriveMap(rs, BR, W, 5, dmg).find(r => r.parish === 'St. Elizabeth') as ShownRow).score)
    .toBe((deriveMap(rs, BR, W, 5).find(r => r.parish === 'St. Elizabeth') as ShownRow).score);
});
