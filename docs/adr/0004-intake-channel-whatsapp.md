# 0004. Intake channel: WhatsApp

Date: 2026-12-02
Status: Proposed (channel Accepted; implementation path Proposed)

## Context
The team chose WhatsApp as the place business owners first interact — it is where most Jamaicans already communicate, it supports voice notes, and it works on low-end phones. But the official WhatsApp Business Platform (Meta Cloud API) needs business verification and template approval that cannot be completed in a day.

## Decision
- **Today:** Twilio WhatsApp Sandbox → webhook into the Next.js app (`/api/whatsapp`). Text first; voice notes transcribed if time allows.
- **Fallback (build first, 30 min):** a WhatsApp-styled chat page in the app (`/intake`) that hits the same handler. The demo never depends on venue Wi-Fi or a sandbox join code working on stage.
- **2027 production:** Meta WhatsApp Cloud API under a DBJ- or partner-owned verified business number.

Conversation design:
- Accept English and Jamaican Patois; reply in the register the user writes in.
- Ask at most ~5 short follow-ups to fill the need record (parish, business type, what happened, what's needed and roughly how much, documents on hand, collateral, whether they know of any programme, and for Melissa-affected owners whether they have applied for recovery help: not applied / waiting / declined / got it).
- End with: 2–3 possibly relevant programmes + nearest partner institution, clearly marked "may be eligible — confirm with the institution."

## Consequences
- One handler, two front doors: sandbox for realism, simulated UI for reliability.
- Moving to Meta Cloud API later changes transport only, not the need-record logic.
- Messages and voice notes are never persisted. Only the extracted, free-text-free need record is saved (ADR 0006).

## Amendment (2026-12-02, team ruling): WhatsApp Cloud API test number, not Twilio
Twilio is dropped. Today's live channel is the **Meta WhatsApp Cloud API with the developer test phone number**. It needs no business verification. It can message up to 5 pre-registered recipient numbers, and it allows free-form replies within 24 hours of the owner's message, so no template approval is needed for intake.

The webhook at `/api/whatsapp` checks two things: the GET verify-token handshake, and the `X-Hub-Signature-256` HMAC of the raw body against the app secret. Replies go out through the Graph API `/{phone-number-id}/messages`. The sender's number is used only in memory, as the session key and the reply address (ADR 0006).

Considered and rejected: the Twilio Sandbox. It is one more vendor between us and WhatsApp, its join code is awkward on stage, and production would have to move to the Cloud API anyway. Going direct now means the 2027 move is only a change of number: a verified DBJ or partner number replaces the test number.

The `/intake` fallback is unchanged and is still built first.
