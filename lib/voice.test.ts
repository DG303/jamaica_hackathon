import { expect, test } from 'vitest';
import { JAMAICAN_VOICE, jamaicanSpelling } from './voice';
import { INTAKE_SYSTEM } from './prompts';
import { BRIEF_SYSTEM } from './brief';

test('both Claude prompts carry the house voice', () => {
  expect(INTAKE_SYSTEM).toContain(JAMAICAN_VOICE);
  expect(BRIEF_SYSTEM).toContain(JAMAICAN_VOICE);
});
test('US spellings become Jamaican English, case kept, numbers untouched', () => {
  expect(jamaicanSpelling('The program helps organizations prioritize labor. Programs: J$1.8M'))
    .toBe('The programme helps organisations prioritise labour. Programmes: J$1.8M');
  expect(jamaicanSpelling('Check the center')).toBe('Check the centre');
  expect(jamaicanSpelling('programme already fine')).toBe('programme already fine');
});
