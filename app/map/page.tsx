import { readFileSync } from 'node:fs';
import { getDb } from '@/lib/db';
import { latestPublication } from '@/lib/publish';
import PublishButton from './PublishButton';
import ParishMap from './MapLoader';
import BriefPanel from './BriefPanel';
import ParishTable from './ParishTable';
import Counter from './Counter';

export const dynamic = 'force-dynamic';
const SRC = 'Synthetic + live demo';
const ECLAC_SRC = 'ECLAC/IDB/World Bank/PAHO damage assessment 2026, Table X-4 (public data)';

export default function MapPage() {
  const pub = latestPublication(getDb());
  if (!pub) return <main style={{ padding: 24 }}><h1>Deployment map</h1><p>Nothing published yet.</p><PublishButton /></main>;
  const w = pub.weights;
  const geojson = JSON.parse(readFileSync('data/regions.geojson', 'utf8'));
  // Public aggregate context (no personal data), so it shows even for parishes whose need counts are hidden.
  const eclac: Record<string, [number, number]> = JSON.parse(readFileSync('data/eclac-commerce-damage.json', 'utf8')).parishes;
  // Weights shown as their share of the total, so they read as percentages whatever the config adds up to.
  const parts = [{ label: 'Money needed', w: w.needValue }, { label: 'Recovery not reaching', w: w.recoveryReach },
    { label: 'Few partner branches', w: w.partnerCoverage }, ...(w.damage != null ? [{ label: 'Shops destroyed (ECLAC)', w: w.damage, title: ECLAC_SRC }] : [])];
  const wSum = parts.reduce((t, x) => t + x.w, 0) || 1;
  const weights = parts.map(x => ({ ...x, pct: Math.round(100 * x.w / wSum) }));
  return (
    <main className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Development Bank of Jamaica · Hurricane Melissa recovery</p>
          <h1 className="page-title">Deployment map</h1>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 'var(--space-2)' }}>
          <div className="header-meta">
            <span className="tag tag-demo">Synthetic + live demo</span>
            <span>Last published {new Date(pub.publishedAt).toLocaleString()}</span>
            <PublishButton />
          </div>
          <p className="note">In production this publishes weekly, so no single message can be spotted.</p>
        </div>
      </header>
      <div className="summary">
        {pub.islandTotal != null
          ? <section className="counter-group counter-group-total" title={SRC}>
              <p className="card-label">Island total</p>
              <div className="counters"><Counter value={pub.islandTotal} label="Total needs" /></div>
            </section>
          : <section className="card" title={SRC}><p className="card-label">Total needs</p><p>Not shown: fewer than {pub.k}</p></section>}
        <section className="counter-group counter-group-policy" title="DBJ policy (config), not set by AI">
          <p className="card-label">DBJ policy, not set by AI</p>
          <div className="counters counters-4">
            {weights.map(x => <Counter key={x.label} value={x.pct} suffix="%" label={x.label} title={x.title} />)}
          </div>
        </section>
      </div>
      <ParishMap parishes={pub.parishes} geojson={geojson} />
      <h2 className="section-title">All parishes</h2>
      <ParishTable parishes={pub.parishes} eclac={eclac} k={pub.k} />
      <BriefPanel />
    </main>
  );
}
