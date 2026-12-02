import { PARISHES, SECTORS, DOCS, RECOVERY_STATUS, DAMAGE, OWNER_CATEGORY, type NeedRecord } from './schema';
import { rng } from './gaps';

const STATUS_W = [0.35, 0.25, 0.15, 0.15, 0.10]; // unaware, aware_not_applied, applied_waiting, declined, funded
const K = 5;

function band(jmd: number): NeedRecord['need_band'] {
  return jmd < 250_000 ? 'under_250k' : jmd < 1_000_000 ? '250k_1m' : jmd < 5_000_000 ? '1m_5m' : jmd < 30_000_000 ? '5m_30m' : 'over_30m';
}

export function synthetic(seed: number, count: number, melissaHit: string[]): NeedRecord[] {
  const r = rng(seed), pick = <T,>(a: readonly T[]): T => a[Math.floor(r() * a.length)];
  const weighted = PARISHES.flatMap(p => melissaHit.includes(p) ? [p, p, p] : [p]);
  const make = (parish: NeedRecord['parish'], sector: NeedRecord['sector']): NeedRecord => {
    const hit = r() < (melissaHit.includes(parish) ? 0.7 : 0.1);
    let recovery_status: NeedRecord['recovery_status'] = null;
    if (hit) {
      let x = r(), i = 0;
      while (i < 4 && x >= STATUS_W[i]) x -= STATUS_W[i++];
      recovery_status = RECOVERY_STATUS[i];
    }
    const aware = recovery_status !== null && recovery_status !== 'unaware';
    return {
      parish, sector,
      damage_category: hit ? pick(DAMAGE) : pick(['income_loss', 'other'] as const),
      need_band: band(200_000 * Math.pow(25, r())),
      hurricane_impact: hit, recovery_status,
      aware_of_any_programme: aware || r() < 0.45,
      has_collateral: r() < 0.35,
      missing_docs: DOCS.filter(() => r() < 0.3),
      owner_category: r() < 0.5 ? null : pick(OWNER_CATEGORY),
    };
  };
  const out = Array.from({ length: count }, () => make(pick(weighted), pick(SECTORS)));
  // Floor (ADR 0006): each hit parish x (top-2 sectors + Food & bakery) has >= K records.
  for (const p of melissaHit as NeedRecord['parish'][]) {
    const n = (s: string) => out.filter(x => x.parish === p && x.sector === s).length;
    const top2 = [...SECTORS].sort((a, b) => n(b) - n(a)).slice(0, 2);
    for (const s of new Set([...top2, 'Food & bakery' as const]))
      while (n(s) < K) out.push(make(p, s));
  }
  return out;
}
