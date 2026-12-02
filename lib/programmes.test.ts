import programmes from '../data/programmes.json';
import { test, expect } from 'vitest';
import { matchProgrammes, nearestPartner, closingMessage } from './programmes';
import type { NeedRecord } from './schema';

const marcia: NeedRecord = { parish: 'St. Elizabeth', sector: 'Food & bakery', damage_category: 'roof', need_band: '1m_5m',
  hurricane_impact: true, recovery_status: 'aware_not_applied', aware_of_any_programme: false, has_collateral: false,
  missing_docs: ['tax_compliance_certificate'], owner_category: 'women' };

test('Marcia gets recovery + partial guarantee, max 3', () => {
  const ids = matchProgrammes(marcia).map(p => p.id);
  expect(ids).toContain('m5-recovery'); expect(ids).toContain('cef-guarantee'); expect(ids.length).toBeLessThanOrEqual(3);
});
test('nearestPartner prefers MFI, null for unknown parish', () => {
  expect(nearestPartner('St. Andrew')?.type).toBe('mfi');
  expect(nearestPartner('Nowhere')).toBeNull();
});
test('closing message is advisory and falls back without a partner', () => {
  const m = closingMessage('Thanks', marcia);
  expect(m).toContain('You may be eligible — confirm with the institution.');
  expect(m).toContain('Programmes that may fit (illustrative, from DBJ public info):');
  expect(m).toContain('Nearest partner:');
  expect(m).toContain('https://dbankjm.com/m5-recovery/');
  const none = closingMessage('Thanks', { ...marcia, parish: 'Nowhere' as never });
  expect(none).toContain('Ask at any DBJ partner bank or MFI');
  for (const s of [m, none]) expect(s).not.toMatch(/approved|you will receive/i);
});
test('no match: no list, no eligibility line, partner kept', () => {
  // afi-loan covers every real sector, so force an empty match with an unknown sector.
  const r = { ...marcia, hurricane_impact: false, recovery_status: null, has_collateral: true, sector: 'Other' as never };
  expect(matchProgrammes(r)).toEqual([]);
  const m = closingMessage('Thanks', r);
  expect(m).not.toContain('•'); expect(m).not.toContain('You may be eligible');
  expect(m).toContain('Ask a DBJ partner bank or MFI which programme suits you.'); expect(m).toContain('Nearest partner:');
});
test('non-hurricane, collateral, non-ORBIT sector gets no recovery/guarantee/orbit', () => {
  const r = { ...marcia, hurricane_impact: false, recovery_status: null, has_collateral: true, sector: 'Shop & retail' } as NeedRecord;
  const ids = matchProgrammes(r).map(p => p.id);
  expect(ids).not.toContain('m5-recovery'); expect(ids).not.toContain('cef-guarantee'); expect(ids).not.toContain('orbit');
});
test('programme text has no promise words', () => {
  for (const p of programmes) expect(`${p.name} ${p.purpose}`).not.toMatch(/approved|you will receive|guaranteed/i);
});

test('every programme links to its DBJ page', () => {
  for (const p of programmes) expect(p.url).toMatch(/^https:\/\/dbankjm\.com\/[a-z0-9-]+\/$/);
});
