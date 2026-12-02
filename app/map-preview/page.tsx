// Throwaway dev-only preview. The controller deletes this at integration.
import { readFileSync } from 'node:fs';
import Loader from './Loader';
import { deriveMap } from '@/lib/gaps';
import { PARISHES, type NeedRecord } from '@/lib/schema';

const mk = (parish: string, i: number) => ({ parish, sector: 'Tourism', need_band: '250k_1m', hurricane_impact: i % 2 === 0,
  recovery_status: i % 2 === 0 ? 'unaware' : null, aware_of_any_programme: i % 3 === 0, missing_docs: i % 2 ? ['x'] : [], has_collateral: i % 4 === 0 }) as unknown as NeedRecord;
const recs = [['St. Elizabeth', 12], ['Kingston', 7], ['Clarendon', 3]].flatMap(([p, n]) => Array.from({ length: n as number }, (_, i) => mk(p as string, i)));
const branches = Object.fromEntries(PARISHES.map((p, i) => [p, i % 4]));
const parishes = deriveMap(recs, branches, { needValue: 1, recoveryReach: 1, partnerCoverage: 1 }, 5);

export default function Page() { return <Loader parishes={parishes} geojson={JSON.parse(readFileSync('data/regions.geojson', 'utf8'))} />; }
