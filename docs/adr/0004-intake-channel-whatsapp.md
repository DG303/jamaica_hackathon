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
