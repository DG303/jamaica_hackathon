import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { z } from 'zod';
import { NeedRecordSchema } from './schema';
import { INTAKE_SYSTEM } from './prompts';

export const TurnSchema = z.object({ reply: z.string(), need_record: NeedRecordSchema.nullable() });

let client: Anthropic | undefined;

/** null on refusal or parse failure. */
export async function claudeTurn(history: Anthropic.MessageParam[]): Promise<z.infer<typeof TurnSchema> | null> {
  client ??= new Anthropic();
  const res = await client.messages.parse({
    model: 'claude-sonnet-5-5', max_tokens: 2000, system: INTAKE_SYSTEM, messages: history,
    output_config: { effort: 'low', format: zodOutputFormat(TurnSchema) },
  });
  if (res.stop_reason === 'refusal' || !res.parsed_output) return null;
  const t = TurnSchema.safeParse(res.parsed_output);
  return t.success ? t.data : null;
}
