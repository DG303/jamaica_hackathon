import { describe, it, expect } from 'vitest';
import { synthetic } from './synthetic';
import { NeedRecordSchema, PARISHES, SECTORS, RECOVERY_STATUS } from './schema';
import { deriveMap } from './gaps';
import config from '../data/config.json';

const hit = config.melissaHit;
describe('synthetic', () => {
  it('is deterministic', () => expect(synthetic(1, 800, hit)).toEqual(synthetic(1, 800, hit)));
  it('all records pass the schema', () => synthetic(1, 800, hit).forEach(r => NeedRecordSchema.parse(r)));
  it('every hit parish has Food & bakery >= 5', () => {
    const recs = synthetic(1, 800, hit);
    for (const p of hit) expect(recs.filter(r => r.parish === p && r.sector === 'Food & bakery').length).toBeGreaterThanOrEqual(5);
  });
  it('every hit parish is shown by deriveMap', () => {
    const branches = Object.fromEntries(PARISHES.map(p => [p, 1]));
    const rows = deriveMap(synthetic(1, 800, hit), branches, config.weights, config.k);
    for (const p of hit) expect(rows.find(r => r.parish === p)?.shown).toBe(true);
  });
  it('floor: low count still gives every hit parish x (top-2 sectors + Food & bakery) >= 5', () => {
    const recs = synthetic(1, 50, hit);
    for (const p of hit) {
      const n = (s: string) => recs.filter(r => r.parish === p && r.sector === s).length;
      const top2 = [...SECTORS].sort((a, b) => n(b) - n(a)).slice(0, 2);
      for (const s of new Set([...top2, 'Food & bakery'])) expect(n(s)).toBeGreaterThanOrEqual(5);
    }
  });
  it('follows ECLAC damage: more reports where J$ damage is higher, more hits where more shops were destroyed', () => {
    const recs = synthetic(1, 4000, hit);
    const n = (p: string) => recs.filter(r => r.parish === p).length;
    const hitRate = (p: string) => recs.filter(r => r.parish === p && r.hurricane_impact).length / n(p);
    expect(n('Westmoreland')).toBeGreaterThan(n('St. James'));
    expect(n('St. James')).toBeGreaterThan(n('Kingston'));
    expect(hitRate('Trelawny')).toBeGreaterThan(hitRate('St. James'));
    expect(hitRate('St. James')).toBeGreaterThan(hitRate('Kingston'));
  });
  it('floor: every hit parish has >= 5 hit records in each recovery status', () => {
    const recs = synthetic(1, 50, hit);
    for (const p of hit) for (const st of RECOVERY_STATUS)
      expect(recs.filter(r => r.parish === p && r.recovery_status === st).length).toBeGreaterThanOrEqual(5);
  });
  it('throws on unknown parish', () => expect(() => synthetic(1, 10, ['Atlantis'])).toThrow());
});
