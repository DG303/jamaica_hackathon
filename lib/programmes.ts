import programmes from '../data/programmes.json';
import partners from '../data/partners.json';
import type { NeedRecord } from './schema';

type Programme = (typeof programmes)[number];
type Partner = (typeof partners)[number];

export function matchProgrammes(r: NeedRecord): Programme[] {
  return programmes.filter(p => {
    const m = p.match as { hurricane_impact?: boolean; has_collateral?: boolean; sectors?: string[] };
    return (m.hurricane_impact === undefined || m.hurricane_impact === r.hurricane_impact)
      && (m.has_collateral === undefined || m.has_collateral === r.has_collateral)
      && (!m.sectors || m.sectors.includes(r.sector));
  }).slice(0, 3);
}

// MFIs first: they serve microbusinesses.
export function nearestPartner(parish: string): Partner | null {
  const here = partners.filter(p => p.parish === parish);
  return here.find(p => p.type === 'mfi') ?? here.find(p => p.type === 'bank') ?? null;
}

export function closingMessage(claudeReply: string, r: NeedRecord): string {
  const ps = matchProgrammes(r);
  const np = nearestPartner(r.parish);
  const where = np ? `Nearest partner: ${np.name} (${np.parish})` : 'Ask at any DBJ partner bank or MFI';
  if (!ps.length) return [claudeReply, 'Ask a DBJ partner bank or MFI which programme suits you.', where].join('\n\n');
  const list = ['Programmes that may fit (illustrative, from DBJ public info):', ...ps.map(p => `• ${p.name}: ${p.purpose}\n  ${p.url}`)].join('\n');
  return [claudeReply, list, where, 'You may be eligible — confirm with the institution.'].join('\n\n');
}
