import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { z } from 'zod';
import { GAP_LEVERS } from './gaps';
import type { Publication } from './publish';

export const BRIEF_SYSTEM = `You are writing for DBJ analysts. Use only the metrics given. Every paragraph cites metric ids. Say "proxy" whenever you use need per branch. Never claim a programme is under-used, because uptake is unknown. Pair each gap with its lever. Don't recommend individual applicants. Weights are DBJ policy. At most 5 short paragraphs.`;

export const BriefSchema = z.object({
  paragraphs: z.array(z.object({ text: z.string(), metric_ids: z.array(z.string()).min(1) })).min(1).max(5),
});
export type Brief = z.infer<typeof BriefSchema>;
export type BriefResult = { paragraphs: { text: string; metrics: { id: string; value: number | string }[] }[] } | { error: string };

// Shown rows and non-null values only: suppressed numbers never reach the model.
export function flatMetrics(pub: Publication): Record<string, number | string> {
  const m: Record<string, number | string> = {};
  for (const [k, v] of Object.entries(pub.weights)) m[`weights.${k}`] = v; // citable, so the brief can quote the policy weights
  if (pub.islandTotal != null) m['island.total'] = pub.islandTotal;
  for (const r of pub.parishes) {
    if (!r.shown) continue;
    const put = (k: string, v: number | null) => { if (v != null) m[`${r.parish}.${k}`] = v; };
    put('n', r.n); put('valueJmd', r.valueJmd); put('score', r.score); put('branches', r.branches);
    put('affected', r.affected); put('recoveryReachGap', r.recoveryReachGap); put('needPerBranchJmd', r.needPerBranchJmd);
    for (const [g, v] of Object.entries(r.gapShares)) put(`gapShares.${g}`, v);
  }
  return m;
}

export function validateBrief(b: Brief, metrics: Record<string, number | string>): string[] {
  const bad: string[] = [];
  for (const p of b.paragraphs) {
    if (!p.metric_ids.length) bad.push('paragraph without metric ids');
    for (const id of p.metric_ids) if (!(id in metrics)) bad.push(`unknown metric id: ${id}`);
    if (/under[- ]?(used|utili[sz]ed)/i.test(p.text)) bad.push('says under-used');
  }
  return bad;
}

export async function generateBrief(pub: Publication): Promise<BriefResult> {
  const metrics = flatMetrics(pub), client = new Anthropic();
  const content = JSON.stringify({ metrics, levers: GAP_LEVERS, weights: pub.weights,
    note: 'Need per branch is a proxy: partner presence, not uptake. Uptake is unknown.' });
  for (let attempt = 0; attempt < 2; attempt++) {
    const res = await client.messages.parse({
      model: 'claude-sonnet-5-5', max_tokens: 4000, system: BRIEF_SYSTEM,
      messages: [{ role: 'user', content }],
      output_config: { effort: 'medium', format: zodOutputFormat(BriefSchema) },
    });
    const b = res.stop_reason === 'refusal' ? null : res.parsed_output;
    if (b && !validateBrief(b, metrics).length)
      return { paragraphs: b.paragraphs.map(p => ({ text: p.text, metrics: p.metric_ids.map(id => ({ id, value: metrics[id] })) })) };
  }
  return { error: 'brief failed validation' };
}
