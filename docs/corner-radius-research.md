# Corner radius — research notes (v1)

## Why it matters
Commercial SHS/RHS have rounded corners. The cross-section area — and therefore the weight — is

```
A = 2T(B + H − 2T) − (4 − π)(Ro² − Ri²)
```

Assuming sharp corners overestimates weight (e.g. RHS 150×100×8: about 5.9 % heavier).

## Values used in v1

| Process / standard | Wall thickness | Ro (calc.) | Ri (calc.) | Permitted Ro range | Status in v1 |
|---|---|---|---|---|---|
| Cold-formed, EN 10219-2 | T ≤ 6 mm | 2.0T | 1.0T | 1.6T – 2.4T | Standard value. Checked by reproducing published mass SHS 100×100×5 = 14.41 kg/m |
| Cold-formed, EN 10219-2 | 6 < T ≤ 10 mm | 2.5T | 1.5T | 2.0T – 3.0T | Standard value. Not checked against a published mass in v1 |
| Cold-formed, EN 10219-2 | T > 10 mm | 3.0T | 2.0T | 2.4T – 3.6T | Standard value. Not checked against a published mass in v1 |
| Hot-finished, EN 10210-2 | all | 1.5T | 1.0T | not included | Confirmed in Tata Steel / SCI "Blue Book" Table 3.1. Reproduces published mass SHS 100×100×5 = 14.70 kg/m |

## What was and was not verified (honest status)
- The EN 10219-2 / EN 10210-2 texts are paywalled. They were **not** read directly.
- Hot-finished values: a web search found them in the Tata Steel Blue Book appendix, Table 3.1
  ("Corner radii for calculation of section properties, hot finished hollow section"). The page itself
  could not be fetched from this environment because the network blocks it.
- Cold-formed values: these are the widely used EN 10219-2 calculation values. A web search did **not**
  find a page quoting the exact table. One secondary source confirmed tolerance ranges of the form
  "1.6T–2.4T". An independent reviewer confirmed the values, and both reference masses are reproduced exactly.
  **Action for phase 2:** confirm against the EN 10219-2:2019 text or a manufacturer catalogue.
- The Eurocode 3 (EN 1993-1-3) corner rules use the *internal* radius. The product standards use the
  *external* radius. Do not mix them.
- Hot-finished tolerance range on Ro: not included, because it was not verified.

## Differences between standards and manufacturers (known in general terms)
- Cold-formed tubes have larger radii than hot-finished tubes of the same size. So a cold-formed tube is
  slightly lighter than a hot-finished one (100×100×5: 14.41 vs 14.70 kg/m, −2 %).
- Mills may roll radii anywhere inside the permitted range. The app shows the weight range across that
  range for cold-formed sections, so the user can see the sensitivity.
- Thin-wall commercial tubes (T < 2 mm, non-structural, often to EN 10305-5 / local standards) can have
  much tighter radii. These are **not covered** by the v1 rules. Use the manual override.

## Phase 2 plan
1. Obtain EN 10219-2:2019 and EN 10210-2:2019 tables. Record the edition, table and page in `js/radius-data.js` (`SOURCES`).
2. Add manufacturer records to `MANUFACTURER_RADII` (each record needs a catalogue title, edition, page and URL).
   Candidates: Tata Steel (Celsius / Hybox), Marcegaglia, SSAB, voestalpine Krems, and regional mills the user buys from.
3. Build a validation table of ≥ 60 published kg/m values from ≥ 2 catalogues and add it to the tests (tolerance ≤ 1 %).

## Search references
- EN 10219-2 catalogue page: https://standards.iteh.ai/catalog/standards/cen/001afdad-322a-4801-91bd-e0b3ce5bed12/en-10219-2-1997
- EN 10210-2:2019 catalogue page: https://standards.iteh.ai/catalog/standards/cen/7f06ebee-2a61-4278-a970-6bf6ad05e1ab/en-10210-2-2019
- Tata Steel Blue Book, general notes / appendix: https://tatasteeleurope.com/construction/products/tube/structural-hollow-sections/blue-book/appendix
- NSC technical digest (internal vs external radius): https://www.newsteelconstruction.com/wp/wp-content/uploads/digi/NSC1802digi/page_29.html
