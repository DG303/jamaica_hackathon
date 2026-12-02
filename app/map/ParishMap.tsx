'use client';
import { useEffect, useMemo, useState } from 'react';
import { MapContainer, GeoJSON, Marker, Pane, useMap } from 'react-leaflet';
import L from 'leaflet';
import type { PathOptions } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { jmd, pct } from '@/lib/format';
import { PARISHES } from '@/lib/schema';
import { GAP_LABELS, type ParishRow, type ShownRow } from '@/lib/gaps';
import SectorPie from './SectorPie';

// 5-step sequential DBJ teal, light to dark; step 3 is the brand teal #5ab8b8. Keep in sync with --ramp-1..5 in globals.css
// (Leaflet paints SVG fill attributes, which can't read CSS variables).
const RAMP = ['#d6eeee', '#9fd6d6', '#5ab8b8', '#2e8585', '#0e4f55'];
const GREY = '#c9c9c9';
const SELECTED = '#0b2a62'; // DBJ navy; drawn over a white halo so it still shows against the darkest teal
const EDGES = ['0–19', '20–39', '40–59', '60–79', '80–100'];
const hatch = 'repeating-linear-gradient(45deg, #c9c9c9 0 4px, #fff 4px 6px)'; // not-published swatch: hatched, never a ramp step
const bin = (score: number) => Math.min(4, Math.max(0, Math.floor(score / 20)));
const STATUS: Record<string, string> = { unaware: "Hasn't heard of recovery help", aware_not_applied: "Knows, hasn't applied",
  applied_waiting: 'Applied, waiting', declined: 'Declined', funded: 'Funded' };
const SRC = 'Synthetic + live demo';


// Area-weighted centroid of a parish's largest ring: sits inside the shape far more often than the bounding-box centre.
function labelPoint(g: GeoJSON.Geometry): L.LatLng {
  const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
  const ring = polys.map(p => p[0]).sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)))[0] ?? [];
  let cx = 0, cy = 0, a = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const c = ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
    a += c; cx += (ring[j][0] + ring[i][0]) * c; cy += (ring[j][1] + ring[i][1]) * c;
  }
  return a ? L.latLng(cy / (3 * a), cx / (3 * a)) : L.latLng(ring[0]?.[1] ?? 0, ring[0]?.[0] ?? 0);
}
function area(ring: GeoJSON.Position[]) {
  let a = 0; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) a += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
  return a / 2;
}

function FitJamaica({ bounds }: { bounds: L.LatLngBounds }) {
  const map = useMap();
  useEffect(() => {
    const fit = () => map.fitBounds(bounds, { padding: [12, 12] });
    // Parish names only once there's room for them (zoomed out on a phone they pile up; tooltips still name each parish).
    const labelsFit = () => map.getContainer().classList.toggle('labels-off', map.getZoom() < 8.5);
    fit(); labelsFit();
    map.on('resize', fit); map.on('zoomend', labelsFit);
    return () => { map.off('resize', fit); map.off('zoomend', labelsFit); };
  }, [map, bounds]);
  return null;
}

export default function ParishMap({ parishes, geojson }: { parishes: ParishRow[]; geojson: GeoJSON.FeatureCollection }) {
  const [sel, setSel] = useState<string | null>(null);
  const byName = new Map(parishes.map(p => [p.parish, p]));
  const row = sel ? byName.get(sel) : undefined;
  const bounds = useMemo(() => L.geoJSON(geojson).getBounds(), [geojson]);
  const labels = useMemo(() => geojson.features.map(f => ({ name: f.properties?.parish as string, at: labelPoint(f.geometry) })), [geojson]);
  const selStep = row?.shown ? bin(row.score) : null;
  // hidden and empty parishes (no row) share one grey and carry no numbers
  const onDark = (name: string) => { const r = byName.get(name); return !!r?.shown && bin(r.score) >= 3; }; // white names on the two darkest steps
  const fill = (name: string) => { const r = byName.get(name); return r?.shown ? RAMP[bin(r.score)] : GREY; };
  const selFeature = useMemo(() => sel ? { ...geojson, features: geojson.features.filter(f => f.properties?.parish === sel) } : null, [geojson, sel]);

  return (
    <div className="map-layout">
      <div className="map-col">
        <div className="map-frame">
          <MapContainer bounds={bounds} boundsOptions={{ padding: [12, 12] }} zoomSnap={0.25} className="map-canvas" scrollWheelZoom={false}>
            <FitJamaica bounds={bounds} />
            {/* Parish names drawn from our own boundaries: no third-party tiles, so no roads, ferry lines or API key.
                Above the parishes, below tooltips; clicks pass through. */}
            <Pane name="labels" style={{ zIndex: 625, pointerEvents: 'none' }}>
              {labels.map(l => <Marker key={l.name} position={l.at} interactive={false} keyboard={false}
                icon={L.divIcon({ className: `parish-label${onDark(l.name) ? ' on-dark' : ''}`, html: `<span>${l.name}</span>`, iconSize: [0, 0] })} />)}
            </Pane>
            <GeoJSON key={`${sel}|${parishes.map(p => p.shown ? p.score : 'x').join()}`} data={geojson}
              style={(f): PathOptions => { const n = f!.properties.parish as string;
                const pub = byName.get(n)?.shown; // unpublished (hidden or empty): same dashed outline as the legend swatch
                const isSel = n === sel;
                return { fillColor: fill(n), fillOpacity: 0.9, color: pub ? '#fff' : '#666',
                  weight: isSel ? 0 : 1, dashArray: pub ? undefined : '4 3' }; }}
              onEachFeature={(f, layer) => {
                const n = f.properties.parish as string, r = byName.get(n);
                layer.bindTooltip(r?.shown ? `${n} · score ${r.score}` : `${n} · not published`, { sticky: true, className: 'map-tip' });
                layer.on('click', () => setSel(n));
              }} />
            {selFeature && <>
              <GeoJSON key={`halo|${sel}`} data={selFeature} interactive={false} style={{ fill: false, color: '#fff', weight: 8, lineJoin: 'round' }} />
              <GeoJSON key={`edge|${sel}`} data={selFeature} interactive={false} style={{ fill: false, color: SELECTED, weight: 4, lineJoin: 'round' }} />
            </>}
          </MapContainer>
        </div>
        <div className="legend">
          <p className="legend-title">Deployment priority score <span>(proxy: need, damage and partner reach)</span></p>
          <div className="legend-row">
            {RAMP.map((c, i) => {
              const isSelStep = sel != null && i === selStep;
              return <span key={c} className="legend-item">
                <span aria-hidden className="swatch" style={{ background: c,
                  outline: isSelStep ? `3px solid ${SELECTED}` : undefined, outlineOffset: 1 }} />{EDGES[i]}</span>;
            })}
            <span className="legend-item"><span aria-hidden className="swatch" style={{ background: hatch, borderStyle: 'dashed', borderColor: '#666' }} /> not published</span>
          </div>
          {sel && <p className="legend-note">{sel} is outlined in navy; its score band is marked in the key.</p>}
        </div>
      </div>
      <aside className="panel" aria-live="polite">
        <div className="panel-controls">
          <select className="select" aria-label="Select a parish" value={sel ?? ''} onChange={e => setSel(e.target.value || null)}>
            <option value="">Select a parish</option>
            {PARISHES.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
          {sel && <button className="btn btn-secondary btn-small" onClick={() => setSel(null)}>Clear</button>}
        </div>
        {!sel ? <p className="panel-empty">Click a parish on the map or pick one from the list.</p> : <>
          <div className="panel-head">
            <h2 className="panel-title">{sel}</h2>
            {row?.shown && <span className="score-pill" title={SRC}>Score {row.score}</span>}
          </div>
          {row?.shown ? <Panel r={row} /> : <p className="panel-empty">Not enough records to publish this parish.</p>}
        </>}
      </aside>
    </div>
  );
}

function Fewer() { return <span className="muted">fewer than 5</span>; }

function Panel({ r }: { r: ShownRow }) {
  return (
    <div className="panel-body">
      <dl className="stat-grid">
        <div><dt>Needs</dt><dd title={SRC}>{r.n}</dd></div>
        <div><dt>Money asked</dt><dd title={SRC}>{jmd(r.valueJmd)}</dd></div>
        <div><dt>Recovery not reaching</dt><dd title={SRC}>{r.recoveryReachGap == null || r.affected == null ? <Fewer /> : <>{pct(r.recoveryReachGap)} <small>of {r.affected} hit</small></>}</dd></div>
        <div><dt>Need per branch <small>(proxy)</small></dt><dd><span title={SRC}>{r.needPerBranchJmd === null ? 'No branch' : jmd(r.needPerBranchJmd)}</span> <small title="Public info">· {r.branches} branches</small></dd></div>
      </dl>

      {r.recoveryBreakdown.length > 0 && <section>
        <h3 className="panel-h3">Recovery status of hit businesses</h3>
        <ul className="status-list">
          {r.recoveryBreakdown.map(b => <li key={b.status} title={SRC}><span>{STATUS[b.status] ?? b.status}</span><b>{b.n}</b></li>)}
          {r.otherStatusesN > 0 && <li title={SRC}><span>Other statuses combined</span><b>{r.otherStatusesN}</b></li>}
        </ul>
      </section>}

      <section>
        <h3 className="panel-h3">Top blockers</h3>
        <div className="blockers">
          {r.topBlockers.map(g => { const s = r.gapShares[g];
            return <div key={g} className="blocker" title={SRC}>
              <div className="blocker-head"><span>{GAP_LABELS[g]}</span><b>{s == null ? <Fewer /> : pct(s)}</b></div>
              {s != null && <div className="bar" role="presentation"><span style={{ width: `${Math.round(s * 100)}%` }} /></div>}
            </div>; })}
        </div>
      </section>

      <section>
        <h3 className="panel-h3">Sectors</h3>
        <SectorPie sectors={r.sectors} other={r.otherSectorsN} legend />
      </section>
    </div>
  );
}
