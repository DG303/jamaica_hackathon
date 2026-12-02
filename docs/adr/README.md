# Architecture Decision Records — DBJ Deployment Map

Project: Claude Impact Lab Jamaica (Tech Beach, 2 Dec 2026), built for the Development Bank of Jamaica (DBJ).
Goal: a non-commercial product live in market in 2027; today's goal is a working prototype for the 4:00 pm demo.

| #    | Title                                                        | Status   |
|------|--------------------------------------------------------------|----------|
| 0001 | Record architecture decisions                                | Accepted |
| 0002 | Product scope: DBJ Deployment Map                            | Accepted |
| 0003 | Gap taxonomy and metrics                                     | Accepted |
| 0004 | Intake channel: WhatsApp (amended: Cloud API, no Twilio)     | Proposed |
| 0005 | Data sources                                                 | Accepted |
| 0006 | Privacy and personal data                                    | Accepted |
| 0007 | Technology stack                                             | Accepted |
| 0008 | Claude's role: advisory, never decisional                    | Accepted |
| 0009 | Unit of geography: parish                                    | Proposed |

"Proposed" = recommended default, team to confirm. "Accepted" = decided by the team (interview or the 2 Dec ADR grill).

Amended during the 2 Dec grill: 0002 (demo step 4 wording), 0003 (partner-presence proxy, `recovery_status`), 0004 (no persisted messages), 0006 (no PII, no raw content, complementary suppression), 0007 (demo runs locally, not on Vercel), 0009 (parish only, no community field).

## Open questions for DBJ staff in the room
1. Which 3–5 programmes matter most right now (esp. Hurricane Melissa recovery facilities), and their real criteria?
2. Which sectors count as "priority" for ORBIT (is a bakery / agro-processing in)?
3. Does DBJ already hold parish-level disbursement or uptake data it could share later (even aggregated)?
4. Who inside DBJ would use this map weekly, and what decision meeting does it feed?
