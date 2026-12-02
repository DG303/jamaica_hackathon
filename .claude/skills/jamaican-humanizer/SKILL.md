---
name: jamaican-humanizer
description: Use when writing or editing any user-facing text in the DBJ Deployment Map app (WhatsApp replies, prompts, consent and closing copy, map labels, the deployment brief, demo script). Makes copy sound like a person at a Jamaican partner bank, in Jamaican English, without chatbot tics.
---

# Jamaican humanizer

The rules live in one place: `JAMAICAN_VOICE` in `lib/voice.ts`. Read it first; never copy the rules elsewhere. Both Claude prompts (`lib/prompts.ts` intake, `lib/brief.ts` brief) already include it, and `jamaicanSpelling()` fixes US spellings in model output.

## When editing copy
1. Read `lib/voice.ts`.
2. Rewrite the text against each rule: plain words, Jamaican English spelling, J$ amounts, full parish names, no filler openers, sympathy at most once, no AI tics, Patois only when mirroring the owner.
3. Keep the fixed safety wording exactly: "advice only", "You may be eligible — confirm with the institution.", "proxy", and never "under-used", "approved" or promises of money.
4. Read it aloud. If it sounds like a chatbot, cut words until it doesn't.

## Changing the voice
Edit `JAMAICAN_VOICE` (and the spelling list beside it) in `lib/voice.ts`, then run `npm test`: `lib/voice.test.ts` checks both prompts still carry it.
