import type Anthropic from '@anthropic-ai/sdk';
import { claudeTurn } from './claude';
import { CONSENT_MESSAGE, APOLOGY } from './prompts';
import { getDb, insertNeed } from './db';
import type { NeedRecord } from './schema';
import { closingMessage } from './programmes';
import { jamaicanSpelling } from './voice';

const IDLE_MS = 30 * 60_000;
// ponytail: in-memory Map, single process; lost on restart by design (nothing persisted).
export const _sessions = new Map<string, { history: Anthropic.MessageParam[]; lastSeen: number; consentShown?: boolean }>();

// A channel that failed to deliver a reply calls this, so the next reply carries the consent notice again.
export function markReplyUndelivered(sessionKey: string) {
  const s = _sessions.get(sessionKey);
  if (s) s.consentShown = false;
}

const MAX_USER_TURNS = 20;
const locks = new Map<string, Promise<unknown>>();

// Serialize per session key so concurrent messages cannot interleave history or double-save.
export function handleMessage(sessionKey: string, text: string): Promise<{ reply: string; record: NeedRecord | null }> {
  const run = (locks.get(sessionKey) ?? Promise.resolve()).then(() => inner(sessionKey, text));
  const tail = run.catch(() => {}).then(() => { if (locks.get(sessionKey) === tail) locks.delete(sessionKey); });
  locks.set(sessionKey, tail);
  return run;
}

function fail(k: string) {
  console.error('intake_failed');
  _sessions.delete(k);
  return { reply: APOLOGY, record: null };
}

async function inner(sessionKey: string, text: string): Promise<{ reply: string; record: NeedRecord | null }> {
  if (/^\s*stop\s*$/i.test(text)) { _sessions.delete(sessionKey); return { reply: 'Stopped. Nothing was saved.', record: null }; }
  const now = Date.now();
  for (const [k, s] of _sessions) if (now - s.lastSeen > IDLE_MS) _sessions.delete(k);
  const s = _sessions.get(sessionKey) ?? { history: [], lastSeen: now };
  _sessions.set(sessionKey, s);
  s.lastSeen = now;
  s.history.push({ role: 'user', content: text });
  if (s.history.filter(m => m.role === 'user').length > MAX_USER_TURNS) return fail(sessionKey);

  let turn = null;
  for (let i = 0; i < 2 && !turn; i++) {
    try { turn = await claudeTurn(s.history); } catch { turn = null; }
  }
  if (!turn) return fail(sessionKey);
  s.history.push({ role: 'assistant', content: turn.reply });
  const said = jamaicanSpelling(turn.reply);
  let reply = s.consentShown ? said : `${CONSENT_MESSAGE}\n\n${said}`;
  s.consentShown = true;
  if (turn.need_record) {
    try { insertNeed(getDb(), turn.need_record); } catch { return fail(sessionKey); }
    reply = closingMessage(reply, turn.need_record);
    _sessions.delete(sessionKey);
  }
  return { reply, record: turn.need_record };
}
