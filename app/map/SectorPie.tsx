'use client';
import { useState } from 'react';
import { pct } from '@/lib/format';
import { SECTORS } from '@/lib/schema';
import { SECTOR_COLOURS, OTHER_COLOUR } from './sectorColours';

const SRC = 'Synthetic + live demo';

// Needs by sector. Slices keep a fixed sector order (colour follows the sector), "Other sectors combined" last.
// Hovering a slice shows its label and count; the whole breakdown is also in the chart's accessible name.
export default function SectorPie({ sectors, other, size = 128, legend = false }:
  { sectors: { sector: string; n: number }[]; other: number; size?: number; legend?: boolean }) {
  const [hover, setHover] = useState<string | null>(null);
  const slices = [
    ...SECTORS.flatMap(s => { const x = sectors.find(y => y.sector === s); return x ? [{ label: s, n: x.n, colour: SECTOR_COLOURS[s] }] : []; }),
    ...(other > 0 ? [{ label: 'Other sectors combined', n: other, colour: OTHER_COLOUR }] : []),
  ];
  const total = slices.reduce((t, s) => t + s.n, 0);
  if (!total) return <span className="muted">No sector counts published.</span>;
  const R = 60, C = 64;
  // Rounded so server and browser produce identical path strings (their trig can differ in the last digit).
  const x = (a: number) => (C + R * Math.cos(a)).toFixed(2), y = (a: number) => (C + R * Math.sin(a)).toFixed(2);
  let a0 = -Math.PI / 2;
  const paths = slices.map(s => {
    const a1 = a0 + (s.n / total) * 2 * Math.PI;
    const d = slices.length === 1 ? null
      : `M${C},${C} L${x(a0)},${y(a0)} A${R},${R} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x(a1)},${y(a1)} Z`;
    a0 = a1;
    return { ...s, d };
  });
  const hovered = slices.find(s => s.label === hover);
  const summary = slices.map(s => `${s.label} ${s.n}`).join(', ');
  const ring = size < 80 ? 4 : 2; // thicker white gaps read better on the small table pies

  return (
    <div className={legend ? 'pie-wrap' : 'pie-mini'}>
      <div className="pie-box" style={{ width: size, height: size }} onMouseLeave={() => setHover(null)}>
        <svg viewBox="0 0 128 128" width={size} height={size} role="img" aria-label={`Needs by sector: ${summary}`}>
          {paths.map(p => {
            const dim = hover != null && hover !== p.label;
            const common = { fill: p.colour, opacity: dim ? 0.35 : 1, onMouseEnter: () => setHover(p.label), style: { transition: 'opacity .12s' } };
            return p.d
              ? <path key={p.label} d={p.d} stroke="#fff" strokeWidth={ring} strokeLinejoin="round" {...common} />
              : <circle key={p.label} cx={C} cy={C} r={R} {...common} />;
          })}
        </svg>
        {hovered && <div className="pie-tip" role="presentation">{hovered.label} <b>{hovered.n}</b> <span>{pct(hovered.n / total)}</span></div>}
      </div>
      {legend && <ul className="pie-legend">
        {slices.map(s => <li key={s.label} title={SRC}>
          <span aria-hidden className="pie-dot" style={{ background: s.colour }} />
          <span className="pie-label">{s.label}</span>
          <b>{s.n}</b><span className="muted">{pct(s.n / total)}</span>
        </li>)}
      </ul>}
    </div>
  );
}
