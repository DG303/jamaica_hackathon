import { expect, test } from 'vitest';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { getDb, insertNeed } from './db';
import { publish, latestPublication, branchesByParish } from './publish';
import type { NeedRecord } from './schema';

const base: NeedRecord = { parish:'St. Elizabeth', sector:'Food & bakery', damage_category:'roof', need_band:'1m_5m',
  hurricane_impact:true, recovery_status:'unaware', aware_of_any_programme:false, has_collateral:false,
  missing_docs:[], owner_category:'women' };
// getDb caches per path, so each test gets its own file
const fresh = () => getDb(join(mkdtempSync(join(tmpdir(), 'pub-')), 'app.db'));
const seed = (db: ReturnType<typeof getDb>, parish: NeedRecord['parish'], n: number) =>
  Array.from({ length: n }, () => insertNeed(db, { ...base, parish }));

test('hidden parishes in a publication carry no counts', () => {
  const db = fresh(); seed(db, 'Portland', 3); seed(db, 'St. Elizabeth', 6);
  const p = publish(db);
  expect(Object.keys(p.parishes.find(r => r.parish === 'Portland')!).sort()).toEqual(['branches', 'parish', 'shown']);
  expect(p.islandTotal).toBe(9);
});
test('map only changes on publish', () => {
  const db = fresh(); seed(db, 'St. Elizabeth', 6);
  const p1 = publish(db); seed(db, 'St. Elizabeth', 1);
  expect(latestPublication(db)).toEqual(p1);
  const p2 = publish(db);
  expect(latestPublication(db)).toEqual(p2);
  expect(p2.parishes.find(r => r.parish === 'St. Elizabeth')).toMatchObject({ n: 7 });
});
test('publishing twice with no new records gives identical figures', () => {
  const db = fresh(); seed(db, 'St. Elizabeth', 6);
  expect(publish(db).parishes).toEqual(publish(db).parishes);
});
test('no publication yet, and branch counts cover every parish', () => {
  expect(latestPublication(fresh())).toBeNull();
  const b = branchesByParish();
  expect(Object.keys(b).length).toBe(14);
  expect(Object.values(b).reduce((a, c) => a + c, 0)).toBe(80);
});
