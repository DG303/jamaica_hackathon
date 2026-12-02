import { expect, test, vi } from 'vitest';
const parse = vi.fn();
vi.mock('@anthropic-ai/sdk', () => ({ default: class { messages = { parse }; } }));
import { flatMetrics, validateBrief, generateBrief, label } from './brief';
import type { Publication } from './publish';

const pub = { publishedAt: 1, k: 5, weights: { needValue: 1, recoveryReach: 1, partnerCoverage: 1 }, islandTotal: 12,
  parishes: [
    { parish: 'Portland', branches: 1, shown: false, n: 3, valueJmd: 9e5, score: 10, affected: 2, recoveryReachGap: 1, needPerBranchJmd: 9e5, gapShares: { collateral: 1 } },
    { parish: 'St. Elizabeth', branches: 2, shown: true, n: 12, valueJmd: 5e6, needPerBranchJmd: 2.5e6, affected: null,
      recoveryReachGap: null, gapShares: { collateral: 0.5, awareness: null, readiness: null, recoveryReach: null },
      score: 70 },
  ] } as unknown as Publication;
const m = flatMetrics(pub);

test('flatMetrics omits hidden parishes and null values', () => {
  expect(m['St. Elizabeth.gapShares.collateral']).toBe(0.5);
  expect(m['island.total']).toBe(12);
  expect(Object.keys(m).some(k => k.startsWith('Portland') || k.includes('recoveryReachGap') || k.includes('awareness'))).toBe(false);
});
const b = (text: string, ids = ['island.total']) => ({ paragraphs: [{ text, metric_ids: ids }] });
test('validateBrief', () => {
  expect(validateBrief(b('fine'), m)).toEqual([]);
  expect(validateBrief(b('it is under-used'), m)).toHaveLength(1);
  for (const t of ['under-utilisation', 'underutilization', 'under‑used', 'under–used', 'UNDER USED', 'under_used', 'Underutilized', 'underused', 'under used'])
    expect(validateBrief(b(t), m), t).toHaveLength(1);
  expect(validateBrief(b('x', ['nope']), m)).toHaveLength(1);
  expect(validateBrief(b('x', []), m)).toHaveLength(1);
});
test('validateBrief: need-per-branch must be called a proxy', () => {
  const id = 'St. Elizabeth.needPerBranchJmd';
  expect(validateBrief(b('Need per branch is high', [id]), m)).toHaveLength(1);
  expect(validateBrief(b('Need per branch (a Proxy) is high', [id]), m)).toEqual([]);
});
test('generateBrief returns error after two invalid briefs, ok on a clean one', async () => {
  parse.mockResolvedValue({ stop_reason: 'end_turn', parsed_output: b('under-used') });
  expect(await generateBrief(pub)).toEqual({ error: expect.any(String) });
  expect(parse).toHaveBeenCalledTimes(2);
  parse.mockReset().mockResolvedValue({ stop_reason: 'end_turn', parsed_output: b('ok') });
  expect(await generateBrief(pub)).toEqual({ paragraphs: [{ text: 'ok', metrics: [{ id: 'island.total', label: 'Island: total needs', value: '12' }] }] });
});
test('retry is told the problems; chips are formatted and deduped', async () => {
  const ids = ['St. Elizabeth.gapShares.collateral', 'St. Elizabeth.gapShares.collateral', 'St. Elizabeth.needPerBranchJmd'];
  parse.mockReset().mockResolvedValueOnce({ stop_reason: 'end_turn', parsed_output: b('under used') })
    .mockResolvedValueOnce({ stop_reason: 'end_turn', parsed_output: b('ok, a proxy', ids) });
  const r = await generateBrief(pub);
  expect(parse.mock.calls[1][0].messages[1].content).toContain('says under-used');
  expect(r).toEqual({ paragraphs: [{ text: 'ok, a proxy', metrics: [
    { id: 'St. Elizabeth.gapShares.collateral', label: 'St. Elizabeth · No collateral', value: '50%' },
    { id: 'St. Elizabeth.needPerBranchJmd', label: 'St. Elizabeth · Need per partner branch (proxy)', value: 'J$2.5M' }] }] });
});

test('chip labels are plain language, never raw metric ids', () => {
  expect(label('Hanover.gapShares.readiness')).toBe('Hanover · Missing paperwork');
  expect(label('St. Ann.recoveryReachGap')).toBe('St. Ann · Of those hit by Melissa, not yet funded');
  expect(label('St. Ann.gapShares.recoveryReach')).toBe('St. Ann · Hit by Melissa, not yet funded');
  expect(label('St. Ann.score')).toBe('St. Ann · Priority score');
  expect(label('weights.needValue')).toBe('DBJ weight · Money needed');
  for (const id of Object.keys(m)) expect(label(id)).not.toMatch(/gapShares|Jmd|\.score|weights\./);
});
test('paragraphs over 60 words are rejected', () => {
  const long = Array(61).fill('word').join(' ');
  expect(validateBrief({ paragraphs: [{ text: long, metric_ids: ['island.total'] }] }, m)).toContain('paragraph over 60 words');
  expect(validateBrief({ paragraphs: [{ text: 'short', metric_ids: ['island.total'] }] }, m)).toEqual([]);
});
test('every metric in a parish has a distinct label', () => {
  const ids = ['n', 'valueJmd', 'score', 'branches', 'affected', 'recoveryReachGap', 'needPerBranchJmd',
    'gapShares.recoveryReach', 'gapShares.awareness', 'gapShares.readiness', 'gapShares.collateral'].map(f => `Hanover.${f}`);
  expect(new Set(ids.map(label)).size).toBe(ids.length);
  expect(label('Hanover.recoveryReachGap')).toBe('Hanover · Of those hit by Melissa, not yet funded');
});

test('damage share has a plain label and shows as a percentage', async () => {
  const { label, fmt } = await import('./brief');
  expect(label('Westmoreland.damageShare')).toBe('Westmoreland · Shops destroyed (ECLAC)');
  expect(label('weights.damage')).toBe('DBJ weight · Shops destroyed (ECLAC)');
  expect(fmt('Westmoreland.damageShare', 0.352)).toBe('35%');
});
