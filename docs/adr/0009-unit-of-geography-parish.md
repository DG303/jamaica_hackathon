# 0009. Unit of geography: parish

Date: 2026-12-02
Status: Proposed (amended 2026-12-02: community capture removed)

## Context
The map needs a geographic unit that matches how people describe where they are, how public data is published, and how DBJ and partners think about coverage — while protecting privacy.

## Decision
Use Jamaica's **14 parishes** as the unit for the map and all aggregates. The need record stores **parish only**. Community/district is **not captured**: combined with sector and damage type it identifies a person in a small town (ADR 0006). Considered and rejected: capturing community as free text "for future drill-down", because it collects data we cannot show and which is a re-identification risk.

Island-agnostic is an **intent, not built today**. Parish boundaries load from a single `regions.geojson` path, and nothing else is hardcoded to Jamaica beyond that file and the parish list. No region-list config or country switch until a second island is real (Trinidad regional corporations, Guyana regions, Bahamas islands/districts).

## Consequences
- Matches STATIN/ODPEM reporting and keeps small-cell suppression workable.
- Too coarse for last-mile outreach; community-level mapping is a later ADR, once real volume exists and DBJ approves a privacy basis for it.
