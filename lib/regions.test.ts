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
