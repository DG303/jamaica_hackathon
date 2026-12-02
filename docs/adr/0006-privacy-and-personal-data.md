# 0006. Privacy and personal data

Date: 2026-12-02
Status: Accepted

## Context
Intake collects personal and business information from people in hardship. Jamaica's Data Protection Act, 2020 applies to any real launch. The team chose synthetic data for today and to decide the production model later.

## Decision
**Today:** only synthetic people and businesses. Live demo intakes use invented personas (e.g. "Marcia, baker, Santa Cruz"). **No PII is stored, in the demo or in production.** That means no name, phone number, TRN, email address or documents. The phone number is used only in transit to reply. It is never written to the database, not even hashed. The conversation is keyed by Twilio's conversation SID, which is discarded once the need record is saved. The need record holds only non-identifying fields (parish, sector, need band, gap flags, `recovery_status`, damage category).

**No raw content is persisted.** Chat transcripts and voice notes are held only in memory, long enough for Claude to extract the need record, then discarded. The record contains no free text: "what happened" is a category enum (`roof | equipment | stock | premises | income_loss | other`), and parish is the finest geography (ADR 0009). Even with no PII, quasi-identifiers in free text ("baker, Santa Cruz, roof and oven gone") can identify one person in a small town.

Decided 2026-12-02 on the team's reading of the Data Protection Act, 2020: nothing published or shown to DBJ may trace back to one individual, so the map must show many owners per parish, not one identifiable person. Considered and rejected: a hashed phone number (only about 10M Jamaican numbers exist, so an unsalted hash can be brute-forced), and an HMAC-keyed hash (irreversible without the key, but still personal data). The cost: repeat senders cannot be deduplicated.

**Suppression applies today, not just in production.** Small-cell suppression (hide any cell with fewer than 5 records, shown as "fewer than 5") runs on synthetic data in the demo too: one code path, no flag to flip at launch. What gets shown or hidden follows the rules in the Amendment below, including complementary suppression. The synthetic generator is seeded so that every Melissa-hit parish × top sector has at least 5 records. Considered and rejected: disabling suppression for synthetic data, which would leave the privacy design untested and depend on someone remembering to enable it.

**Production rules:**
- DBJ sees aggregates only (parish × sector counts, gap shares, amounts in bands), with small-cell suppression (hide any cell < 5 records).
- We pass nothing to partner institutions. The owner contacts the partner directly, using the details we give them. A consented warm hand-off would need its own ADR.
- Clear consent message at the start of every WhatsApp conversation; data-retention limit; right to delete.
- Model calls sent with no unnecessary identifiers.

## Consequences
- The map design (aggregates, suppression) is built in from day one, so production privacy doesn't force a redesign.
- Some useful drill-downs (individual case lists) are intentionally unavailable to DBJ.

## Amendment (2026-12-02, team ruling): no PII, nothing traceable to one person
The Data Protection Act, 2020 protects the identity of the individual. Anything DBJ sees or that is published must not be detailed enough to trace back to one person.

- **The need record holds no direct identifiers:** no name, phone number, TRN, email or street address. The persona name ("Marcia") exists only in the demo script.
- **Every published count covers at least 5 people.** Each parish, each parish × sector cell and the island total.
- **Complementary suppression:** when hiding a small cell would let it be worked out by subtraction (e.g. parish 6 − farming 5 = 1 baker), the next-smallest cell is hidden too. Hidden sectors appear only as "Other sectors combined: N" with N ≥ 5. Parishes with no needs look the same as hidden ones, so the map does not reveal that someone messaged.
- **Publish on a schedule (e.g. weekly), not live**, so before/after comparisons can't single out one new or deleted record. The demo triggers the same publish job with a **Publish now** button (one code path). Considered and rejected: a live map update in the demo only, which would be a second code path that singles out the newest record.
- Prototyped in `prototypes/deployment-map-logic.prototype.html` (walkthroughs 1 and 4).

~~Open conflict with ADR 0009~~ Resolved 2026-12-02: ADR 0009 amended. Community is no longer captured, and the need record has no free text.
