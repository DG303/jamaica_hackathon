# 0008. Claude's role: advisory, never decisional

Date: 2026-12-02
Status: Accepted

## Context
The project is explicitly non-commercial: it must never transact or make someone ask "where's my money?" Credit and allocation decisions carry real consequences for vulnerable people.

## Decision
Claude may:
- converse with owners and extract a structured need record (schema-validated tool output);
- suggest programmes that *may* fit, with the reason, always marked "confirm with the institution";
- tag records with gap types (ADR 0003);
- write a plain-language **deployment brief** for DBJ analysts from aggregated data, citing the numbers it used.

Claude may not:
- approve, decline or score individual applicants for credit;
- promise funding, amounts or timelines;
- set the deployment priority weights (those are DBJ policy, in config);
- move money or initiate any transaction.

Implementation guardrails:
- Extraction uses a strict JSON schema; invalid output is retried, then flagged, never guessed.
- Deployment brief is generated only from the aggregated metrics passed in, and each claim links back to a metric.
- System prompts state the non-commercial, advisory role.

## Consequences
- Easy to explain to DBJ, regulators and the public.
- Keeps the door open to a later human-in-the-loop officer tool without changing this boundary.
