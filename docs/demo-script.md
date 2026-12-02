# Demo script: DBJ Deployment Map (4:00 pm, 2 Dec 2026)

## 1. Pre-show checklist (T-15 min)
- [ ] `npm run seed`
- [ ] `npm run dev`
- [ ] cloudflared tunnel up; Meta webhook URL updated to the new tunnel URL (it changes on every restart)
- [ ] Demo phone has sent "hi" to the test number in the last 24h (reply window open; phone is a registered recipient)
- [ ] Laptop on power
- [ ] Tab 1: `/map` (Publish now, Write deployment brief visible). Tab 2: `/intake`

## 2. Marcia's messages (send one at a time, wait for each reply)
"Marcia" is an invented persona and exists only in this script. No real names, numbers or addresses are used or stored. She is a baker in Santa Cruz, St. Elizabeth: Melissa took her roof and oven, she needs about J$1.8M, has no collateral, lacks a tax compliance certificate and books, and has never heard of a programme.

1. "Mi a bake bread inna Santa Cruz, St. Elizabeth. Hurricane Melissa tek mi roof an mi oven."
2. "Mi need bout one point eight million fi fix it up."
3. "Mi nuh have no tax compliance certificate, an mi nuh keep proper books."
4. "Mi nuh have nuh collateral. Mi nuh have nutten fi put up."
5. "Mi never hear bout none a dem programme. Mi never apply nowhere."

If Claude asks...
- TRN yes/no: "Yes, mi have TRN."
- Business registration: "Mi bakery register, yes."
- Owner category: "Mi a woman-owned business."
- Amount, if asked again: "Bout 1.8 million."

(After line 1 she sees the consent message: no name or number kept, advice only, no money moves.)

## 3. Narration (2:00)
- **0:00-0:20, the problem.** "The money exists. DBJ lends wholesale, guarantees loans, funds programmes. The path to it doesn't. Meet Marcia, an invented baker in Santa Cruz. Melissa took her roof and oven, and she has never heard of the recovery programme at her own bank." Open WhatsApp.
- **0:20-0:50, step 1.** Send lines 1-5. "She just talks, in Patois. We don't ask her name or number, and we store neither. Claude only turns the chat into a need record: parish, sector, a need band, gap flags."
- **0:50-1:10, step 2.** Show the reply. "She gets two or three programmes that may fit, such as the M5 Business Recovery Programme and the Credit Enhancement Facility, plus her nearest partner institution, all marked 'confirm with the institution'. Advice only. Nothing is decided here and no money moves."
- **1:10-1:35, step 3.** Switch to /map, click **Publish now**. "This is the same job the weekly schedule runs. St. Elizabeth updates as her record joins hundreds of synthetic ones. In production this publishes weekly, so no single message can be spotted. And the privacy rule: no count under 5 is ever shown, and nothing is stored that could identify her."
- **1:35-2:00, step 4.** Point at St. Elizabeth. "Recovery reach gap: high. No collateral: 63% of records. The matching lever is the 80% partial guarantee." Point at the ECLAC column. "Damage by parish is published. Recovery money by parish isn't. That uptake data is the missing piece, which is why we ask DBJ for it." Click **Write deployment brief**. "Claude writes it, citing the metrics. It advises. DBJ decides."

Never say: "under-used", "approved", "she'll get the money".

## 4. Fallbacks
- **WhatsApp fails** (tunnel, webhook, window closed): switch to tab 2, `/intake`, same five lines. Say "same handler, different front door."
- **Claude slow:** narrate over it. Repeat the privacy rule and what a need record holds.
- **Brief fails:** read the table (recovery reach gap, collateral share, partner count for St. Elizabeth) and name the 80% guarantee as the lever.

## 5. Open questions for DBJ staff
1. Which 3-5 programmes matter most right now (esp. Hurricane Melissa recovery facilities), and their real criteria?
2. Which sectors count as "priority" for ORBIT (is a bakery / agro-processing in)?
3. Does DBJ already hold parish-level disbursement or uptake data it could share later (even aggregated)?
4. Who inside DBJ would use this map weekly, and what decision meeting does it feed?

## 6. Likely Q&A
- **Is this real data?** No. Hundreds of seeded synthetic records plus Marcia, an invented persona. Programme and partner lists are real and public.
- **Where's the money?** No money moves. We show where need outruns reach and where a lever (such as the 80% guarantee) fits. DBJ and its partners decide, and Claude never approves or promises anything.
- **What about privacy / the DPA 2020?** No name, number, TRN or free text is stored. The phone number is used in memory only, to reply. Published counts are at least 5, with complementary suppression, on a weekly schedule. Production needs a legal review.
- **Why parish, not community?** At community level, a baker in a small town can be identified. Parish keeps counts large enough to protect people. Finer geography needs a DBJ privacy decision.
- **Why no voice notes?** Not yet, on purpose. A voice is personal data under the DPA 2020: it can identify her even when we store nothing else. In 2027 we'd transcribe on our own server and delete the audio straight away, so only the need record is kept.
- **What would 2027 need?** A verified DBJ or partner WhatsApp number (Cloud API, a change of number only), DBJ uptake data to replace the partner-presence proxy, DBJ-set score weights, a DPA legal review, and a named weekly user (open question 4).
