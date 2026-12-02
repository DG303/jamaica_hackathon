'use client';
import { useState } from 'react';
import { MapContainer, GeoJSON, TileLayer } from 'react-leaflet';
import type { PathOptions } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { GAP_LABELS, GAP_LEVERS, type ParishRow, type ShownRow } from '@/lib/gaps';

const RAMP = ['#e5f5e0', '#a1d99b', '#74c476', '#31a354', '#006d2c']; // 5-step sequential green, light to dark
const GREY = '#c9c9c9';
const bin = (score: number) => Math.min(4, Math.max(0, Math.floor(score / 20)));
const pct = (x: number) => `${Math.round(x * 100)}%`;
// TODO(controller): types widen at merge (gapShares: number | null, affected/recoveryReachGap may be null)
const FEWER = <span style={{ color: '#767676' }}>fewer than 5</span>;
const SRC = 'Synthetic + live demo';

export default function ParishMap({ parishes, geojson }: { parishes: ParishRow[]; geojson: GeoJSON.FeatureCollection }) {
  const [sel, setSel] = useState<string | null>(null);
  const byName = new Map(parishes.map(p => [p.parish, p]));
  const row = sel ? byName.get(sel) : undefined;
  // hidden and empty parishes (no row) share one grey and carry no numbers
  const fill = (name: string) => { const r = byName.get(name); return r?.shown ? RAMP[bin(r.score)] : GREY; };

  return (
    <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
      <div style={{ flex: '2 1 480px' }}>
        <MapContainer center={[18.15, -77.3]} zoom={9} style={{ height: 460 }} scrollWheelZoom={false}>
          <TileLayer attribution="&copy; OpenStreetMap" url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" opacity={0.4} />
          <GeoJSON key={`${sel}|${parishes.map(p => p.shown ? p.score : 'x').join()}`} data={geojson}
            style={(f): PathOptions => { const n = f!.properties.parish as string;
              return { fillColor: fill(n), fillOpacity: 0.85, color: n === sel ? '#000' : '#fff', weight: n === sel ? 3 : 1 }; }}
            onEachFeature={(f, layer) => layer.on('click', () => setSel(f.properties.parish))} />
        </MapContainer>
        <div style={{ marginTop: 8, fontSize: 13 }}>
          <b>Deployment priority score (proxy: need vs. partner reach)</b>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 4 }}>
            lower {RAMP.map(c => <span key={c} style={{ background: c, width: 28, height: 14, display: 'inline-block' }} />)} higher
            <span style={{ background: GREY, width: 28, height: 14, display: 'inline-block', marginLeft: 12 }} /> not published
          </div>
        </div>
      </div>
      <aside style={{ flex: '1 1 260px', fontSize: 14 }}>
        {!sel ? <p>Click a parish.</p> : <h3>{sel}</h3>}
        {sel && (row?.shown ? <Panel r={row} /> : <p>Not enough records to publish this parish.</p>)}
      </aside>
    </div>
  );
}

function Panel({ r }: { r: ShownRow }) {
  return (
    <div>
      <p title={SRC}>n = {r.n} · ≈ JMD {r.valueJmd.toLocaleString()}</p>
      <p title={SRC}>Recovery reach gap: {r.recoveryReachGap == null || r.affected == null ? FEWER : `${pct(r.recoveryReachGap)} of ${r.affected} affected`}</p>
      {r.recoveryBreakdown.length > 0 && <ul>
        {r.recoveryBreakdown.map(b => <li key={b.status} title={SRC}>{b.status}: {b.n}</li>)}
        {r.otherStatusesN > 0 && <li title={SRC}>Other statuses combined: {r.otherStatusesN}</li>}
      </ul>}
      <h4>Top blockers</h4>
      <ul>{r.topBlockers.map(g => <li key={g} title={SRC}><b>{GAP_LABELS[g]}</b> ({(r.gapShares as Record<string, number | null>)[g] == null ? FEWER : pct(r.gapShares[g]!)}) — {GAP_LEVERS[g]}</li>)}</ul>
      <h4>Sectors</h4>
      <ul>
        {r.sectors.map(s => <li key={s.sector} title={SRC}>{s.sector}: {s.n}</li>)}
        {r.otherSectorsN > 0 && <li title={SRC}>Other sectors combined: {r.otherSectorsN}</li>}
      </ul>
      <p title="Public info">Need per branch (proxy): {r.needPerBranchJmd === null ? 'no partner branch' : `JMD ${Math.round(r.needPerBranchJmd).toLocaleString()}`} · {r.branches} branches</p>
    </div>
  );
}
