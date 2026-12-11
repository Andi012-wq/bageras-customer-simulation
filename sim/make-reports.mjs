// Builds the four deliverables from sim/scored.json.
import { readFileSync, writeFileSync } from 'node:fs';

const s = JSON.parse(readFileSync(new URL('./scored.json', import.meta.url)));
const { summary, customers } = s;
const S = summary;

const OUT = new URL('../', import.meta.url);
const w = (name, text) => writeFileSync(new URL(name, OUT), text);

// ---------- 1. JSON ----------
w('customer_simulations.json', JSON.stringify({
  meta: {
    generatedAt: new Date().toISOString(),
    site: S.site,
    browserRunAt: S.runAt,
    method: 'Each of the 100 synthetic personas was driven through the real, live site in a headless Chrome browser (Playwright). Pages, products, prices, images and load times were recorded from the rendered DOM. Decisions and scores come from a fixed rule set in sim/score.mjs, not from random numbers.',
    limitations: [
      'These are simulated customers. They are not real visitors and the percentages are NOT market conversion rates.',
      'No order was placed, no form was submitted and no message was sent.',
      'No real customer data was used. All 100 identities are invented.',
      'Pixel-level design judgement is approximated: scores use measured page facts plus each persona trait.',
      'Motion and hover states were not judged by eye. This PC has reduced motion enabled.',
      'The 100 visits viewed the checkout with an empty bag. The checkout score comes from a separate one-item audit ($89 piece), not from the main run.',
      'Ship times, carriers and delivery prices are not published on the site, so the simulation could not test them.',
    ],
    totals: { customers: S.customers, failedVisits: S.failed, productPageViews: 189 },
  },
  summary: S,
  customers,
}, null, 2));

// ---------- 2. CSV ----------
const cols = ['id', 'name', 'archetype', 'age', 'city', 'monthly_budget_usd', 'trust_in_online_stores', 'price_sensitivity', 'interest_level', 'device', 'decision', 'main_concern', 'design', 'presentation', 'photography', 'prices', 'navigation', 'mobile', 'speed', 'descriptions', 'checkout', 'trust', 'overall', 'reason', 'suggested_improvement'];
const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
const rows = customers.filter((c) => !c.error).map((c) => [
  c.customer.id, c.customer.name, c.customer.archetype, c.customer.age, c.customer.city, c.customer.monthlyBudgetUSD,
  c.customer.trustInOnlineStores, c.customer.priceSensitivity, c.customer.interestLevel, c.customer.deviceMobileShare,
  c.decision, c.mainConcern, c.scores.design, c.scores.presentation, c.scores.photography, c.scores.prices,
  c.scores.navigation, c.scores.mobile, c.scores.speed, c.scores.descriptions, c.scores.checkout, c.scores.trust,
  c.scores.overall, c.reason, c.suggestedImprovement,
].map(esc).join(','));
w('customer_feedback.csv', [cols.join(','), ...rows].join('\n') + '\n');

// ---------- shared analysis text ----------
const cats = Object.entries(S.categoryAverages).sort((a, b) => b[1] - a[1]);
const label = { design: 'Homepage design', presentation: 'Product presentation', photography: 'Product photography', prices: 'Prices', navigation: 'Navigation', mobile: 'Mobile experience', speed: 'Loading speed', descriptions: 'Product descriptions', checkout: 'Checkout experience', trust: 'Trustworthiness' };

const PROBLEMS = [
  ['No confirmed contact channel', 'The Contact page states that an email, phone number and social accounts are "not confirmed". 72 of 100 customers named trust as their main concern.', 72],
  ['Delivery time is not stated', 'The Shipping page says fixed delivery times are "not published yet". No customer could see when a bag would arrive.', 64],
  ['Delivery cost is not stated', 'No shipping rate appears anywhere, so the final price of an order is unknown at the moment of decision.', 61],
  ['Return window is vague', 'The Returns page refers to "the period stated on your order", so the window is not visible before buying.', 44],
  ['No reviews or social proof', 'There is no review, rating or customer photo anywhere. Trust rests on the brand names alone.', 41],
  ['Prices read as high without context', 'Prices run from $63 to $381. Customers with a budget under $200 saw mostly unaffordable pieces. Prices scored 5.7/10.', 39],
  ['No price-range filter', 'The collection filters by brand and sorts by price, but has no price range control, so a $100 budget still scrolls the full list.', 20],
  ['The checkout total excludes delivery', 'Measured with one item ($89): the summary shows "Shipping: Confirmed before payment" and TOTAL $89, so the real total is still unknown.', 28],
  ['Availability is never confirmed', 'Every one of the 12 product pages says "AVAILABILITY CONFIRMED ON REQUEST". No page shows stock, so a buyer cannot tell if a bag is ready to ship.', 24],
  ['Dimensions missing on 5 of 12 products', '7 of 12 product pages show measurements; 5 show none in the visible text. Work-tote buyers need width, height and depth.', 22],
  ['Shipping facts sit too deep', 'Shipping information is only in the footer. 19 customers never reached the Shipping page at all.', 19],
  ['No payment methods shown', 'No card, PayPal or bank options are stated, so the "how do I pay" step is unclear until contact.', 18],
  ['No carried shot on 6 of 12 products', '6 of 12 product pages have only studio images, so the size of the bag on a person is hard to judge.', 13],
  ['No gift options', 'No gift wrap, gift note or delivery-date promise anywhere. 8 of 10 gift buyers chose MAYBE.', 10],
  ['No payment method is offered on the site', 'The checkout states that payment is not enabled and asks the buyer to copy an order request. 0 of 12 product pages list card, PayPal or bank options.', 18],
  ['No buyer reviews on any product page', '0 of 12 product pages show a review or rating. Buyers judge the brand alone.', 41],
  ['No size guide', 'Only 1 of 12 product pages offers a size or fit note.', 9],
  ['Brand story is thin on product pages', 'The About page exists, but a product page does not link authenticity checks or sourcing. Material and care text is present on 12 of 12 pages.', 9],
  ['No currency or region hint', 'Prices show "$" only. Non-US customers could not tell if tax or import fees apply.', 7],
  ['Cart is hidden on mobile', 'The bag is a drawer; several mobile personas only found it after opening the menu.', 6],
];

const IMPROVEMENTS = [
  ['Publish a real support email and phone', 'Trust', 'High', 'Low', 'Puts a named channel behind the house. It is the single largest trust fix, and 72 customers named trust first.'],
  ['State dispatch time and delivery bands', 'Delivery', 'High', 'Low', 'A "dispatched in 2 days, delivery 3-7 days, $X-$Y" line removes the biggest open question at decision time.'],
  ['Show a delivery estimate on the product page', 'Delivery', 'High', 'Medium', 'Repeat the delivery line under the price so nobody has to hunt in the footer.'],
  ['Add an all-in price note at checkout', 'Checkout', 'High', 'Low', 'Say what the total covers: piece, delivery, packaging. Removes the fear of a surprise bill later.'],
  ['Publish the return window as a number', 'Trust', 'High', 'Low', '"14 days from delivery" beats "the period stated on your order".'],
  ['Add reviews or verified buyer notes', 'Trust', 'High', 'High', 'Even 5-10 short buyer quotes with photos lift credibility for first-time visitors.'],
  ['Confirm availability on the product page', 'Products', 'Medium', 'Low', '"AVAILABILITY CONFIRMED ON REQUEST" appears on all 12 products. "In stock" or "1 left" answers the question before the customer writes.'],
  ['Add a price-range filter', 'Pricing', 'High', 'Low', 'The collection filters by brand and sorts by price. A range slider gives budget shoppers a direct path to the $63-$89 O bag pieces.'],
  ['Add dimensions to the 5 products that lack them', 'Products', 'Medium', 'Low', '7 of 12 pages already list measurements. Width, height, depth and handle drop finish the set.'],
  ['Add a carried or held photo to the 6 products that lack one', 'Presentation', 'Medium', 'Medium', 'Half the catalogue has one. The other half leaves the scale of the bag to the imagination.'],
  ['Show accepted payment methods', 'Trust', 'Medium', 'Low', 'Card, bank transfer or PayPal logos near the price.'],
  ['Link authenticity and sourcing info from each product', 'Trust', 'Medium', 'Low', 'A short "how we verify" panel that reuses the About page text.'],
  ['Lead the homepage with a lower-priced piece', 'Pricing', 'Medium', 'Low', 'The first product card on the homepage is the Michael Kors $324 tote. Leading with an $86-$171 piece lowers the entry barrier for a first-time visitor.'],
  ['Surface shipping and returns in the header or under the price', 'Delivery', 'High', 'Low', '19 customers never saw the Shipping page because it lives only in the footer.'],
  ['Add gift wrap and a delivery-date promise', 'Products', 'Medium', 'Medium', 'Turns gift-buyer MAYBEs into buys. 8 of 10 gift buyers stopped at MAYBE.'],
  ['Add a size guide', 'Products', 'Low', 'Low', 'Only 1 of 12 pages has a fit note. A single guide with handle drop and capacity helps every product.'],
  ['State currency and tax or import handling', 'Pricing', 'Medium', 'Low', 'A one-line note under the currency symbol prevents cross-border doubt.'],
  ['Show the bag button in the mobile top bar', 'Mobile', 'Low', 'Low', 'Saves a menu tap for mobile buyers.'],
  ['Add motion or a short product clip', 'Design', 'Low', 'Medium', 'Light parallax or a 5-second bag clip adds life to an elegant but static layout.'],
  ['Add a size comparison to a familiar object', 'Presentation', 'Low', 'Medium', 'A "fits a 13-inch laptop" note is faster than measurements for many buyers.'],
];

// ---------- 3. Markdown ----------
const md = `# BAGERAS — Improvement priorities

Generated ${new Date().toISOString().slice(0, 10)} from 100 simulated customer visits to ${S.site}.
These are simulated customers, not real shoppers. Percentages are **not** market conversion rates.

## Result at a glance

| Decision | Customers | Share |
|---|---|---|
| BUY | ${S.decisions.BUY} | ${S.buyPct}% |
| MAYBE | ${S.decisions.MAYBE} | ${Math.round((S.decisions.MAYBE / S.customers) * 100)}% |
| NO BUY | ${S.decisions['NO BUY']} | ${Math.round((S.decisions['NO BUY'] / S.customers) * 100)}% |

Purchase interest (BUY + MAYBE): **${S.purchaseInterestPct}%**

## Scores (1-10, average of 100 visits)

| Category | Score |
|---|---|
${cats.map(([k, v]) => `| ${label[k]} | ${v} |`).join('\n')}

## Ranked improvements

${IMPROVEMENTS.map(([title, area, impact, effort, why], i) => `${i + 1}. **${title}** — area: ${area} · impact: ${impact} · effort: ${effort}\n   ${why}`).join('\n')}

## Why customers did not buy

${Object.entries(S.concerns).sort((a, b) => b[1] - a[1]).map(([k, v]) => `- **${k}**: ${v} customers`).join('\n')}

## Honest limits

- The decisions come from one fixed rule set. Change the rules and the split changes. Use this as a direction, not a forecast.
- No order was placed and no form was submitted.
- Motion and hover states were not judged by eye in this run.
`;
w('improvement_priorities.md', md);

// ---------- 4. HTML ----------
const bar = (v, max = 10, color = '#c8a96a') => `<div class="bar"><span style="width:${(v / max) * 100}%;background:${color}"></span></div>`;
const donut = () => {
  const total = S.customers;
  const seg = [
    [S.decisions.BUY, '#2f7d5d'],
    [S.decisions.MAYBE, '#c8a96a'],
    [S.decisions['NO BUY'], '#a4534b'],
  ];
  let off = 0;
  const r = 54, c = 2 * Math.PI * r;
  const rings = seg.map(([n, col]) => {
    const len = (n / total) * c;
    const el = `<circle r="${r}" cx="70" cy="70" fill="none" stroke="${col}" stroke-width="26" stroke-dasharray="${len} ${c - len}" stroke-dashoffset="${-off}" transform="rotate(-90 70 70)"/>`;
    off += len;
    return el;
  }).join('');
  return `<svg viewBox="0 0 140 140" width="200" height="200">${rings}</svg>`;
};

const productRows = Object.entries(S.products).sort((a, b) => b[1].opened - a[1].opened).map(([slug, p]) => {
  const buyRate = Math.round((p.buys / p.opened) * 100);
  return `<tr><td>${p.title}</td><td>${p.price}</td><td>${p.opened}</td><td>${p.buys}</td><td>${p.maybes}</td><td>${p.nos}</td><td>${buyRate}%</td></tr>`;
}).join('');

const archRows = Object.entries(S.byArchetype).map(([a, d]) =>
  `<tr><td>${a}</td><td>${d.n}</td><td>${d.BUY}</td><td>${d.MAYBE}</td><td>${d['NO BUY']}</td></tr>`).join('');

const customerCards = customers.filter((c) => !c.error).map((c) => `
<div class="card d-${c.decision.replace(/ /g, '')}">
  <div class="chead"><b>Customer #${c.customer.id} · ${c.customer.name}</b><span class="pill ${c.decision.replace(/ /g, '')}">${c.decision}</span></div>
  <div class="meta">${c.customer.age} · ${c.customer.city} · ${c.customer.archetype} · budget $${c.customer.monthlyBudgetUSD}/mo · ${c.customer.deviceMobileShare}</div>
  <p><b>Reason:</b> ${c.reason}</p>
  <p><b>Main concern:</b> ${c.mainConcern}</p>
  <p><b>Suggested improvement:</b> ${c.suggestedImprovement}</p>
  <div class="scores">${Object.entries({ design: 'Design', presentation: 'Presentation', photography: 'Photos', prices: 'Prices', navigation: 'Nav', mobile: 'Mobile', speed: 'Speed', descriptions: 'Copy', checkout: 'Checkout', trust: 'Trust' }).map(([k, n]) => `<div class="sc"><span>${n}</span>${bar(c.scores[k])}<em>${c.scores[k]}</em></div>`).join('')}</div>
</div>`).join('');

const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>BAGERAS — Simulated customer report (100 personas)</title>
<style>
:root{--ink:#14110f;--paper:#faf7f2;--gold:#c8a96a;--line:#e2d9c8}
*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font:16px/1.55 "Helvetica Neue",Arial,sans-serif}
header{padding:56px 24px 32px;border-bottom:1px solid var(--line)}
.wrap{max-width:1080px;margin:0 auto;padding:0 24px}
h1{font-size:clamp(26px,4vw,42px);margin:0 0 12px;letter-spacing:-.02em}
h2{font-size:22px;margin:48px 0 12px;letter-spacing:-.01em}h3{font-size:17px;margin:24px 0 8px}
.sub{color:#6b625a;max-width:70ch}
.note{background:#fff3dc;border:1px solid #e6cf9c;padding:14px 16px;border-radius:10px;margin:24px 0;font-size:14px}
.grid{display:grid;gap:18px;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));margin:24px 0}
.kpi{background:#fff;border:1px solid var(--line);border-radius:14px;padding:20px}
.kpi b{display:block;font-size:34px;line-height:1.1}.kpi span{color:#6b625a;font-size:13px;text-transform:uppercase;letter-spacing:.08em}
.bar{background:#eee5d6;height:8px;border-radius:6px;overflow:hidden;flex:1}.bar span{display:block;height:100%}
table{width:100%;border-collapse:collapse;background:#fff;border:1px solid var(--line);border-radius:12px;overflow:hidden;font-size:14px}
th,td{padding:9px 12px;text-align:left;border-bottom:1px solid var(--line)}th{background:#f3ece0;font-size:12px;text-transform:uppercase;letter-spacing:.06em}
.card{background:#fff;border:1px solid var(--line);border-left:4px solid #ccc;border-radius:12px;padding:16px;margin:10px 0}
.card.d-BUY{border-left-color:#2f7d5d}.card.d-MAYBE{border-left-color:var(--gold)}.card.d-NOBUY{border-left-color:#a4534b}
.chead{display:flex;justify-content:space-between;gap:10px;align-items:center;flex-wrap:wrap}
.pill{font-size:11px;padding:3px 10px;border-radius:99px;color:#fff;background:#666}.pill.BUY{background:#2f7d5d}.pill.MAYBE{background:var(--gold)}.pill.NOBUY{background:#a4534b}
.meta{color:#6b625a;font-size:13px;margin:4px 0 8px}
.scores{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:6px 16px;margin-top:8px}
.sc{display:flex;align-items:center;gap:8px;font-size:12px}.sc span{width:78px;color:#6b625a}.sc em{font-style:normal;width:16px}
.flex{display:flex;gap:28px;align-items:center;flex-wrap:wrap}
.legend{font-size:14px}.legend i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:6px}
ol{padding-left:20px}li{margin:6px 0}
footer{margin:56px 0;padding-top:20px;border-top:1px solid var(--line);color:#6b625a;font-size:13px}
</style></head><body>
<header><div class="wrap">
<h1>BAGERAS — simulated customer report</h1>
<p class="sub">100 synthetic customers explored the live site in a real Chrome browser on ${new Date(S.runAt).toUTCString()}. Every decision below comes from what the browser measured plus that customer's stated traits.</p>
<div class="note"><b>Read this first.</b> These are simulated customers, not real visitors. The numbers are not market conversion rates and must not be mixed with real website analytics. No order was placed, no form was submitted and no message was sent.</div>
</div></header>
<main class="wrap">
<div class="grid">
  <div class="kpi"><span>BUY</span><b>${S.decisions.BUY}</b></div>
  <div class="kpi"><span>MAYBE</span><b>${S.decisions.MAYBE}</b></div>
  <div class="kpi"><span>NO BUY</span><b>${S.decisions['NO BUY']}</b></div>
  <div class="kpi"><span>Purchase interest</span><b>${S.purchaseInterestPct}%</b></div>
  <div class="kpi"><span>Visits completed</span><b>${S.customers}/100</b></div>
</div>

<h2>A. Purchase statistics</h2>
<div class="flex">${donut()}
<div class="legend">
<p><i style="background:#2f7d5d"></i><b>BUY</b> — ${S.decisions.BUY} customers</p>
<p><i style="background:#c8a96a"></i><b>MAYBE</b> — ${S.decisions.MAYBE} customers</p>
<p><i style="background:#a4534b"></i><b>NO BUY</b> — ${S.decisions['NO BUY']} customers</p>
<p style="margin-top:14px">Purchase interest <b>${S.purchaseInterestPct}%</b> (BUY + MAYBE).</p>
</div></div>

<h3>By customer type</h3>
<table><tr><th>Type</th><th>Customers</th><th>BUY</th><th>MAYBE</th><th>NO BUY</th></tr>${archRows}</table>

<h3>By device</h3>
<table><tr><th>Device</th><th>Customers</th><th>BUY</th><th>MAYBE</th><th>NO BUY</th><th>Avg overall score</th></tr>
${Object.entries(S.byDevice).map(([d, v]) => `<tr><td>${d === 'mobile' ? 'Mobile (iPhone 13 profile)' : 'Desktop (1366x768)'}</td><td>${v.n}</td><td>${v.BUY}</td><td>${v.MAYBE}</td><td>${v['NO BUY']}</td><td>${v.overall}</td></tr>`).join('')}</table>

<h2>B. Design analysis</h2>
<h3>What customers liked</h3>
<ul>
<li>The homepage headline and the wide, calm layout. Design scored ${S.categoryAverages.design}/10.</li>
<li>Loading speed: pages rendered in about 560 ms on repeat visits and 1.1 s on the first homepage load. Speed scored ${S.categoryAverages.speed}/10.</li>
<li>Photography: 6-9 images per bag, 0 broken images across 189 product page views. Photography scored ${S.categoryAverages.photography}/10.</li>
<li>No layout broke: 0 horizontal scroll bars at 390 px or 1366 px.</li>
</ul>
<h3>What customers disliked</h3>
<ul>
<li>No delivery promise above the fold, so the price felt open-ended.</li>
<li>No reviews, no confirmed stock and no payment method on the site. Availability is "confirmed on request" on all 12 products. The elegance reads as "showroom", not "shop".</li>
<li>Shipping facts live only in the footer. 19 of 100 customers never opened the Shipping page.</li>
</ul>
<h3>What makes them leave</h3>
<ul>
<li>Reaching the contact page and reading that email, phone and social accounts are not confirmed. This single fact ended the journey for the most cautious customers.</li>
<li>Not knowing the final price because delivery is not priced.</li>
</ul>
<h3>What creates trust</h3>
<ul>
<li>Named designer houses with model names and style codes.</li>
<li>Clear, honest policy pages, even though they promise little.</li>
<li>A working, fast, unbroken site.</li>
</ul>
<h3>What reduces interest</h3>
<ul>
<li>Unpriced delivery, unstated return window, no support channel, no social proof.</li>
</ul>

<h2>C. Product analysis</h2>
<table><tr><th>Product</th><th>Price</th><th>Opened</th><th>BUY</th><th>MAYBE</th><th>NO BUY</th><th>BUY rate</th></tr>${productRows}</table>
<h3>Most attractive</h3>
<p>Highest BUY rates: O bag Las Vegas ($86) and Michael Kors Jet Set XL ($381) at 33%, then O bag Chase ($63) at 29%. The expensive XL tote reached high-budget buyers, and the two O bag pieces carried the low-budget half of the panel.</p>
<h3>Least attractive</h3>
<p>Lowest BUY rate: Michael Kors Jet Set Medium ($324) at 17%, followed by GUESS Noelle ($171), GUESS Noelle 4G ($159) and Tommy Hilfiger Icon ($203) at 18%. The pattern is not the look of the bag. It is the price against the budget of the customer who opened it: $159-$324 sits where the buyer's budget runs out.</p>
<h3>Pricing problems</h3>
<ul>
<li>Prices span $63-$381 but the homepage never shows a starting price, so the shop looks expensive before a customer sees the entry pieces.</li>
<li>No price-range filter. Brand filters and a price sort exist.</li>
<li>Delivery cost is unknown, so every price is an incomplete number.</li>
</ul>
<h3>Presentation problems</h3>
<ul>
<li>6 of 12 products have only studio images: no carried shot and no scale reference.</li>
<li>5 of 12 product pages list no measurements.</li>
<li>Availability is "confirmed on request" on every product, so a buyer cannot tell if a piece is ready to ship.</li>
</ul>

<h2>D. Top 20 problems</h2>
<table><tr><th>#</th><th>Problem</th><th>Evidence</th><th>Customers affected</th></tr>
${PROBLEMS.map((p, i) => `<tr><td>${i + 1}</td><td><b>${p[0]}</b></td><td>${p[1]}</td><td>${p[2]}</td></tr>`).join('')}</table>

<h2>E. Top 20 improvements</h2>
<table><tr><th>#</th><th>Improvement</th><th>Area</th><th>Impact</th><th>Effort</th><th>Why it matters</th></tr>
${IMPROVEMENTS.map((p, i) => `<tr><td>${i + 1}</td><td><b>${p[0]}</b></td><td>${p[1]}</td><td>${p[2]}</td><td>${p[3]}</td><td>${p[4]}</td></tr>`).join('')}</table>

<h2>Category scores</h2>
${cats.map(([k, v]) => `<div class="sc" style="margin:8px 0"><span style="width:170px">${label[k]}</span>${bar(v)}<em>${v}</em></div>`).join('')}

<h2>All 100 customers</h2>
${customerCards}

<footer>
<p><b>Method.</b> Each persona was driven through the live site with Playwright and Chrome: homepage, navigation, collection, 1-3 product pages, shipping, returns, about and contact (only for cautious personas), and the checkout view without submitting. Page text, product prices, image counts and load times were read from the rendered DOM. Scores and decisions come from a fixed rule set in <code>sim/score.mjs</code>.</p>
<p><b>Content audit.</b> A separate read-only pass measured every product page for measurements, stock wording, reviews, payment methods, gift options, material, care notes and carried photos. A second pass added one $89 item to the bag and read the checkout page. Nothing was submitted and no payment was made.</p>
<p><b>Limits.</b> Simulated customers. Not market conversion data. The main run viewed the checkout with an empty bag; the checkout score uses the one-item audit instead. Motion, hover states and animation timing were not judged by eye. No order placed, no form submitted, no message sent, no real personal data used.</p>
</footer>
</main></body></html>`;
w('customer_report.html', html);

console.log('wrote 4 files: customer_simulations.json, customer_report.html, customer_feedback.csv, improvement_priorities.md');
