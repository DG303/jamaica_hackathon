import { PARISHES, SECTORS, DOCS, RECOVERY_STATUS, DAMAGE, OWNER_CATEGORY, type NeedRecord } from './schema';
import { rng } from './gaps';
import config from '../data/config.json';

const STATUS_W: Record<(typeof RECOVERY_STATUS)[number], number> =
  { unaware: 0.35, aware_not_applied: 0.25, applied_waiting: 0.15, declined: 0.15, funded: 0.10 };

function band(jmd: number): NeedRecord['need_band'] {
  return jmd < 250_000 ? 'under_250k' : jmd < 1_000_000 ? '250k_1m' : jmd < 5_000_000 ? '1m_5m' : jmd < 30_000_000 ? '5m_30m' : 'over_30m';
}

export function synthetic(seed: number, count: number, melissaHit: string[], k: number = config.k): NeedRecord[] {
  const bad = melissaHit.filter(p => !(PARISHES as readonly string[]).includes(p));
  if (bad.length) throw new Error(`unknown parish: ${bad.join(', ')}`);
  const r = rng(seed), pick = <T,>(a: readonly T[]): T => a[Math.floor(r() * a.length)];
  const weighted = PARISHES.flatMap(p => melissaHit.includes(p) ? [p, p, p] : [p]);
  const make = (parish: NeedRecord['parish'], sector: NeedRecord['sector']): NeedRecord => {
    const hit = r() < (melissaHit.includes(parish) ? 0.7 : 0.1);
    let recovery_status: NeedRecord['recovery_status'] = null;
    if (hit) {
      let x = r();
      recovery_status = RECOVERY_STATUS[RECOVERY_STATUS.length - 1];
      for (const st of RECOVERY_STATUS) { if (x < STATUS_W[st]) { recovery_status = st; break; } x -= STATUS_W[st]; }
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
  // Floor (ADR 0006): each hit parish x (top-2 sectors + Food & bakery) has (>= k) records.
  for (const p of melissaHit as NeedRecord['parish'][]) {
    const n = (s: string) => out.filter(x => x.parish === p && x.sector === s).length;
    const top2 = [...SECTORS].sort((a, b) => n(b) - n(a)).slice(0, 2);
    for (const s of new Set([...top2, 'Food & bakery' as const]))
      while (n(s) < k) out.push(make(p, s));
  }
  return out;
}
