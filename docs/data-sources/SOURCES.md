# Sources (accessed 2026-12-02)
Note: dbj.gov.jm does not resolve; DBJ's real site is dbankjm.com.

- https://dbankjm.com/cef/ — CEF: 80% general / 90% small / 80% start-up guarantee. CONFIRMED.
- https://dbankjm.com/m5-recovery/ — M5 windows, J$50M, 8%, up to 80% collateral support. CONFIRMED (partner names not listed on page).
- https://jis.gov.jm/dbj-launches-10-billion-business-recovery-programme/ — M5 J$10B. CONFIRMED.
- https://jis.gov.jm/dbj-unveils-2b-orbit-loan-facility-to-boost-msmes-in-key-growth-sectors/ — ORBIT J$30M collateral-free, sectors (manufacturing, agro-processing, health, creative), lenders JN/JMMB/NCB/First Global. CONFIRMED (one source). ORBIT `sectors` mapping to the six app sectors (Food & bakery, Farming & fishing) is BEST-EFFORT.
- https://dbankjm.com/loans/ — on-lending terms (90% MSMEs), Agribiz named. Agribiz purpose text BEST-EFFORT (page gave no details; JIS agri programme https://jis.gov.jm/dbj-launches-1-billion-loan-programme-for-agriculture-sector/ seen in search only).
- https://www.jamaicaobserver.com/business/ready-to-roll-mfis-dbj-now-offering-entertainment-loans-with-refreshed-terms/ — DBJ MFI/AFI names (2022). Access confirmed as DBJ MFI.
- https://boj.org.jm/?p=30705 — BoJ licensed microcredit list; Access (Half-Way-Tree Rd) and Dolla (Barbican Rd), both St. Andrew head offices. CONFIRMED location.
- https://our.today/dolla-gets-dbjs-micro-finance-accreditation — Dolla accredited (search snippet only).
- Banks (NCB, JN, JMMB, First Global): confirmed as DBJ lenders via ORBIT article. Sagicor, CIBC, Scotiabank: from 2016 Gleaner list (search snippet, dated; https://past.jamaica-gleaner.com/article/news/20161101/how-access-dbj-loan-and-guarantee).
- Bank head-office parishes (all 7 banks) are from general knowledge, NOT verified: BEST-EFFORT.
- Geography: geoBoundaries JAM ADM1 (OSM/Wambacher, CC BY-SA 2.0), https://www.geoboundaries.org/api/current/gbOpen/JAM/ADM1/. Coordinates rounded to 4 dp.

Not covered: branch-level parishes (no branch locator fetched; JN branches page timed out). Partners are head-office rows only.

## Branch rows (added, accessed 2026-12-02)
- https://boj.org.jm/core-functions/financial-system/deposit-taking-institutions/institution-branches/ — BoJ branch list: NCB, JN Bank, Sagicor, JMMB, CIBC Caribbean, First Global branches (town/parish). NCB "Morant Bay" shown there as St. James (apparent typo); used St. Thomas per Scotiabank/JN pages.
- https://jm.scotiabank.com/about-scotiabank/connect-with-scotiabank/branch-locations.html — Scotiabank branch list; its "Kingston" labels for Half Way Tree/Liguanea/New Kingston mapped to St. Andrew by geography.
- https://www.jamaicaobserver.com/business/ready-to-roll-mfis-dbj-now-offering-entertainment-loans-with-refreshed-terms/ — MFI names (no MFI branch rows added; no branch list fetched).
- Branch rows are a subset (not exhaustive) of the sources above. NCB PDF and jncb.com/Locations returned 404.

## Commerce damage per parish (added 2026-12-02)
- `data/eclac-commerce-damage.json`: ECLAC/IDB/World Bank/PAHO, *Assessment of the Effects and Impacts of Hurricane Melissa in Jamaica* (2026), Table X-4. https://repositorio.cepal.org/server/api/core/bitstreams/b266a777-94e3-47df-ae95-6ab5d346f778/content. Public aggregate data. Shown on /map as context; since 2026-12-02 also (a) the fourth part of the priority score (`weights.damage`, using % of commercial stock destroyed) and (b) the shape of the synthetic demo data (`lib/synthetic.ts`: report volume follows J$ damage, hit rate follows % destroyed). See docs/research/2026-12-02-hurricane-melissa-data-sources.md.
- `melissaHit` in `data/config.json` = STATIN's 7 most-affected parishes (St. Ann added), https://statinja.gov.jm/hurricaneMelissa.aspx.
