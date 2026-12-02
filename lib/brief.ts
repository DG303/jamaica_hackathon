import { jmd, pct } from './format';
import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { z } from 'zod';
import { GAP_LEVERS, GAP_LABELS, type GapKey } from './gaps';
import type { Publication } from './publish';
import { HOUSE_VOICE } from './voice';

export const BRIEF_SYSTEM = `You are writing a short brief that DBJ staff will read aloud to non-specialists. Use only the metrics given; each has a plain-language name in "labels". Paragraph 1 is a one-sentence headline naming the parish that most needs attention and why. Then at most 3 more paragraphs, each under 60 words. Write plainly: a gap share is "X% of owners in <parish> who <label>", e.g. "78% of owners in Hanover are missing paperwork". Never invent terms or categories, and never use metric ids or field names in the text. Every paragraph cites metric ids in metric_ids. Say "proxy" whenever you use need per branch. Never claim a programme is under-used, because uptake is unknown. Pair each gap with its lever from "levers". Don't recommend individual applicants. Weights are DBJ policy.

${HOUSE_VOICE}`;

export const BriefSchema = z.object({
  paragraphs: z.array(z.object({ text: z.string(), metric_ids: z.array(z.string()).min(1) })).min(1).max(4),
});
export type Brief = z.infer<typeof BriefSchema>;
export type BriefResult = { paragraphs: { text: string; metrics: { id: string; label: string; value: string }[] }[] } | { error: string };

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
    put('damageShare', r.damageShare);
    for (const [g, v] of Object.entries(r.gapShares)) put(`gapShares.${g}`, v);
  }
  return m;
}

export function validateBrief(b: Brief, metrics: Record<string, number | string>): string[] {
  const bad: string[] = [];
  for (const p of b.paragraphs) {
    if (!p.metric_ids.length) bad.push('paragraph without metric ids');
    for (const id of p.metric_ids) if (!(id in metrics)) bad.push(`unknown metric id: ${id}`);
    if (p.metric_ids.some(id => /needPerBranchJmd$/.test(id)) && !/proxy/i.test(p.text)) bad.push('need per branch must be called a proxy');
    if (p.text.trim().split(/\s+/).length > 60) bad.push('paragraph over 60 words');
    if (/under[\s_‐-―-]*(us(e|ed|es|ing)|utili[sz])/i.test(p.text)) bad.push('says under-used');
  }
  return bad;
}

const FIELD: Record<string, string> = { n: 'Needs', valueJmd: 'Money asked', score: 'Priority score', branches: 'Partner branches',
  affected: 'Hit by Melissa', recoveryReachGap: 'Of those hit by Melissa, not yet funded', needPerBranchJmd: 'Need per partner branch (proxy)',
  damageShare: 'Shops destroyed (ECLAC)' };
const WEIGHT: Record<string, string> = { needValue: 'Money needed', recoveryReach: 'Recovery not reaching', partnerCoverage: 'Few partner branches',
  damage: 'Shops destroyed (ECLAC)' };

// Plain-language chip label. Parish names contain dots ("St. Ann"), so match the known field suffixes.
export function label(id: string): string {
  if (id === 'island.total') return 'Island: total needs';
  if (id.startsWith('weights.')) return `DBJ weight · ${WEIGHT[id.slice(8)] ?? id.slice(8)}`;
  const m = /^(.+?)\.(?:gapShares\.(\w+)|(\w+))$/.exec(id);
  if (!m) return id;
  const name = m[2] ? GAP_LABELS[m[2] as GapKey] : FIELD[m[3]];
  return name ? `${m[1]} · ${name}` : id;
}

// Display only, same rounding as the table: shares as whole %, J$ as J$X.XM / J$Xk, the rest as integers.
export function fmt(id: string, v: number | string): string {
  if (typeof v !== 'number') return String(v);
  if (/gapShares\.|recoveryReachGap$|damageShare$/.test(id)) return pct(v);
  if (/Jmd$/.test(id)) return jmd(v);
  return String(Math.round(v));
}

export async function generateBrief(pub: Publication): Promise<BriefResult> {
  const metrics = flatMetrics(pub), client = new Anthropic();
  const labels = Object.fromEntries(Object.keys(metrics).map(id => [id, label(id)]));
  const content = JSON.stringify({ metrics, labels, levers: GAP_LEVERS, weights: pub.weights,
    note: 'Need per branch is a proxy: partner presence, not uptake. Uptake is unknown.' });
  const messages: { role: 'user'; content: string }[] = [{ role: 'user', content }];
  for (let attempt = 0; attempt < 2; attempt++) {
    const res = await client.messages.parse({
      model: 'claude-sonnet-5-5', max_tokens: 4000, system: BRIEF_SYSTEM, messages,
      output_config: { effort: 'medium', format: zodOutputFormat(BriefSchema) },
    });
    const b = res.stop_reason === 'refusal' ? null : res.parsed_output;
    const problems = b ? validateBrief(b, metrics) : ['no usable output'];
    if (b && !problems.length)
      return { paragraphs: b.paragraphs.map(p => ({ text: p.text,
        metrics: [...new Set(p.metric_ids)].map(id => ({ id, label: label(id), value: fmt(id, metrics[id]) })) })) };
    messages.push({ role: 'user', content: `Your previous brief failed validation: ${problems.join('; ')}; fix and resend` });
  }
  return { error: 'brief failed validation' };
}
