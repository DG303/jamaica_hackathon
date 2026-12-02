'use client';
import { useState } from 'react';
import { jmd, pct } from '@/lib/format';
import { GAP_LABELS, type ParishRow, type ShownRow } from '@/lib/gaps';
import SectorPie from './SectorPie';

const SRC = 'Synthetic + live demo', PARTNER_SRC = 'Public info';
const ECLAC_SRC = 'ECLAC/IDB/World Bank/PAHO damage assessment 2026, Table X-4 (public data)';
type Eclac = Record<string, [number, number]>;
type Dir = 'asc' | 'desc';

// Each sortable column: its header, its sort value (null sorts last either way) and the first direction a click picks.
type Col = { key: string; label: string; first: Dir; value: (r: ShownRow, e: Eclac) => number | string | null; num?: boolean };
const biggestSector = (r: ShownRow) => [...r.sectors].sort((a, b) => b.n - a.n)[0]?.sector ?? null;
const PARISH: Col = { key: 'parish', label: 'Parish', first: 'asc', value: r => r.parish };
const SCORE: Col = { key: 'score', label: 'Score', first: 'desc', value: r => r.score, num: true };
// Columns after the first; the first column holds the parish name with its priority score underneath, and sorts by either.
const COLS: Col[] = [
  { key: 'damage', label: 'Commerce damage (ECLAC, public)', first: 'desc', value: (r, e) => e[r.parish]?.[0] ?? null, num: true },
  { key: 'n', label: 'Needs', first: 'desc', value: r => r.n, num: true },
  { key: 'value', label: 'Money asked', first: 'desc', value: r => r.valueJmd, num: true },
  { key: 'reach', label: 'Recovery not reaching', first: 'desc', value: r => r.recoveryReachGap, num: true },
  { key: 'perBranch', label: 'Need per partner branch (proxy)', first: 'desc', value: r => r.needPerBranchJmd, num: true },
  { key: 'branches', label: 'Partner branches', first: 'asc', value: r => r.branches, num: true },
  { key: 'sectors', label: 'Sectors', first: 'asc', value: biggestSector },
];

export default function ParishTable({ parishes, eclac, k }: { parishes: ParishRow[]; eclac: Eclac; k: number }) {
  const [sort, setSort] = useState<{ key: string; dir: Dir }>({ key: 'score', dir: 'desc' });
  const col = [PARISH, SCORE, ...COLS].find(c => c.key === sort.key)!;
  const shown = parishes.filter((r): r is ShownRow => r.shown);
  const hidden = parishes.filter(r => !r.shown); // unpublished parishes carry no numbers, so they always sit at the bottom
  const sorted = [...shown].sort((a, b) => {
    const x = col.value(a, eclac), y = col.value(b, eclac);
    if (x == null || y == null) return x == null && y == null ? 0 : x == null ? 1 : -1;
    const c = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y));
    return (sort.dir === 'asc' ? c : -c) || a.parish.localeCompare(b.parish);
  });
  const click = (c: Col) => setSort(s => s.key === c.key ? { key: c.key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key: c.key, dir: c.first });
  const few = <span className="muted">fewer than {k}</span>;
  const ariaSort = (c: Col) => c.key !== sort.key ? 'none' as const : sort.dir === 'asc' ? 'ascending' as const : 'descending' as const;
  const sortButton = (c: Col) => {
    const on = c.key === sort.key;
    return <button className={`sort${on ? ' on' : ''}`} onClick={() => click(c)} aria-label={`Sort by ${c.label === 'Score' ? 'priority score' : c.label}`}>
      {c.label}<span aria-hidden className="sort-arrow">{on ? (sort.dir === 'asc' ? '▲' : '▼') : '↕'}</span>
    </button>;
  };
  const dmg = (p: string) => eclac[p]
    ? <td className="num" title={ECLAC_SRC}>J${(eclac[p][0] / 1e6).toFixed(1)}bn <small className="muted">{eclac[p][1]}% of shops</small></td>
    : <td />;

  return (
    <div className="table-wrap">
      <table className="data-table">
        <caption className="sr-only">Parishes, sortable by any column. Each parish&apos;s top blockers are listed in the row beneath it.</caption>
        <thead><tr>
          <th scope="col" aria-sort={ariaSort(PARISH) !== 'none' ? ariaSort(PARISH) : ariaSort(SCORE)}>
            <div className="sort-pair">{sortButton(PARISH)}<span aria-hidden className="muted">·</span>{sortButton(SCORE)}</div>
          </th>
          {COLS.map(c => <th key={c.key} scope="col" className={c.num ? 'num' : undefined} aria-sort={ariaSort(c)}>{sortButton(c)}</th>)}
        </tr></thead>
        {sorted.map(r => (
          <tbody key={r.parish} className="parish-group">
            <tr>
              <th scope="row">{r.parish}<span className="score-cell" title={`Priority score (${SRC})`}>{r.score}</span></th>
              {dmg(r.parish)}
              <td className="num" title={SRC}>{r.n}</td>
              <td className="num" title={SRC}>{jmd(r.valueJmd)}</td>
              <td className="num" title={SRC}>{r.recoveryReachGap == null ? few : <>{pct(r.recoveryReachGap)} <small className="muted">of {r.affected}</small></>}</td>
              <td className="num" title={`${SRC}; branches from ${PARTNER_SRC}`}>{r.needPerBranchJmd == null ? <span className="muted">no partner branch</span> : jmd(r.needPerBranchJmd)}</td>
              <td className="num" title={PARTNER_SRC}>{r.branches}</td>
              <td className="pie-cell"><SectorPie sectors={r.sectors} other={r.otherSectorsN} size={52} /></td>
            </tr>
            <tr className="blocker-row">
              <td colSpan={COLS.length + 1}>
                <div className="blocker-strip">
                  <span className="blocker-strip-label">Top blockers</span>
                  {r.topBlockers.map(g => { const s = r.gapShares[g];
                    return <div key={g} className="mini-counter" title={SRC}>
                      <div className="mini-counter-number">{s == null ? few : pct(s)}</div>
                      <div className="mini-counter-title">{GAP_LABELS[g]}</div>
                    </div>; })}
                </div>
              </td>
            </tr>
          </tbody>
        ))}
        {hidden.length > 0 && <tbody className="parish-group">
          {hidden.map(r => <tr key={r.parish} className="muted">
            <th scope="row">{r.parish}</th>{dmg(r.parish)}
            <td colSpan={COLS.length - 1}>{`Not shown: fewer than ${k}, or held back so a smaller count can't be worked out`}</td>
          </tr>)}
        </tbody>}
      </table>
    </div>
  );
}
