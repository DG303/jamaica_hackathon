import { expect, test } from 'vitest';
import { getDb, insertNeed, allNeeds } from './db';

const marcia = { parish:'St. Elizabeth', sector:'Food & bakery', damage_category:'roof', need_band:'1m_5m',
  hurricane_impact:true, recovery_status:'unaware', aware_of_any_programme:false, has_collateral:false,
  missing_docs:['tax_compliance_certificate','bookkeeping_records'], owner_category:'women' } as const;
test('round-trips a record', () => {
  const db = getDb(':memory:');
  insertNeed(db, { ...marcia, missing_docs: [...marcia.missing_docs] });
  expect(allNeeds(db)).toEqual([{ ...marcia, missing_docs: [...marcia.missing_docs] }]);
});
test('getDb caches one connection per path', () => expect(getDb(':memory:')).toBe(getDb(':memory:')));
