# 0005. Data sources

Date: 2026-12-02
Status: Accepted

## Context
The map needs both a demand side (who needs what, where) and a supply side (which programmes and partners exist). The team chose: illustrative data plus programme data pulled from DBJ's public website, and public statistics.

## Decision
| Layer | Source today | Label in UI |
|---|---|---|
| Need records | Synthetic generator (~500–1,000 records), weighted toward Melissa-hit parishes, plus live WhatsApp intakes | "Synthetic + live demo" |
| Programme catalogue | DBJ public website (programme names, purpose, channels, criteria), hand-checked into `data/programmes.json`; slide facts: partial guarantee up to 80%, ORBIT collateral-free up to J$30M for priority sectors, 8,713 microbusinesses financed via MFI partners in 2024 | "From DBJ public info — illustrative" |
| Partner institutions | Public list of DBJ approved financial institutions / MFIs, with parish | "Public info" |
| Context layers | STATIN (business / population by parish), ODPEM / government Hurricane Melissa damage reports by parish | "Public data" with source link |
| Geography | Jamaica parish boundaries GeoJSON (open data) | — |

Rules:
- Every number on screen shows its source on hover.
- Scraping is a one-time manual pull into JSON today, not a live crawler.
- Anything not confirmed by DBJ staff is labelled illustrative.

## Consequences
- The demo is honest about what is real and what is not.
- A real launch replaces synthetic needs with real intakes and, ideally, DBJ's own aggregated uptake data (open question for DBJ).
