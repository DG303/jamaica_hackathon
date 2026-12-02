import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { PARISHES } from './schema';

describe('regions.geojson', () => {
  const g = JSON.parse(readFileSync('data/regions.geojson', 'utf8'));
  it('has 14 features whose parish names equal PARISHES', () => {
    expect(g.features).toHaveLength(14);
    expect(new Set(g.features.map((f: any) => f.properties.parish))).toEqual(new Set(PARISHES));
  });
});

describe('public parish context data', () => {
  it('ECLAC commerce damage covers exactly the 14 parishes, as [J$ thousands, % destroyed]', () => {
    const d = JSON.parse(readFileSync('data/eclac-commerce-damage.json', 'utf8'));
    expect(new Set(Object.keys(d.parishes))).toEqual(new Set(PARISHES));
    for (const [jmdK, p] of Object.values(d.parishes) as [number, number][]) { expect(jmdK).toBeGreaterThan(0); expect(p).toBeGreaterThan(0); expect(p).toBeLessThan(100); }
    expect(d.parishes['Westmoreland']).toEqual([12917490, 35.2]);
  });
  it('melissaHit is STATIN\'s 7 most-affected parishes', () => {
    const c = JSON.parse(readFileSync('data/config.json', 'utf8'));
    expect(new Set(c.melissaHit)).toEqual(new Set(['St. Elizabeth', 'Westmoreland', 'Hanover', 'St. James', 'Trelawny', 'St. Ann', 'Manchester']));
  });
});
