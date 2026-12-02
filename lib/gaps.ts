import { PARISHES, SECTORS, RECOVERY_STATUS, BAND_MIDPOINT_JMD, type NeedRecord } from './schema';

export type GapKey = 'recoveryReach' | 'awareness' | 'readiness' | 'collateral';
const RECORD_GAPS: GapKey[] = ['recoveryReach', 'awareness', 'readiness', 'collateral'];
export const GAP_LABELS: Record<GapKey, string> = {
  recoveryReach: 'Hit by Melissa, not yet funded', awareness: "Doesn't know any DBJ programme",
  readiness: 'Missing paperwork', collateral: 'No collateral',
};
export const GAP_LEVERS: Record<GapKey, string> = {
  collateral: 'DBJ partial credit guarantee (up to 80%); ORBIT where sector qualifies',
  awareness: 'Outreach via partners and ambassador workshops',
  readiness: 'Technical assistance, bookkeeping support',
  recoveryReach: 'unaware → outreach; aware_not_applied → readiness help; declined → readiness or guarantee; applied_waiting → partner processing capacity',
};
// damage is optional so publications saved before it existed still load (treated as 0).
export type Weights = { needValue: number; recoveryReach: number; partnerCoverage: number; damage?: number };

export type HiddenRow = { parish: string; branches: number; shown: false };
export type ShownRow = {
  parish: string; branches: number; shown: true; n: number; valueJmd: number;
  needPerBranchJmd: number | null; // proxy: null = no partner branch
  affected: number | null; recoveryReachGap: number | null;
  recoveryBreakdown: { status: string; n: number }[]; otherStatusesN: number;
  gapShares: Record<GapKey, number | null>; topBlockers: GapKey[]; partnerCoverageGap: number; score: number;
  damageShare: number | null; // public ECLAC share of commercial stock destroyed (0..1); null = no figure
  sectors: { sector: string; n: number }[]; otherSectorsN: number;
};
export type ParishRow = HiddenRow | ShownRow;

export function rng(seed: number): () => number { // mulberry32: same seed, same invented owners, every run
  return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

export function gapsFor(r: NeedRecord): GapKey[] {
  const g: GapKey[] = [];
  if (r.hurricane_impact && r.recovery_status !== 'funded') g.push('recoveryReach');
  if (!r.aware_of_any_programme) g.push('awareness');
  if (r.missing_docs.length) g.push('readiness');
  if (!r.has_collateral) g.push('collateral');
  return g;
}

// Data Protection Act, 2020: no published count may trace back to one person.
// Hide cells under k; if the hidden cells add up to under k, also hide the next-smallest,
// otherwise (total − visible cells) would reveal them.
export function suppress(cells: { key: string; n: number }[], k: number): Set<string> {
  const sorted = cells.filter(c => c.n > 0).sort((a, b) => a.n - b.n);
  const hidden = new Set(sorted.filter(c => c.n < k).map(c => c.key));
  let total = sorted.filter(c => hidden.has(c.key)).reduce((t, c) => t + c.n, 0);
  for (const c of sorted) {
    if (!hidden.size || total >= k) break;
    if (!hidden.has(c.key)) { hidden.add(c.key); total += c.n; }
  }
  return hidden;
}

// A derived count c out of published total T is publishable only if both c and T - c are 0 or >= k (ADR 0006).
const ok = (c: number, T: number, k: number) => (c === 0 || c >= k) && (T - c === 0 || T - c >= k);

export const islandTotal = (records: NeedRecord[], k: number): number | null => records.length >= k ? records.length : null;

// Split cells into published ones and one merged "other" count (complementary suppression).
function publish<T extends string>(cells: { key: T; n: number }[], k: number) {
  const nz = cells.filter(c => c.n > 0), hidden = suppress(nz, k);
  return { shown: nz.filter(c => !hidden.has(c.key)), other: nz.filter(c => hidden.has(c.key)).reduce((t, c) => t + c.n, 0), hiddenKeys: [...hidden] };
}

// damage: public ECLAC share of each parish's commercial stock destroyed (0..1). Public aggregate data, so its maximum
// is taken over all parishes, not just shown ones.
export function deriveMap(records: NeedRecord[], branches: Record<string, number>, weights: Weights, k: number,
  damage: Record<string, number> = {}): ParishRow[] {
  const rows = PARISHES.map(parish => {
    const rs = records.filter(r => r.parish === parish);
    const valueJmd = Math.round(rs.reduce((s, r) => s + BAND_MIDPOINT_JMD[r.need_band], 0) / 1e6) * 1e6; // J$1M: band mixes can't be pinned
    return { parish, rs, n: rs.length, valueJmd, branches: branches[parish] ?? 0 };
  });
  const hiddenParishes = suppress(rows.map(r => ({ key: r.parish, n: r.n })), k);
  const vis = rows.filter(r => r.n && !hiddenParishes.has(r.parish)); // maxima over shown rows only: hidden n must not leak
  const maxPerBranch = Math.max(1e-9, ...vis.filter(r => r.branches).map(r => r.n / r.branches));
  const w = weights, wDamage = w.damage ?? 0, wSum = w.needValue + w.recoveryReach + w.partnerCoverage + wDamage;
  const maxDamage = Math.max(1e-9, ...Object.values(damage));
  const maxValue = Math.max(1, ...vis.map(r => r.valueJmd));

  const out = rows.map((r): ParishRow => {
    if (!r.n || hiddenParishes.has(r.parish)) return { parish: r.parish, branches: r.branches, shown: false }; // no numbers leave the module
    const affected = r.rs.filter(x => x.hurricane_impact);
    const affectedOk = ok(affected.length, r.n, k); // Review Focus 4: small affected counts are not published
    const notFunded = affected.filter(x => x.recovery_status !== 'funded').length;
    const rec = affectedOk
      ? publish(RECOVERY_STATUS.map(s => ({ key: s as string, n: affected.filter(x => x.recovery_status === s).length })), k)
      : { shown: [], other: 0, hiddenKeys: [] as string[] };
    // gap = 1 - funded/affected: with funded inside a merged "other" of 2+ statuses, other - funded would expose the rest
    const fundedPinned = rec.hiddenKeys.includes('funded') && rec.hiddenKeys.length > 1;
    const recoveryReachGap = affectedOk && affected.length > 0 && !fundedPinned && ok(notFunded, affected.length, k) ? notFunded / affected.length : null;
    const gapShares = Object.fromEntries(RECORD_GAPS.map(g => {
      const c = r.rs.filter(x => gapsFor(x).includes(g)).length;
      return [g, ok(c, r.n, k) && (g !== 'recoveryReach' || recoveryReachGap !== null) ? c / r.n : null];
    })) as Record<GapKey, number | null>;
    const partnerCoverageGap = r.branches === 0 ? 1 : (r.n / r.branches) / maxPerBranch;
    const damageShare = damage[r.parish] ?? null;
    const score = !wSum ? 0 : Math.round(100 * (w.needValue * r.valueJmd / maxValue
      + w.recoveryReach * (recoveryReachGap ?? 0) + w.partnerCoverage * partnerCoverageGap
      + wDamage * (damageShare ?? 0) / maxDamage) / wSum);
    const sec = publish(SECTORS.map(s => ({ key: s as string, n: r.rs.filter(x => x.sector === s).length })), k);
    return {
      parish: r.parish, branches: r.branches, shown: true, n: r.n, valueJmd: r.valueJmd,
      needPerBranchJmd: r.branches ? r.valueJmd / r.branches : null,
      affected: affectedOk ? affected.length : null, recoveryReachGap,
      recoveryBreakdown: rec.shown.map(c => ({ status: c.key, n: c.n })), otherStatusesN: rec.other,
      gapShares, topBlockers: RECORD_GAPS.filter(g => gapShares[g]).sort((a, b) => gapShares[b]! - gapShares[a]!).slice(0, 3),
      partnerCoverageGap, score, damageShare,
      sectors: sec.shown.map(c => ({ sector: c.key, n: c.n })), otherSectorsN: sec.other,
    };
  });
  return out.sort((a, b) => Number(b.shown) - Number(a.shown) || (a.shown && b.shown ? b.score - a.score : 0) || a.parish.localeCompare(b.parish));
}
