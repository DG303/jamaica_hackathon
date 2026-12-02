'use client';
import { useState } from 'react';
import { MapContainer, GeoJSON, TileLayer } from 'react-leaflet';
import type L from 'leaflet';
import type { PathOptions } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { jmd, pct } from '@/lib/format';
import { PARISHES } from '@/lib/schema';
import { GAP_LABELS, GAP_LEVERS, type ParishRow, type ShownRow } from '@/lib/gaps';

const RAMP = ['#d4eecb', '#a1d99b', '#74c476', '#31a354', '#006d2c']; // 5-step sequential green, light to dark
const GREY = '#c9c9c9';
const EDGES = ['0–19', '20–39', '40–59', '60–79', '80–100'];
const hatch = 'repeating-linear-gradient(45deg, #c9c9c9 0 4px, #fff 4px 6px)'; // not-published swatch: hatched, never a ramp step
const bin = (score: number) => Math.min(4, Math.max(0, Math.floor(score / 20)));
const STATUS: Record<string, string> = { unaware: "Hasn't heard of recovery help", aware_not_applied: "Knows, hasn't applied",
  applied_waiting: 'Applied, waiting', declined: 'Declined', funded: 'Funded' };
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
              const pub = byName.get(n)?.shown; // unpublished (hidden or empty): same dashed outline as the legend swatch
              return { fillColor: fill(n), fillOpacity: 0.85, color: n === sel ? '#000' : pub ? '#fff' : '#666', weight: n === sel ? 3 : 1, dashArray: pub ? undefined : '4 3' }; }}
            onEachFeature={(f, layer) => { layer.on('click', () => setSel(f.properties.parish));
              if (f.properties.parish === sel) (layer as L.Path).bringToFront(); }} />
        </MapContainer>
        <div style={{ marginTop: 8, fontSize: 13 }}>
          <b>Deployment priority score (proxy: need vs. partner reach)</b>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 4 }}>
            {RAMP.map((c, i) => <span key={c} style={{ display: 'inline-flex', alignItems: 'center', gap: 2, marginRight: 6 }}>
              <span aria-hidden style={{ background: c, width: 22, height: 14, display: 'inline-block', border: '1px solid #888' }} />{EDGES[i]}</span>)}
            <span aria-hidden style={{ background: hatch, width: 22, height: 14, display: 'inline-block', border: '1px dashed #666', marginLeft: 8 }} /> not published
          </div>
        </div>
      </div>
      <aside style={{ flex: '1 1 260px', fontSize: 14 }}>
        <select aria-label="Select parish" value={sel ?? ''} onChange={e => setSel(e.target.value || null)}>
          <option value="">Select a parish</option>
          {PARISHES.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        <div aria-live="polite">
        {!sel ? <p>Click a parish.</p> : <h3>{sel}</h3>}
        {sel && (row?.shown ? <Panel r={row} /> : <p>Not enough records to publish this parish.</p>)}
        </div>
      </aside>
    </div>
  );
}

function Panel({ r }: { r: ShownRow }) {
  return (
    <div>
      <p title={SRC}>n = {r.n} · ≈ {jmd(r.valueJmd)}</p>
      <p title={SRC}>Recovery reach gap: {r.recoveryReachGap == null || r.affected == null ? FEWER : `${pct(r.recoveryReachGap)} of ${r.affected} affected`}</p>
      {r.recoveryBreakdown.length > 0 && <ul>
        {r.recoveryBreakdown.map(b => <li key={b.status} title={SRC}>{STATUS[b.status] ?? b.status}: {b.n}</li>)}
        {r.otherStatusesN > 0 && <li title={SRC}>Other statuses combined: {r.otherStatusesN}</li>}
      </ul>}
      <h4>Top blockers</h4>
      <ul>{r.topBlockers.map(g => <li key={g} title={SRC}><b>{GAP_LABELS[g]}</b> ({r.gapShares[g] == null ? FEWER : pct(r.gapShares[g]!)}) — {GAP_LEVERS[g]}</li>)}</ul>
      <h4>Sectors</h4>
      <ul>
        {r.sectors.map(s => <li key={s.sector} title={SRC}>{s.sector}: {s.n}</li>)}
        {r.otherSectorsN > 0 && <li title={SRC}>Other sectors combined: {r.otherSectorsN}</li>}
      </ul>
      <p>Need per branch (proxy): <span title={SRC}>{r.needPerBranchJmd === null ? 'no partner branch' : jmd(r.needPerBranchJmd)}</span> · <span title="Public info">{r.branches} branches</span></p>
    </div>
  );
}
