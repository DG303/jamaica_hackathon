import { describe, it, expect } from 'vitest';
import { synthetic } from './synthetic';
import { NeedRecordSchema, PARISHES } from './schema';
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
});
