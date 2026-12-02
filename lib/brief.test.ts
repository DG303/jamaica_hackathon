import { expect, test, vi } from 'vitest';
const parse = vi.fn();
vi.mock('@anthropic-ai/sdk', () => ({ default: class { messages = { parse }; } }));
import { flatMetrics, validateBrief, generateBrief } from './brief';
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
  expect(await generateBrief(pub)).toEqual({ paragraphs: [{ text: 'ok', metrics: [{ id: 'island.total', value: '12' }] }] });
});
test('retry is told the problems; chips are formatted and deduped', async () => {
  const ids = ['St. Elizabeth.gapShares.collateral', 'St. Elizabeth.gapShares.collateral', 'St. Elizabeth.needPerBranchJmd'];
  parse.mockReset().mockResolvedValueOnce({ stop_reason: 'end_turn', parsed_output: b('under used') })
    .mockResolvedValueOnce({ stop_reason: 'end_turn', parsed_output: b('ok, a proxy', ids) });
  const r = await generateBrief(pub);
  expect(parse.mock.calls[1][0].messages[1].content).toContain('says under-used');
  expect(r).toEqual({ paragraphs: [{ text: 'ok, a proxy', metrics: [
    { id: 'St. Elizabeth.gapShares.collateral', value: '50%' }, { id: 'St. Elizabeth.needPerBranchJmd', value: 'J$2.5M' }] }] });
});
