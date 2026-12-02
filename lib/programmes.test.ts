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
  expect(m).toContain('Nearest partner:');
  const none = closingMessage('Thanks', { ...marcia, parish: 'Nowhere' as never });
  expect(none).toContain('Ask at any DBJ partner bank or MFI');
  for (const s of [m, none]) expect(s).not.toMatch(/approved|you will receive/i);
});
