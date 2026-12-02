# DBJ Deployment Map

A WhatsApp intake bot for hurricane-hit Jamaican small businesses and a parish map of aggregated, privacy-suppressed needs for DBJ staff.

## Setup

```
npm install
```

Create `.env.local` with `ANTHROPIC_API_KEY` and the five WhatsApp values: `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_GRAPH_VERSION`.

```
npm run seed   # synthetic records
npm run dev    # http://localhost:3000/map
npm test
```

WhatsApp needs a public URL: `cloudflared tunnel --url http://localhost:3000`, then set the Meta webhook to `<url>/api/whatsapp`.

## Docs

- Decisions: `docs/adr/`
- Demo walkthrough: `docs/demo-script.md`

Runs locally; no Vercel (ADR 0007). No personal data stored (ADR 0006).
