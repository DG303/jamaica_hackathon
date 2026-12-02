import { desc } from 'drizzle-orm';
import { allNeeds, publications, type Db } from './db';
import { deriveMap, islandTotal, type ParishRow, type Weights } from './gaps';
import { PARISHES } from './schema';
import config from '../data/config.json';
import partners from '../data/partners.json';
import eclac from '../data/eclac-commerce-damage.json';

export type Publication = { publishedAt: number; k: number; weights: Weights; islandTotal: number | null; parishes: ParishRow[] };

export function branchesByParish(): Record<string, number> {
  const out: Record<string, number> = Object.fromEntries(PARISHES.map(p => [p, 0]));
  for (const b of partners as { parish: string }[]) out[b.parish] = (out[b.parish] ?? 0) + 1;
  return out;
}

// ECLAC Table X-4: share of each parish's commercial stock destroyed (public aggregate data), 0..1.
export function damageByParish(): Record<string, number> {
  return Object.fromEntries(Object.entries(eclac.parishes as Record<string, number[]>).map(([p, [, pctDestroyed]]) => [p, pctDestroyed / 100]));
}

// Computes from ALL needs; the only writer of the published map.
export function publish(db: Db): Publication {
  const records = allNeeds(db), { k, weights } = config;
  const pub: Publication = { publishedAt: Date.now(), k, weights, islandTotal: islandTotal(records, k),
    parishes: deriveMap(records, branchesByParish(), weights, k, damageByParish()) };
  db.insert(publications).values({ published_at: pub.publishedAt, payload: JSON.stringify(pub) }).run();
  return pub;
}

export function latestPublication(db: Db): Publication | null {
  const row = db.select().from(publications).orderBy(desc(publications.id)).limit(1).get();
  return row ? JSON.parse(row.payload) : null;
}
