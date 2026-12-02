# DBJ Deployment Map — Demo Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a local Next.js app for the 4:00 pm demo. A business owner describes their need over WhatsApp (or the `/intake` fallback), Claude turns it into a free-text-free need record, and DBJ's `/map` shows suppressed parish aggregates after **Publish now**, plus a Claude-written brief that cites metrics.

**Architecture:** One Next.js App Router app with three front doors: `/intake`, `/api/whatsapp` and `/map`. All gap and suppression logic is one pure module, `lib/gaps.ts`, lifted from the prototype's `Model`. The map reads only the latest row of a `publications` table, which the publish job writes. Raw records never reach `/map` or the brief. Claude is called in two places: per-turn intake extraction (structured output) and the brief (structured output with metric references).

**Tech Stack:** Next.js (App Router) + TypeScript, `@anthropic-ai/sdk` + `zod`, Drizzle ORM + `better-sqlite3`, Leaflet + `react-leaflet`, Vitest, `tsx` for scripts. Tunnel: cloudflared or ngrok.

**Spec:** `docs/adr/README.md` and `docs/adr/0001`–`0009`. Reused logic: `prototypes/deployment-map-logic.prototype.html` (`<script id="model">`).

## Global Constraints

- Runs locally with `next dev` and a cloudflared/ngrok tunnel for the WhatsApp webhook. **No Vercel.** SQLite through Drizzle, file at `data/app.db` (gitignored; `npm run seed` rebuilds it). (0007)
- Secrets live in `.env.local` only: `ANTHROPIC_API_KEY`, `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_GRAPH_VERSION`. Never commit them. (0007)
- **Zero PII.** No name, phone, TRN, email, address or community. The phone number is never written anywhere, not even hashed. Transcripts and voice notes are never persisted or logged. The need record has **no string-valued free-text field**: every field is an enum, a boolean or an enum array. Parish is the finest geography. (0006, 0009)
- `recovery_status` ∈ `unaware | aware_not_applied | applied_waiting | declined | funded` (null iff `hurricane_impact = false`). `damage_category` ∈ `roof | equipment | stock | premises | income_loss | other`. (0003, 0006)
- `recovery_reach_gap = count(affected ∧ recovery_status ≠ funded) / count(affected)`. (0003)
- Deployment-gap denominator = **DBJ partner branches per parish**, counted from `data/partners.json`. It is labelled **"proxy"** wherever it is shown, in the UI and in the brief. (0003)
- Suppression: k = **5**. It applies to each parish, each parish × sector cell, the island total and every published sub-count, with complementary suppression. Hidden sectors appear only as `Other sectors combined: N` (N ≥ 5). A parish with zero records renders identically to a hidden one. One code path, no flag to disable it. (0006)
- The map changes **only** through the publish job. The demo calls the same job from a **Publish now** button. (0002, 0006)
- Claude is advisory only. It never approves, scores or promises. Programme suggestions always end with **"may be eligible — confirm with the institution."** The brief cites metric ids and never says "under-used" (also not "underused" or "under-utilised"). Weights live in `data/config.json`, are shown in the UI, and are never set by the model. (0003, 0008)
- Models: `claude-sonnet-5-5` for intake and the brief (0007, named by the team). Haiku batch tagging is **skipped**: synthetic records are generated with their enums already set and gaps are derived deterministically.
- Every on-screen number shows its source on hover (`title=`): "Synthetic + live demo", "Public info" (partners) or "From DBJ public info — illustrative" (programmes). (0005)
- **Skipped today** (not built, say so if asked): the inclusion-gap display (`owner_category` is captured, not shown), STATIN/ODPEM context layers, the right-to-delete endpoint, voice-note transcription, Recharts (the panels are plain HTML bars).
- Island-agnostic only through `data/regions.geojson` + `PARISHES`. No country switch. (0009)

## Review Focus

1. **The owner volunteers PII** ("mi name Marcia, 876-555…, Santa Cruz"). Nothing of it may be persisted: `NeedRecordSchema` is `.strict()` and has no string fields. Test in Task 1.
2. **The owner goes quiet mid-conversation.** The in-memory transcript is dropped after 30 min, no partial record is saved, and the next message starts a fresh session. Test in Task 3.
3. **Claude returns an unparseable or refused turn twice.** The owner gets the fixed apology, nothing is saved, and no message content is logged. Test in Task 3.
4. **A visible parish has only 1–4 Melissa-affected owners.** The recovery reach gap shows "fewer than 5 affected", not 100% (it is a published sub-count, and it fixes the prototype's walkthrough-3 ranking bug). Test in Task 2.
5. **GeoJSON parish names don't match `PARISHES`** ("Saint Elizabeth" vs "St. Elizabeth"). If they don't match, a parish silently renders grey. A check fails loudly. Test in Task 8.

---

## Schedule, owners and slices

Assumed start 11:15. **Code freeze 15:15**, then rehearsal. Each slice is demoable alone, and later tasks only add to it.

| Time | Dev A (intake) | Dev B (map/brief) | Non-dev (data/copy) |
|---|---|---|---|
| 11:15–11:45 | **T1** scaffold + schema + DB | **T2** port `lib/gaps.ts` (pure, no DB needed) | **N1** `partners.json`, `programmes.json` |
| 11:45–13:00 | **T3** intake core → **T4** `/intake` page | **T5** synthetic seed → **T6** publish + `/map` table | **N2** `regions.geojson`; **N3** prompt copy, consent, Patois |
| **13:00 Slice 1** | Marcia via `/intake` → record saved → Publish now → St. Elizabeth row changes in the table | | |
| 13:00–14:00 | **T7** programme + partner reply | **T8** Leaflet choropleth | **N4** demo script + Marcia's exact lines |
| **14:00 Slice 2** | Full demo steps 1–3 on a real map | | |
| 14:00–15:00 | **T9** WhatsApp Cloud API webhook + tunnel | **T10** deployment brief | **N4** slides |
| **15:00 Slice 3** | Demo steps 1–4, WhatsApp live | | |
| 15:15–15:45 | **T11** rehearsal (everyone) | | |

**Cut order if behind at 14:30:** drop T9 first (or if Meta app setup isn't done by 14:30), because `/intake` covers it (0004). Then drop T8; the T6 table stays. Never cut suppression or the publish job.

---

## File structure

```
data/config.json          weights, k, MELISSA_HIT parishes          (T1; non-dev may tune)
data/partners.json        [{name, type:"bank"|"mfi", parish}]       (N1)
data/programmes.json      [{id,name,purpose,channel,match,source}]  (N1)
data/regions.geojson      14 parish features, properties.parish     (N2)
lib/schema.ts             enums + NeedRecordSchema (zod), the one record definition
lib/db.ts                 Drizzle tables needs, publications; getDb()
lib/gaps.ts               pure: gapsFor, suppress, deriveMap, islandTotal, GAP_LABELS, GAP_LEVERS
lib/synthetic.ts          seeded generator → NeedRecord[]
lib/publish.ts            publish(db), latestPublication(db)
lib/prompts.ts            INTAKE_SYSTEM, CONSENT_MESSAGE, APOLOGY, BRIEF_SYSTEM (non-dev edits copy)
lib/intake.ts             handleMessage(sessionKey, text) — in-memory sessions + Claude turn + save
lib/programmes.ts         matchProgrammes, nearestPartner, closingMessage
lib/whatsapp.ts           validMetaSignature, extractTextMessages, sendWhatsAppText
lib/brief.ts              generateBrief(pub), flatMetrics(pub), validateBrief
scripts/seed.ts           wipe needs, insert synthetic, publish once
app/intake/page.tsx       WhatsApp-style chat (client)
app/api/intake/route.ts   POST {sessionId, text} → {reply, done}
app/api/whatsapp/route.ts Meta webhook: GET verify, POST → reply via Graph API
app/api/publish/route.ts  POST → publish()
app/api/brief/route.ts    POST → generateBrief(latest)
app/map/page.tsx          server: latest publication → table + map + brief panel
app/map/ParishMap.tsx     client: Leaflet choropleth (dynamic, ssr:false)
app/map/PublishButton.tsx client: POST /api/publish, router.refresh()
docs/demo-script.md       (N4)
```

Tests sit next to their code (`lib/*.test.ts`) and run with `npx vitest run`.

---

### Task 1: Scaffold, need-record schema, DB (Dev A)

**Files:**
- Create: Next app at repo root, `.gitignore`, `lib/schema.ts`, `lib/db.ts`, `data/config.json`, `lib/schema.test.ts`, `lib/db.test.ts`

**Interfaces:**
- Produces:
  - `PARISHES: readonly string[]`: the prototype's 14, same spelling (`'St. Elizabeth'` etc.).
  - `SECTORS`: `'Food & bakery','Farming & fishing','Shop & retail','Tourism','Transport','Trades & services'`.
  - `DAMAGE = ['roof','equipment','stock','premises','income_loss','other']`, `RECOVERY_STATUS = ['unaware','aware_not_applied','applied_waiting','declined','funded']`, `DOCS = ['trn','tax_compliance_certificate','business_registration','bookkeeping_records']`, `NEED_BANDS = ['under_250k','250k_1m','1m_5m','5m_30m','over_30m']`, `BAND_MIDPOINT_JMD = {under_250k:150_000,'250k_1m':600_000,'1m_5m':2_500_000,'5m_30m':15_000_000,over_30m:30_000_000}`, `OWNER_CATEGORY = ['women','youth','first_time','none']`.
  - `NeedRecordSchema` (zod, `.strict()`): `{ parish, sector, damage_category, need_band, hurricane_impact: boolean, recovery_status: enum|null, aware_of_any_programme: boolean, has_collateral: boolean, missing_docs: enum[], owner_category: enum|null }`, refined so that `recovery_status === null ⇔ !hurricane_impact`. `type NeedRecord = z.infer<…>`.
  - `getDb(path = process.env.DB_PATH ?? 'data/app.db')`: a Drizzle `BetterSQLite3Database` with tables `needs` (`id` pk, the NeedRecord columns, `missing_docs` as JSON text, `synthetic` boolean) and `publications` (`id` pk, `published_at` integer, `payload` JSON text). It runs `CREATE TABLE IF NOT EXISTS` on open.
  - `insertNeed(db, rec: NeedRecord, synthetic = false): void`, `allNeeds(db): NeedRecord[]`.
  - `data/config.json`: `{ "k": 5, "weights": { "needValue": 40, "recoveryReach": 40, "partnerCoverage": 20 }, "melissaHit": ["St. Elizabeth","Westmoreland","Hanover","St. James","Trelawny","Manchester"] }`.

- [ ] **Step 1: Init repo and app**

```bash
git init && printf 'node_modules\n.next\n.env*.local\ndata/app.db*\n' > .gitignore
git add docs prototypes .gitignore && git commit -m "docs: ADRs and logic prototype"
git checkout -b feat/demo
npx create-next-app@latest . --ts --app --eslint --no-tailwind --no-src-dir --import-alias "@/*" --use-npm
npm i @anthropic-ai/sdk zod drizzle-orm better-sqlite3 leaflet react-leaflet
npm i -D vitest tsx @types/better-sqlite3 @types/leaflet
```
Add `"test": "vitest run"` and `"seed": "tsx scripts/seed.ts"` to `package.json`. Delete `dbj-adrs.zip` (it is a stale copy of the ADRs). Add `serverExternalPackages: ['better-sqlite3']` to `next.config`.

- [ ] **Step 2: Write failing tests** (`lib/schema.test.ts`, `lib/db.test.ts`)

```ts
const marcia = { parish:'St. Elizabeth', sector:'Food & bakery', damage_category:'roof', need_band:'1m_5m',
  hurricane_impact:true, recovery_status:'unaware', aware_of_any_programme:false, has_collateral:false,
  missing_docs:['tax_compliance_certificate','bookkeeping_records'], owner_category:'women' };
test('accepts a valid record', () => expect(NeedRecordSchema.parse(marcia)).toEqual(marcia));
test('rejects any extra key, so PII cannot ride along', () =>
  expect(NeedRecordSchema.safeParse({ ...marcia, name:'Marcia' }).success).toBe(false));
test('schema has no free-text field', () =>   // Review Focus 1
  expect(JSON.stringify(z.toJSONSchema(NeedRecordSchema))).not.toMatch(/"type":"string"(?!,"enum")/));
test('recovery_status null iff not hurricane-hit', () => {
  expect(NeedRecordSchema.safeParse({ ...marcia, recovery_status:null }).success).toBe(false);
  expect(NeedRecordSchema.safeParse({ ...marcia, hurricane_impact:false }).success).toBe(false);
});
// db.test.ts
test('round-trips a record', () => { const db = getDb(':memory:'); insertNeed(db, marcia); expect(allNeeds(db)).toEqual([marcia]); });
```
(If the installed zod has no `z.toJSONSchema`, check the shape instead: every leaf is `ZodEnum | ZodBoolean | ZodArray<ZodEnum> | ZodNullable<ZodEnum>`.)

- [ ] **Step 3: Run** `npm test`. Expected: FAIL, modules missing.
- [ ] **Step 4: Implement `lib/schema.ts`, `lib/db.ts`, `data/config.json`** per Interfaces. `// ponytail: CREATE TABLE IF NOT EXISTS instead of drizzle-kit migrations; add drizzle-kit when moving to Postgres.`
- [ ] **Step 5: Run** `npm test`. Expected: PASS. `npm run dev` serves the default page.
- [ ] **Step 6: Commit** `git add -A && git commit -m "feat: scaffold, need-record schema, sqlite"`

---

### Task 2: Port gap + suppression logic to `lib/gaps.ts` (Dev B)

Lift the prototype's `Model` (inside `<script id="model">`). **Copy `suppress()` and `rng()` verbatim.** Adapt everything else to the ADRs as listed below. Don't re-derive it.

**Changes from the prototype (each one is required by an ADR):**
- `awareOfRecovery` → `recovery_status`. The `recoveryReach` gap = `hurricane_impact && recovery_status !== 'funded'` (0003).
- Field names → snake_case `NeedRecord`. `amountJmd` → `BAND_MIDPOINT_JMD[need_band]` (0006 bands). Show values as "≈ J$X.XM".
- `PARTNER_BRANCHES` → counted from `data/partners.json` and passed in. `PROGRAMME_REACH_JMD_M` and `shareReachData` are **deleted** (0003 rejected synthetic coverage).
- `deploymentGap` → `needPerBranchJmd = valueJmd / branches` (`null` when branches = 0, shown as "no partner branch"), labelled proxy.
- **New:** if `affected < k`, then `recoveryReachGap = null` and `affected` is not published (`affectedShown: false`). Score treats null as 0 (Review Focus 4).
- **New:** `recoveryBreakdown`: counts per `recovery_status` among affected, passed through `suppress(…, k)`. Hidden statuses are merged into `otherStatusesN`, the same way as sectors.
- Weights and k come from `data/config.json`. The reducer and personas stay in the prototype (they are UI-only).

**Files:** Create `lib/gaps.ts`, `lib/gaps.test.ts`

**Interfaces:**
- Consumes: `NeedRecord`, `PARISHES`, `SECTORS`, `RECOVERY_STATUS`, `BAND_MIDPOINT_JMD` (T1).
- Produces:
  - `type GapKey = 'recoveryReach'|'awareness'|'readiness'|'collateral'`. `GAP_LABELS: Record<GapKey,string>` (prototype text; recoveryReach = "Hit by Melissa, not yet funded"). `GAP_LEVERS: Record<GapKey,string>`, taken from the 0003 table: collateral → "DBJ partial credit guarantee (up to 80%); ORBIT where sector qualifies", awareness → "Outreach via partners and ambassador workshops", readiness → "Technical assistance, bookkeeping support", recoveryReach → "unaware → outreach; aware_not_applied → readiness help; declined → readiness or guarantee; applied_waiting → partner processing capacity".
  - `type Weights = { needValue: number; recoveryReach: number; partnerCoverage: number }`; `rng(seed: number): () => number` (exported for T5)
  - `gapsFor(r: NeedRecord): GapKey[]`
  - `suppress(cells: {key:string,n:number}[], k: number): Set<string>`
  - `deriveMap(records: NeedRecord[], branches: Record<string,number>, weights: Weights, k: number): ParishRow[]`
  - `ParishRow = HiddenRow | ShownRow`. `HiddenRow = { parish, branches, shown:false }`, with **no other fields**. `ShownRow = { parish, branches, shown:true, n, valueJmd, needPerBranchJmd: number|null, affected: number|null, recoveryReachGap: number|null, recoveryBreakdown: {status,n}[], otherStatusesN: number, gapShares: Record<GapKey,number>, topBlockers: GapKey[], partnerCoverageGap: number, score: number, sectors: {sector,n}[], otherSectorsN: number }`
  - `islandTotal(records, k): number|null`

- [ ] **Step 1: Write failing tests** (`lib/gaps.test.ts`). Build records with a helper `rec(overrides)` based on the Marcia record from T1.

```ts
test('complementary suppression: 5 farmers + 1 baker → only "Other sectors combined: 6"', () => {
  const rows = deriveMap([...Array(5).fill(rec({sector:'Farming & fishing', hurricane_impact:false, recovery_status:null})), rec({})], BR, W, 5);
  const se = rows.find(r => r.parish === 'St. Elizabeth') as ShownRow;
  expect(se.sectors).toEqual([]); expect(se.otherSectorsN).toBe(6);
});
test('parish under 5 is hidden and carries no numbers', () => {
  const se = deriveMap([rec({})], BR, W, 5).find(r => r.parish === 'St. Elizabeth');
  expect(se).toEqual({ parish:'St. Elizabeth', branches: BR['St. Elizabeth'], shown:false });
});
test('empty parish is indistinguishable from hidden one', () => {
  const rows = deriveMap([rec({})], BR, W, 5);
  expect(Object.keys(rows.find(r=>r.parish==='Portland')!)).toEqual(Object.keys(rows.find(r=>r.parish==='St. Elizabeth')!));
});
test('recovery reach gap counts declined and waiting as not reached; funded as reached', () => {
  const rs = ['unaware','declined','applied_waiting','aware_not_applied','funded'].map(s => rec({recovery_status:s}));
  expect((deriveMap(rs, BR, W, 5).find(r=>r.parish==='St. Elizabeth') as ShownRow).recoveryReachGap).toBeCloseTo(0.8);
});
test('fewer than 5 affected → recoveryReachGap null and affected unpublished', () => { // Review Focus 4
  const rs = [...Array(5).fill(rec({hurricane_impact:false, recovery_status:null})), rec({})];
  const se = deriveMap(rs, BR, W, 5).find(r=>r.parish==='St. Elizabeth') as ShownRow;
  expect(se.recoveryReachGap).toBeNull(); expect(se.affected).toBeNull();
});
test('island total suppressed under k', () => { expect(islandTotal([rec({})], 5)).toBeNull(); });
test('zero branches → needPerBranchJmd null, partnerCoverageGap 1', () => { /* St. Thomas with BR 0, 5 recs */ });
```
- [ ] **Step 2: Run** `npx vitest run lib/gaps.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement `lib/gaps.ts`** per Interfaces and the change list above.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `git commit -am "feat: gap metrics and complementary suppression (ported from prototype)"`

---

### Task 3: Intake core: session, Claude turn, save (Dev A)

**Files:** Create `lib/prompts.ts`, `lib/intake.ts`, `lib/intake.test.ts`

**Interfaces:**
- Consumes: `NeedRecordSchema`, `insertNeed`, `getDb` (T1).
- Produces:
  - `lib/prompts.ts`: `INTAKE_SYSTEM`, `CONSENT_MESSAGE`, `APOLOGY` (strings; N3 refines them).
  - `TurnSchema = z.object({ reply: z.string(), need_record: NeedRecordSchema.nullable() })`
  - `claudeTurn(history: Anthropic.MessageParam[]): Promise<z.infer<typeof TurnSchema> | null>`: returns `null` on refusal or a parse failure.
  - `handleMessage(sessionKey: string, text: string): Promise<{ reply: string; record: NeedRecord | null }>`
  - `_sessions` (exported for tests only): `Map<string, { history: MessageParam[]; lastSeen: number }>`.

`INTAKE_SYSTEM` must state all of the following. You are a non-commercial, advisory assistant for DBJ. You never promise funding, amounts or timelines. Reply in the user's register (English or Jamaican Patois). Ask at most ~5 short follow-ups, covering parish, business type, what happened, roughly how much is needed, documents on hand, collateral, whether they know any programme, and, if Melissa-hit, whether they applied for recovery help (not applied / waiting / declined / got it). **Never ask for name, phone, address, community or TRN number.** Map the amount to a band. Set `need_record` only once every field is known; otherwise `null`.

`claudeTurn`: `client.messages.parse({ model:'claude-sonnet-5-5', max_tokens:2000, system: INTAKE_SYSTEM, messages: history, output_config:{ effort:'low', format: zodOutputFormat(TurnSchema) } })`. Return `null` if `stop_reason === 'refusal'` or `parsed_output` is null, or if `NeedRecordSchema.safeParse` fails on a non-null record.

`handleMessage` algorithm:
1. Prune sessions idle for more than 30 min.
2. Get or create the session. A new session prepends `CONSENT_MESSAGE` to the eventual reply.
3. Push the user text and call `claudeTurn`. On `null`, retry once. If it is `null` again, delete the session and return `APOLOGY` with no record (0008: "retried, then flagged, never guessed"). Log only `intake_failed` with no content.
4. Push the assistant reply.
5. If there is a record, call `insertNeed`, **delete the session** and return the record.

- [ ] **Step 1: Write failing tests** with `vi.mock('./intake', …)` or by mocking `@anthropic-ai/sdk` so that `claudeTurn` returns a queued sequence. Use `DB_PATH=':memory:'`.

```ts
test('saves record and discards transcript when Claude returns a complete record', async () => {
  queue({ reply:'Thanks', need_record: marcia });
  const out = await handleMessage('s1', 'mi bakery roof gone');
  expect(out.record).toEqual(marcia); expect(_sessions.has('s1')).toBe(false);
  expect(allNeeds(getDb())).toHaveLength(1);
});
test('first reply carries consent message', async () => { queue({reply:'Which parish?', need_record:null});
  expect((await handleMessage('s2','hi')).reply).toContain(CONSENT_MESSAGE); });
test('two failed turns → apology, nothing saved, session gone', async () => {   // Review Focus 3
  queue(null, null); const out = await handleMessage('s3','hi');
  expect(out).toEqual({ reply: APOLOGY, record: null }); expect(_sessions.has('s3')).toBe(false);
});
test('session idle >30 min is dropped, no partial record', async () => {        // Review Focus 2
  vi.useFakeTimers(); queue({reply:'Which parish?', need_record:null}); await handleMessage('s4','hi');
  vi.advanceTimersByTime(31*60_000); queue({reply:'Hello', need_record:null}); await handleMessage('other','x');
  expect(_sessions.has('s4')).toBe(false); expect(allNeeds(getDb())).toHaveLength(0);
});
```
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** per Interfaces and the algorithm above. `// ponytail: in-memory Map, single process; lost on restart by design (nothing persisted).`
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Manual smoke.** Run `npx tsx -e` with a short script that calls `handleMessage` 3–4 times with Marcia's lines against the real API. Expected: a valid record and one row in `data/app.db`.
- [ ] **Step 6: Commit** `git commit -am "feat: intake turn handler with structured extraction"`

---

### Task 4: `/intake` chat page (Dev A) — **fallback channel, built before the WhatsApp webhook**

**Files:** Create `app/api/intake/route.ts`, `app/intake/page.tsx`

**Interfaces:**
- Consumes: `handleMessage` (T3).
- Produces: `POST /api/intake` with `{ sessionId: string, text: string }` returns `{ reply: string, done: boolean }`. It returns 400 when `text` is empty or longer than 2,000 chars, or when `sessionId` is not a UUID.

The page is a client component with a WhatsApp look: green header "DBJ Help", bubbles, an input. `sessionId = crypto.randomUUID()` is held in component state, so a reload starts a new chat. When `done` is true, a "New conversation" button appears. Messages live in React state only.

- [ ] **Step 1: Write a route test** (`app/api/intake/route.test.ts`): an empty text gets 400, and a valid body returns `{reply, done:false}` with `handleMessage` mocked.
- [ ] **Step 2: Run.** Expected: FAIL. **Step 3: Implement.** **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Manual.** At `localhost:3000/intake`, Marcia's conversation ends with a saved record (check `sqlite3 data/app.db 'select count(*) from needs'`).
- [ ] **Step 6: Commit** `git commit -am "feat: /intake WhatsApp-style fallback"`

---

### Task 5: Synthetic generator and seed (Dev B)

**Files:** Create `lib/synthetic.ts`, `lib/synthetic.test.ts`, `scripts/seed.ts`

**Interfaces:**
- Consumes: `rng` (T2), `NeedRecordSchema`, enums, `insertNeed`, `config.melissaHit` (T1).
- Produces: `synthetic(seed: number, count: number, melissaHit: string[]): NeedRecord[]`. `npm run seed` deletes all `needs` and `publications`, inserts `synthetic(1, 800, …)` with `synthetic=true`, then calls `publish(db)` (T6; leave that line commented out until T6 lands).

Adapt the prototype's `synthetic()`:
- Hurricane-hit records draw `recovery_status` with weights unaware .35, aware_not_applied .25, applied_waiting .15, declined .15, funded .10.
- `need_band` is drawn from the prototype's log-uniform amount, then banded.
- `damage_category` is uniform for hit records, and `income_loss | other` for the rest.
- `has_collateral` < .35 (this yields the ~60% collateral gap the 0002 narrative uses).
- **Floor:** after generating, top up so every `melissaHit` parish × its top-2 sectors has at least 5 records (0006).

- [ ] **Step 1: Failing tests.** Same seed gives the same output. Every record passes `NeedRecordSchema.parse`. Every melissaHit parish has a "Food & bakery" count ≥ 5 (Marcia's cell, so her record joins a visible cell). `deriveMap` over the output shows every melissaHit parish.
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement.** **Step 4: Run.** PASS.
- [ ] **Step 5: Commit** `git commit -am "feat: seeded synthetic need records"`

---

### Task 6: Publish job + `/map` table + Publish now (Dev B) → **Slice 1**

**Files:** Create `lib/publish.ts`, `lib/publish.test.ts`, `app/api/publish/route.ts`, `app/map/page.tsx`, `app/map/PublishButton.tsx`

**Interfaces:**
- Consumes: `allNeeds`, `getDb` (T1); `deriveMap`, `islandTotal` (T2); `data/partners.json` (N1; until it lands, use a stub copied from the prototype's `PARTNER_BRANCHES` as `{name:'stub', parish}` rows).
- Produces:
  - `type Publication = { publishedAt: number; k: number; weights: Weights; islandTotal: number|null; parishes: ParishRow[] }`
  - `publish(db): Publication`: computes from **all** needs and inserts a row.
  - `latestPublication(db): Publication | null`
  - `branchesByParish(): Record<string, number>` (counts from partners.json; parishes with none get 0).
  - `POST /api/publish` returns `{ publishedAt }`.

`/map` is a server component with `export const dynamic = 'force-dynamic'`. It reads only `latestPublication`; **it never imports `allNeeds`**.
- Header: "Last published <time>", a `PublishButton`, a "Synthetic + live demo" badge, and the note "In production this publishes weekly, so no single message can be spotted."
- Weights panel: read-only, labelled "DBJ policy, not set by AI".
- Table: the prototype's `renderMap` columns, with "Deployment gap" replaced by "Need per partner branch (proxy)" and the reach-data column dropped. Hidden rows read "Not shown: fewer than 5, or held back so a smaller count can't be worked out". `title=` sources go on each numeric cell.

- [ ] **Step 1: Failing tests.**

```ts
test('hidden parishes in a publication carry no counts', () => { /* seed 3 recs in Portland; publish; Portland row keys = ['parish','branches','shown'] */ });
test('map only changes on publish', () => { const p1 = publish(db); insertNeed(db, marcia); expect(latestPublication(db)).toEqual(p1); });
test('publishing twice with no new records gives identical figures', () => { /* parishes deep-equal */ });
```
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement.** Uncomment the publish line in `scripts/seed.ts`. **Step 4: Run.** PASS.
- [ ] **Step 5: Slice 1 check.** Run `npm run seed`, then open `/map`: the six Melissa parishes are shown. Do Marcia via `/intake`. `/map` is unchanged. Click **Publish now**: St. Elizabeth's count goes up by 1.
- [ ] **Step 6: Commit** `git commit -am "feat: publish job and /map table (slice 1)"`

---

### Task 7: Programme + partner reply to the owner (Dev A)

**Files:** Create `lib/programmes.ts`, `lib/programmes.test.ts`; Modify `lib/intake.ts` (final reply)

**Interfaces:**
- Consumes: `data/programmes.json` (N1), `data/partners.json` (N1), `NeedRecord`.
- Produces:
  - `matchProgrammes(r: NeedRecord): Programme[]`: returns at most 3, in file order, keeping each programme whose every `match` condition holds. `match` keys: `hurricane_impact?: boolean`, `has_collateral?: boolean`, `sectors?: string[]`.
  - `nearestPartner(parish: string): Partner | null`: the first partner listed in that parish.
  - `closingMessage(claudeReply: string, r: NeedRecord): string`: the Claude reply, then a bulleted list of programme names and purposes, then "Nearest partner: <name> (<parish>)" or "Ask at any DBJ partner bank or MFI", then the exact line **"You may be eligible — confirm with the institution."**
- In `handleMessage`, when a record is saved, `reply = closingMessage(…)`.

- [ ] **Step 1: Failing tests.** Marcia (hurricane, no collateral, Food & bakery) gets a recovery facility and the partial guarantee, and the length is at most 3. Every closing message contains "confirm with the institution". A parish with no partner gets the "any DBJ partner" line. The closing message never contains "approved" or "you will receive".
- [ ] **Step 2–4:** FAIL → implement → PASS.
- [ ] **Step 5: Commit** `git commit -am "feat: programme suggestions and nearest partner in reply"`

---

### Task 8: Leaflet choropleth (Dev B)

**Files:** Create `app/map/ParishMap.tsx`, `lib/regions.test.ts`; Modify `app/map/page.tsx`

**Interfaces:**
- Consumes: `Publication` (T6), `data/regions.geojson` (N2; each feature has `properties.parish` ∈ `PARISHES`).
- Produces: `<ParishMap parishes={ParishRow[]} geojson={FeatureCollection} />`, loaded with `next/dynamic({ ssr:false })`, plus `import 'leaflet/dist/leaflet.css'`.

- Fill: `score` in 5 bins on one sequential palette (follow the `dataviz` skill for colours). Hidden rows **and** empty parishes get the same grey with no tooltip numbers.
- Click a parish to select its row in the side panel: n, ≈ value, recovery reach gap + suppressed breakdown, top 3 blockers with `GAP_LEVERS`, sectors + "Other sectors combined", need per branch (proxy).
- Legend: "Deployment priority score (proxy: need vs. partner reach)".
- Keep the T6 table below the map.

- [ ] **Step 1: Failing test** (`lib/regions.test.ts`, Review Focus 5): the geojson has 14 features, and the set of `properties.parish` equals the set of `PARISHES`.
- [ ] **Step 2: Run.** FAIL until N2 lands with normalised names. If it fails, fix the **data** (rename the properties) rather than the code.
- [ ] **Step 3: Implement** `ParishMap`. **Step 4: Run** the tests, and check visually: St. Elizabeth is coloured, and a hidden parish is grey.
- [ ] **Step 5: Commit** `git commit -am "feat: parish choropleth (slice 2)"`

---

### Task 9: WhatsApp Cloud API webhook (Dev A)

Meta WhatsApp Cloud API with the developer **test number** (team ruling 2026-12-02: no Twilio; ADR 0004 amended). No SDK. Use `fetch` to the Graph API.

**Files:** Create `lib/whatsapp.ts`, `lib/whatsapp.test.ts`, `app/api/whatsapp/route.ts`

**Interfaces:**
- Consumes: `handleMessage` (T3, T7).
- Env (`.env.local`): `WHATSAPP_TOKEN` (access token), `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN` (any string we choose), `WHATSAPP_GRAPH_VERSION` (copy the version shown in the Meta app dashboard, e.g. `v23.0`).
- Produces:
  - `validMetaSignature(appSecret: string, rawBody: string, header: string | null): boolean`. The header has the form `sha256=<hex>`. Compute HMAC-SHA256 over the **raw** body bytes and compare with `crypto.timingSafeEqual`, checking lengths first.
  - `extractTextMessages(payload: unknown): { from: string; text: string | null; id: string }[]`. Walks `entry[].changes[].value.messages[]`. `text` is `msg.text.body` for `type === 'text'`, otherwise `null`. Status-only payloads give `[]`.
  - `sendWhatsAppText(to: string, body: string): Promise<void>`. POSTs to `https://graph.facebook.com/${WHATSAPP_GRAPH_VERSION}/${WHATSAPP_PHONE_NUMBER_ID}/messages` with `Authorization: Bearer ${WHATSAPP_TOKEN}` and the body `{ messaging_product:'whatsapp', to, type:'text', text:{ body } }`. A non-2xx response logs the status only, never the body or the number.
  - `GET /api/whatsapp`: if `hub.mode === 'subscribe'` and `hub.verify_token === WHATSAPP_VERIFY_TOKEN`, return `hub.challenge` as text/plain with status 200. Otherwise return 403.
  - `POST /api/whatsapp`: read `await req.text()`. A bad signature gets **403** and no Claude call. Otherwise, for each extracted message, start the reply without awaiting it: a non-text message (e.g. a voice note) gets "Voice notes aren't supported yet — please type your message."; text goes to `handleMessage(from, text)` and then `sendWhatsAppText(from, reply)`. Return 200 immediately; Meta retries slow webhooks. `// ponytail: fire-and-forget is fine on a long-lived local next dev; needs a queue on serverless.`
  - Deduplicate on message `id` with an in-memory `Set` (Meta redelivers).
- `from` is used **only** as the in-memory session key and as the reply address. It is never logged or stored (0006).

- [ ] **Step 1: Failing tests.** A signature computed with a known secret over a raw body validates. A one-byte change to the body fails, as do a missing header and a header without the `sha256=` prefix. `extractTextMessages` handles a sample text payload, a voice-note payload (text null) and a status-only payload (`[]`). `GET` with the right verify token echoes the challenge, and with a wrong token returns 403. `POST` with a bad signature returns 403 and `handleMessage` is not called. A duplicate message id is handled once. Mock `fetch` and `handleMessage`.
- [ ] **Step 2–4:** FAIL → implement → PASS.
- [ ] **Step 5: Manual (the human does the Meta dashboard setup).**
  - Meta for Developers: create a Business app, add WhatsApp, and note the test number's phone-number ID and the temporary token. Add the demo phone as a recipient. Copy the app secret.
  - Run `cloudflared tunnel --url http://localhost:3000`.
  - In WhatsApp → Configuration, set the callback URL to `<tunnel>/api/whatsapp` with our verify token, and subscribe to `messages`.
  - Send Marcia's lines from the demo phone. Expected: replies arrive and one row is saved.
  - `grep -rE "\+?1?876[0-9]{7}" data/ .next/` finds nothing.
- [ ] **Step 6: Commit** `git commit -am "feat: WhatsApp Cloud API webhook with signature validation"`

---

### Task 10: Deployment brief (Dev B)

**Files:** Create `lib/brief.ts`, `lib/brief.test.ts`, `app/api/brief/route.ts`; Modify `app/map/page.tsx` (a "Write deployment brief" button and panel)

**Interfaces:**
- Consumes: `Publication` (T6), `GAP_LABELS`, `GAP_LEVERS` (T2), `BRIEF_SYSTEM` (T3 prompts file).
- Produces:
  - `flatMetrics(pub: Publication): Record<string, number|string>`: keys look like `"St. Elizabeth.gapShares.collateral"`, `"St. Elizabeth.recoveryReachGap"`, `"St. Elizabeth.needPerBranchJmd"` and `"island.total"`. Only shown rows and non-null values are included.
  - `BriefSchema = z.object({ paragraphs: z.array(z.object({ text: z.string(), metric_ids: z.array(z.string()).min(1) })).min(1).max(5) })`
  - `validateBrief(b, metrics): string[]` returns the problems found: an unknown metric id, a match on `/under[- ]?(used|utili[sz]ed)/i`, or a paragraph with no metric ids.
  - `generateBrief(pub): Promise<{ paragraphs: {text, metrics: {id, value}[]}[] } | { error: string }>`. It calls Claude with `model:'claude-sonnet-5-5'`, `max_tokens:4000`, `output_config:{ effort:'medium', format: zodOutputFormat(BriefSchema) }`, and a user content of `JSON.stringify({ metrics: flatMetrics(pub), levers: GAP_LEVERS, weights: pub.weights, note: 'Need per branch is a proxy: partner presence, not uptake. Uptake is unknown.' })`. It retries once on refusal, a null parse or validation problems, and otherwise returns `{ error }`.
  - `POST /api/brief` takes no body and briefs the **latest publication**.

`BRIEF_SYSTEM`: You are writing for DBJ analysts. Use only the metrics given. Every paragraph cites metric ids. Say "proxy" whenever you use need per branch. Never claim a programme is under-used, because uptake is unknown. Pair each gap with its lever. Don't recommend individual applicants. Weights are DBJ policy. At most 5 short paragraphs.

The UI renders each paragraph with chips (`id → value`) under it, with a title noting "Claude-written; advisory".

- [ ] **Step 1: Failing tests.** `flatMetrics` omits hidden parishes entirely. `validateBrief` flags "under-used", "underutilized" and an unknown id, and passes a clean brief. `generateBrief` (SDK mocked) returns `{error}` after two invalid briefs.
- [ ] **Step 2–4:** FAIL → implement → PASS.
- [ ] **Step 5: Manual.** After seed and publish, the brief mentions St. Elizabeth's recovery reach gap and its collateral share with the guarantee lever, and every chip value matches the table.
- [ ] **Step 6: Commit** `git commit -am "feat: metric-cited deployment brief (slice 3)"`

---

### Non-dev tasks (N1–N4)

Each one is a file with a check that a dev runs in under a minute.

- **N1 (by 12:15): `data/partners.json` + `data/programmes.json`**, from DBJ's public site and approved-institution list (0005).
  - `partners.json`: `[{ "name", "type": "bank"|"mfi", "parish" }]`, with `parish` spelled exactly as in `PARISHES`.
  - `programmes.json`: `[{ "id", "name", "purpose", "channel", "match": {…}, "source": "From DBJ public info — illustrative" }]`, 5–8 entries. Must include a Melissa recovery facility (`match: {hurricane_impact:true}`), the partial credit guarantee up to 80% (`{has_collateral:false}`) and ORBIT, collateral-free up to J$30M for priority sectors (`{has_collateral:false, sectors:[…]}`).
  - **Check:** a dev runs `node -e "JSON.parse(require('fs').readFileSync('data/partners.json'))"` and the T6 test suite.
- **N2 (by 13:00): `data/regions.geojson`**, open-data parish boundaries, simplified to under 1 MB (mapshaper.org). Rename the name property to `parish` with the `PARISHES` spelling. **Check:** the T8 `regions.test.ts`.
- **N3 (by 13:00): copy in `lib/prompts.ts`.**
  - `CONSENT_MESSAGE` (one or two lines): what we keep (no name or number, only parish, business type and needs), that it is advisory and no money moves, and "reply STOP to cancel".
  - `APOLOGY`.
  - Three Patois example exchanges to add to `INTAKE_SYSTEM`.
  - **Check:** T3 tests still pass.
- **N4 (by 14:30): `docs/demo-script.md` and slides.**
  - Marcia's exact 3–4 messages, with no real names or numbers.
  - The 2-minute narration from 0002, including "in production this publishes weekly, so no single message can be spotted". **Never** say "under-used".
  - The 4 open questions for DBJ (README).
  - A backup plan: if WhatsApp fails, switch to `/intake`.

---

### Task 11: Rehearsal and reset (everyone, 15:15)

- [ ] Run `npm test`. Expected: all pass.
- [ ] Run `npm run seed` and confirm `/map` shows the Melissa parishes.
- [ ] Do 2 full run-throughs of `docs/demo-script.md`: once on WhatsApp, once on `/intake`. Time each one; each should be ≤ 2 min.
- [ ] Privacy check: `sqlite3 data/app.db '.schema needs'` has no text column other than the enum and JSON enum-array columns. Grep the server log for Marcia's message text and expect no hits.
- [ ] Run `npm run seed` right before going on stage. Keep the tunnel and `next dev` running, with the laptop on power.
- [ ] Commit any copy fixes. `git log` should show one commit per task.
