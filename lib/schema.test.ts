import { expect, test } from 'vitest';
import { z } from 'zod';
import { NeedRecordSchema } from './schema';

const marcia = { parish:'St. Elizabeth', sector:'Food & bakery', damage_category:'roof', need_band:'1m_5m',
  hurricane_impact:true, recovery_status:'unaware', aware_of_any_programme:false, has_collateral:false,
  missing_docs:['tax_compliance_certificate','bookkeeping_records'], owner_category:'women' };
test('accepts a valid record', () => expect(NeedRecordSchema.parse(marcia)).toEqual(marcia));
test('rejects any extra key, so PII cannot ride along', () =>
  expect(NeedRecordSchema.safeParse({ ...marcia, name:'Marcia' }).success).toBe(false));
test('schema has no free-text field', () => {
  const leaf = (t: z.ZodType): boolean => {
    if (t instanceof z.ZodEnum || t instanceof z.ZodBoolean) return true;
    if (t instanceof z.ZodNullable) return leaf(t.unwrap() as z.ZodType);
    if (t instanceof z.ZodArray) return leaf(t.element as z.ZodType);
    return false;
  };
  const shape = NeedRecordSchema.shape as Record<string, z.ZodType>;
  expect(Object.keys(shape)).toHaveLength(10);
  for (const [k, t] of Object.entries(shape)) expect(leaf(t), k).toBe(true);
});
test('recovery_status null iff not hurricane-hit', () => {
  expect(NeedRecordSchema.safeParse({ ...marcia, recovery_status:null }).success).toBe(false);
  expect(NeedRecordSchema.safeParse({ ...marcia, hurricane_impact:false }).success).toBe(false);
  expect(NeedRecordSchema.safeParse({ ...marcia, hurricane_impact:false, recovery_status:null }).success).toBe(true);
});
