# 0003. Gap taxonomy and metrics

Date: 2026-12-02
Status: Accepted (taxonomy, denominator, reach-gap formula). Score weights remain a DBJ placeholder.

## Context
"Gap" is the core concept of the map. Without a fixed definition, every view and every Claude prompt will invent its own. The team asked for the two primary gaps (deployment, hurricane recovery) plus any others worth tracking.

## Decision
Every intake produces one **need record**. Every need record is tagged with zero or more **gap types**. The map aggregates gaps per parish × sector.

| Gap type | Question it answers | Signal from intake | Lever DBJ can pull |
|---|---|---|---|
| **Deployment gap** (primary) | Is expressed need larger than the reach DBJ has here? | need value + count vs. **DBJ-approved partner branches in parish** (proxy, see below) | Allocate more to partners in that parish |
| **Recovery reach gap** (primary) | Are Melissa-affected businesses unconnected to recovery funds? | `hurricane_impact = true` and `recovery_status ≠ funded`, broken down by `recovery_status` | unaware → outreach via partners; aware_not_applied → readiness help / simpler path; declined → readiness or collateral (guarantee); waiting → partner processing capacity |
| **Awareness gap** | Does need exist where people don't know programmes exist? | `aware_of_any_programme = false` | Outreach campaigns, ambassador workshops |
| **Readiness gap** | Are people blocked on paperwork (TRN, tax compliance cert, books, registration)? | missing-document flags | Technical assistance, bookkeeping support |
| **Collateral gap** | Is lack of collateral the blocker? | `has_collateral = false` | DBJ partial credit guarantee (up to 80%), ORBIT where sector qualifies |
| **Partner coverage gap** | Is there no active bank/MFI branch nearby? | parish/community vs. partner location list | Recruit or push partners |
| **Inclusion gap** (suggested) | Are women-, youth- or first-time-owned businesses under-served? | optional self-identified owner category | Targeted programmes |

### Metrics per parish (and per sector within parish)
- `need_count`, `need_value_jmd` (sum of requested amounts)
- share of records with each gap type
- `recovery_reach_gap = count(melissa_affected ∧ recovery_status ≠ funded) / count(melissa_affected)`, shown with its breakdown
  - `recovery_status` ∈ `unaware | aware_not_applied | applied_waiting | declined | funded` (one enum in the need record)
  - Decided 2026-12-02. Considered and rejected: the earlier awareness-only formula, which counted declined applicants as "reached" and hid the more serious failure.
- top 3 blockers, in plain language
- any parish × sector cell with fewer than 5 records is suppressed (ADR 0006)

### Scoring for the map colour
Default layer = **Deployment priority score (proxy: need vs. partner reach)** (0–100): weighted blend of need value, recovery reach gap and partner coverage gap. Weights live in config, are visible in the UI, and are explicitly a DBJ policy choice, not something the model decides.

### Deployment-gap denominator (decided 2026-12-02)
No source exists today for programme coverage or uptake per parish (README open question #3). The denominator is therefore **partner presence**: the count of DBJ-approved financial institutions and MFI branches per parish, from the public list in ADR 0005. The UI and the deployment brief label it a proxy. When DBJ shares aggregated uptake data, it replaces the proxy as a data change, not a redesign.

Considered and rejected: a synthetic coverage figure, because it is the one number DBJ staff in the room would know is invented. Expressed need with no denominator was also rejected: it is honest, but the map loses its "where is need outrunning reach" story.


- One schema powers the map, the deployment brief and any future navigator/officer tools.
- Inclusion gap needs careful consent wording; it is optional and never required to get help.
- Weights are a placeholder until DBJ sets them.
- The deployment gap and partner coverage gap now share a data source and partly overlap. Until uptake data arrives, the deployment gap mostly means "lots of need, few partners".
- The brief may not claim a programme is "under-used": uptake is unknown.
