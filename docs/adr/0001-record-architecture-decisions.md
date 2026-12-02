# 0001. Record architecture decisions

Date: 2026-12-02
Status: Accepted

## Context
This prototype is the foundation of a product meant to launch in 2027 and be reused across the Caribbean (Trinidad, Haiti, Bahamas, BVI, Guyana). People who join later — DBJ, partner institutions, ambassadors on other islands — need to know why things are the way they are.

## Decision
We keep lightweight ADRs (Michael Nygard format: Context, Decision, Consequences) in `docs/adr/`, numbered sequentially. A superseded ADR is never deleted; it is marked "Superseded by NNNN".

## Consequences
- Cheap to write during a one-day build; valuable at hand-off.
- Decisions made under hackathon time pressure are explicitly marked "Proposed" so they get revisited, not fossilised.
