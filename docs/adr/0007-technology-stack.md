# 0007. Technology stack

Date: 2026-12-02
Status: Accepted

## Context
2–3 person mixed team (developers and non-developers), ~5 hours to a demo, and the code should be the seed of a 2027 product.

## Decision
- **App:** Next.js (App Router) + TypeScript, single repo, three routes:
  - `/intake` — WhatsApp-style chat (fallback channel)
  - `/api/whatsapp` — WhatsApp Cloud API webhook (Twilio dropped, see ADR 0004 amendment)
  - `/map` — DBJ deployment map + deployment brief
- **AI:** Claude API (`claude-sonnet-5-5` for conversation and need-record extraction via tool use / JSON schema; `claude-haiku-5-5` for cheap batch tagging of synthetic records).
- **Map:** Leaflet + parish GeoJSON choropleth; Recharts for side panels.
- **Data:** SQLite via Drizzle (file in repo for the demo); Postgres when deployed for real.
- **Hosting (amended, see below):** the demo runs locally (`next dev` on a team laptop), with a cloudflared/ngrok tunnel for the WhatsApp webhook. Production hosting is deferred (data residency question for DBJ).
- **Secrets:** `.env.local` only; never committed.

Work split for a mixed team:
- Dev A: intake handler + Claude extraction + WhatsApp Cloud API webhook.
- Dev B: map, metrics, deployment brief.
- Non-dev: programme catalogue JSON, synthetic personas, demo script and slides, conversation copy in English/Patois.

## Consequences
- Fast to build and easy for others to pick up.
- Local + SQLite is demo-grade; production hosting is a separate ADR once DBJ's IT and data-residency requirements are known.

## Amendment (2026-12-02)
Vercel was dropped for the demo. Its serverless filesystem is read-only and ephemeral, so live intakes written to the SQLite file would not persist and would never reach `/map`. Running locally keeps SQLite unchanged, and the only exposed dependency is the webhook tunnel, which the `/intake` fallback (ADR 0004) already covers.

Considered and rejected: Vercel + hosted DB (Turso/Neon) means one more account and one more thing that can fail on stage. Vercel + in-memory intakes doesn't work because serverless instances don't share memory.

Negative consequence: the demo depends on one laptop, and there is no shareable URL after the event.
