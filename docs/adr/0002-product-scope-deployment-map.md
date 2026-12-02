# 0002. Product scope: DBJ Deployment Map

Date: 2026-12-02
Status: Accepted

## Context
The brief: help DBJ "intake information about the local community and businesses so they can better process information to deploy resources." The money exists (DBJ lends wholesale, guarantees loans, funds programmes through banks and MFIs); the path to it doesn't. The illustrative ICP is a St. Elizabeth baker who lost her roof and oven to Hurricane Melissa and never heard of the recovery programme at her own bank.

Five directions were considered: (1) applicant navigator, (2) partner-officer copilot, (3) DBJ community-needs / deployment map, (4) path-to-yes readiness coach, (5) offline field-agent kit.

## Decision
Build **(3) the DBJ Deployment Map**: a DBJ-facing view of unmet need, fed by a WhatsApp intake that business owners use to describe their situation.

The map answers two primary questions:
1. **Where should DBJ deploy money?** — parishes and sectors where expressed need exceeds programme reach.
2. **Where is Hurricane Melissa recovery money not reaching?** — affected businesses and areas not connected to a recovery facility.

Plus the secondary gaps defined in ADR 0003.

The WhatsApp intake is in scope only as far as it produces a demand signal: it extracts a structured need record and, as a courtesy, tells the owner which programmes and institutions might fit. Full application handling (navigator, officer copilot) is out of scope today but the need record is designed so those can be built on it later.

## Demo narrative (2 minutes)
1. The baker sends a WhatsApp voice note / message describing her damage.
2. Claude extracts a need record; she gets back 2–3 relevant programmes and her nearest partner institution.
3. Cut to DBJ's map. The analyst clicks **Publish now**, the same job the weekly schedule runs (ADR 0006), and St. Elizabeth updates as her record joins hundreds of synthetic ones. Narrator: "in production this publishes weekly, so no single message can be spotted."
4. The analyst sees "Recovery reach gap: high" and "Collateral gap: 62% of St. Elizabeth records → the 80% partial guarantee is the matching lever" (uptake is unknown, so the demo never claims "under-used"; see ADR 0003) and gets a Claude-written deployment brief.

## Consequences
- Directly matches the brief's language; distinct from teams likely to build applicant chatbots.
- Demo depends on synthetic volume (ADR 0006) to make the map meaningful.
- Non-commercial by construction: no money moves, no credit decisions are made.
