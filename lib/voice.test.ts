import { expect, test } from 'vitest';
import { HOUSE_VOICE } from './voice';
import { INTAKE_SYSTEM } from './prompts';
import { BRIEF_SYSTEM } from './brief';

test('both Claude prompts carry the standard-English house voice', () => {
  expect(HOUSE_VOICE).toContain('standard English');
  expect(INTAKE_SYSTEM).toContain(HOUSE_VOICE);
  expect(BRIEF_SYSTEM).toContain(HOUSE_VOICE);
});
