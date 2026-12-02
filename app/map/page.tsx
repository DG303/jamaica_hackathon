import { jmd, pct } from '@/lib/format';
import { readFileSync } from 'node:fs';
import { getDb } from '@/lib/db';
import { latestPublication } from '@/lib/publish';
import { GAP_LABELS } from '@/lib/gaps';
import PublishButton from './PublishButton';
import ParishMap from './MapLoader';
import BriefPanel from './BriefPanel';

export const dynamic = 'force-dynamic';
const SRC = 'Synthetic + live demo', PARTNER_SRC = 'Public info';
const ECLAC_SRC = 'ECLAC/IDB/World Bank/PAHO damage assessment 2026, Table X-4 (public data)';
const cell: React.CSSProperties = { padding: '6px 8px', borderBottom: '1px solid #ddd', textAlign: 'left', verticalAlign: 'top' };
const chip: React.CSSProperties = { display: 'inline-block', background: '#eef', borderRadius: 8, padding: '1px 6px', margin: 2, fontSize: 12 };
const muted: React.CSSProperties = { color: '#777' };
const few = (k: number) => <span style={muted}>{`fewer than ${k}`}</span>;

export default function MapPage() {
  const pub = latestPublication(getDb());
  if (!pub) return <main style={{ padding: 24 }}><h1>Deployment map</h1><p>Nothing published yet.</p><PublishButton /></main>;
  const w = pub.weights;
  const geojson = JSON.parse(readFileSync('data/regions.geojson', 'utf8'));
  // Public aggregate context (no personal data), so it shows even for parishes whose need counts are hidden.
  const eclac: Record<string, [number, number]> = JSON.parse(readFileSync('data/eclac-commerce-damage.json', 'utf8')).parishes;
  const dmg = (p: string) => eclac[p] ? <td style={cell} title={ECLAC_SRC}>J${(eclac[p][0] / 1e6).toFixed(1)}bn <span style={muted}>· {eclac[p][1]}% of shops</span></td> : <td style={cell} />;
  return (
    <main style={{ padding: 24, fontFamily: 'system-ui, sans-serif' }}>
      <h1>Deployment map</h1>
      <p>
        Last published {new Date(pub.publishedAt).toLocaleString()} <PublishButton />{' '}
        <span style={{ ...chip, background: '#ffe9a8' }}>Synthetic + live demo</span>
      </p>
      <p style={muted}>In production this publishes weekly, so no single message can be spotted.</p>
      <p title={SRC}>Total needs: {pub.islandTotal ?? `Not shown: fewer than ${pub.k}`}</p>
      <section title="DBJ policy (config), not set by AI" style={{ border: '1px solid #ccc', padding: 8, margin: '12px 0' }}>
        <b>DBJ policy, not set by AI</b>
        <div>Money needed {w.needValue} · Recovery not reaching {w.recoveryReach} · Few partner branches {w.partnerCoverage}</div>
      </section>
      <ParishMap parishes={pub.parishes} geojson={geojson} />
      <table style={{ borderCollapse: 'collapse', width: '100%' }}>
        <thead><tr>{['Parish', 'Commerce damage (ECLAC, public)', 'Needs', 'Money asked', 'Priority score', 'Recovery not reaching',
          'Need per partner branch (proxy)', 'Partner branches', 'Top blockers', 'Sectors'].map(h => <th key={h} style={cell}>{h}</th>)}</tr></thead>
        <tbody>{pub.parishes.map(r => !r.shown ? (
          <tr key={r.parish}><td style={{ ...cell, ...muted }}>{r.parish}</td>{dmg(r.parish)}
            <td style={{ ...cell, ...muted }} colSpan={8}>{`Not shown: fewer than ${pub.k}, or held back so a smaller count can't be worked out`}</td></tr>
        ) : (
          <tr key={r.parish}>
            <td style={cell}><b>{r.parish}</b></td>
            {dmg(r.parish)}
            <td style={cell} title={SRC}>{r.n}</td>
            <td style={cell} title={SRC}>{jmd(r.valueJmd)}</td>
            <td style={cell} title={SRC}>{r.score}</td>
            <td style={cell} title={SRC}>{r.recoveryReachGap == null ? few(pub.k) : <>{pct(r.recoveryReachGap)} <span style={muted}>of {r.affected}</span></>}</td>
            <td style={cell} title={`${SRC}; branches from ${PARTNER_SRC}`}>{r.needPerBranchJmd == null ? <span style={muted}>no partner branch</span> : jmd(r.needPerBranchJmd)}</td>
            <td style={cell} title={PARTNER_SRC}>{r.branches}</td>
            <td style={cell}>{r.topBlockers.map(g => <span key={g} style={chip} title={SRC}>{GAP_LABELS[g]} {r.gapShares[g] == null ? few(pub.k) : pct(r.gapShares[g]!)}</span>)}</td>
            <td style={cell}>{r.sectors.map(s => <span key={s.sector} style={chip} title={SRC}>{s.sector}: {s.n}</span>)}
              {r.otherSectorsN > 0 && <span style={chip} title={SRC}>Other sectors combined: {r.otherSectorsN}</span>}</td>
          </tr>
        ))}</tbody>
      </table>
      <BriefPanel />
    </main>
  );
}
