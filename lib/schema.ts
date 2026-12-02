import { z } from 'zod';

export const PARISHES = ['Kingston','St. Andrew','St. Thomas','Portland','St. Mary','St. Ann','Trelawny',
  'St. James','Hanover','Westmoreland','St. Elizabeth','Manchester','Clarendon','St. Catherine'] as const;
export const SECTORS = ['Food & bakery','Farming & fishing','Shop & retail','Tourism','Transport','Trades & services'] as const;
export const DAMAGE = ['roof','equipment','stock','premises','income_loss','other'] as const;
export const RECOVERY_STATUS = ['unaware','aware_not_applied','applied_waiting','declined','funded'] as const;
export const DOCS = ['trn','tax_compliance_certificate','business_registration','bookkeeping_records'] as const;
export const NEED_BANDS = ['under_250k','250k_1m','1m_5m','5m_30m','over_30m'] as const;
export const BAND_MIDPOINT_JMD = { under_250k:150_000, '250k_1m':600_000, '1m_5m':2_500_000, '5m_30m':15_000_000, over_30m:30_000_000 } as const;
export const OWNER_CATEGORY = ['women','youth','first_time','none'] as const;

// Zero PII: every field is an enum, boolean or enum array. No free text. (ADR 0006)
export const NeedRecordSchema = z.object({
  parish: z.enum(PARISHES),
  sector: z.enum(SECTORS),
  damage_category: z.enum(DAMAGE),
  need_band: z.enum(NEED_BANDS),
  hurricane_impact: z.boolean(),
  recovery_status: z.enum(RECOVERY_STATUS).nullable(),
  aware_of_any_programme: z.boolean(),
  has_collateral: z.boolean(),
  missing_docs: z.array(z.enum(DOCS)),
  owner_category: z.enum(OWNER_CATEGORY).nullable(),
}).strict().refine(r => (r.recovery_status === null) === !r.hurricane_impact,
  { message: 'recovery_status must be null iff hurricane_impact is false', path: ['recovery_status'] });
export type NeedRecord = z.infer<typeof NeedRecordSchema>;
