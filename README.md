# BAGERAS — 100 customer simulation

A simulated review of the BAGERAS handbag store ([bageras-u5vab7.freebuff.site](https://bageras-u5vab7.freebuff.site)).
100 virtual customers visited the live site in a real browser and decided BUY, MAYBE or NO BUY.

**Report (open on any device):** https://andi012-wq.github.io/bageras-customer-simulation/

## Results

| Decision | Customers |
|---|---|
| BUY | 23 |
| MAYBE | 38 |
| NO BUY | 39 |

Purchase interest (BUY + MAYBE): 61%.

Category scores (1-10): speed 9.8, photography 8.7, navigation 8.7, mobile 8.6,
presentation 8.0, descriptions 8.0, design 7.9, checkout 6.0, prices 5.7, trust 5.2.

## Files

| File | What it is |
|---|---|
| `index.html` | The report. Same file as `customer_report.html`. Self-contained: no external scripts, fonts or images. |
| `customer_report.html` | The report with its original name. |
| `customer_simulations.json` | 100 customer profiles, their scores, decisions and feedback, plus the method and limits. |
| `customer_feedback.csv` | The same 100 rows as a spreadsheet (25 columns). |
| `improvement_priorities.md` | The ranked improvements and the cost of doing nothing. |
| `sim/personas.mjs` | The 100 personas. Deterministic: a fixed seed gives the same 100 people. |
| `sim/run-simulation.mjs` | The browser runner (Playwright + Chrome). Writes `sim/raw-visits.json`. |
| `sim/score.mjs` | The fixed scoring rules and the decision rule. Writes `sim/scored.json`. |
| `sim/make-reports.mjs` | Builds the four deliverable files. |
| `sim/audit-detail.mjs` | Read-only pass over all 12 product pages. |
| `sim/audit-checkout.mjs` | Adds one item, opens checkout, reads the totals. Submits nothing. |
| `sim/raw-visits.json` | Raw measurements and page text from the 100 visits. |
| `sim/verify-published.mjs` | Loads the live GitHub Pages report at 390x844 and 1440x900. Checks cards, tables, the chart, console errors, failed requests and side scroll. |

## How it was run

1. `node sim/run-simulation.mjs` — 100 visits to the live site, 55 on an iPhone 13 viewport and
   45 on 1366x768. Homepage, collection, 1-3 product pages, shipping, returns, about and contact,
   and the checkout view. No form was submitted.
2. `node sim/score.mjs` — scores 11 categories from the measured page facts and the persona traits.
3. `node sim/make-reports.mjs` — writes the JSON, HTML, CSV and Markdown files.
4. `node sim/audit-detail.mjs` and `node sim/audit-checkout.mjs` — content and checkout checks.

Needs Node.js, Playwright and Google Chrome (`channel: 'chrome'`).

## Limits

These are simulated customers, not real visitors. The 61% is not a conversion rate and must not be
compared with real analytics. No order was placed, no form submitted, no message sent and no real
personal data used. The 100 visits viewed the checkout with an empty bag; the checkout score comes
from the separate one-item audit. Motion and hover states were not judged by eye.

The live store was not changed by this work.
