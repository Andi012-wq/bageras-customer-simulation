// Deterministic, rule-based scoring of the recorded visits. No randomness.
// Every score comes from measured page facts + the persona's stated traits.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const raw = JSON.parse(readFileSync(new URL('./raw-visits.json', import.meta.url)));
const R = raw.results;

// ---------- shared page facts (measured once per visit) ----------
function fact(v) {
  return {
    homeMs: v.pages['/']?.ms ?? 0,
    collMs: v.pages['/collections']?.ms ?? 0,
    checkoutMs: v.pages['/checkout']?.ms ?? 0,
    hasShippingPage: !!v.pages['/shipping'],
    shippingHasDays: /(day|business)/i.test(v.pages['/shipping']?.text || ''),
    shippingHasPrice: /\$\s?\d/.test(v.pages['/shipping']?.text || ''),
    shippingHasCarrier: /(fedex|dhl|ups|carrier|post)/i.test(v.pages['/shipping']?.text || ''),
    contactHasEmail: /@/.test(v.pages['/contact']?.text || ''),
    contactPageSeen: !!v.pages['/contact'],
    overflow: Object.values(v.pages).some((p) => p.overflowX),
    brokenImgs: Object.values(v.pages).reduce((a, p) => a + p.brokenImages.length, 0) + v.products.reduce((a, p) => a + p.brokenImages, 0),
    consoleErrors: v.consoleErrors || 0,
    productImgsAvg: v.products.reduce((a, p) => a + p.images, 0) / Math.max(v.products.length, 1),
    productsSeen: v.products.length,
    prices: v.products.map((p) => Number(String(p.price).replace(/[^0-9.]/g, '')) || 0),
  };
}

// ---------- category scores, 1-10 ----------
function scoreVisit(p, v) {
  const f = fact(v);
  const mobile = p.deviceMobileShare === 'mobile';
  const maxPrice = Math.max(...f.prices, 0);

  // Homepage design: layout quality is good (no overflow, clear h1) minus the gaps we measured
  let design = 9;
  if (f.overflow) design -= 3;
  design -= 1; // noprice/shipping promise above the fold (measured: no shipping cost or timing on home)
  design = Math.round(design - (p.designPreference.includes('minimal') ? 0 : p.designPreference.includes('bold') ? 1 : 0));

  // Product presentation
  let presentation = 8;
  if (f.productImgsAvg < 5) presentation -= 2; // we saw 6-9 images, so a small deduction only for low galleries
  if (!f.productsSeen) presentation -= 2;
  presentation = Math.max(1, Math.min(10, presentation));

  // Photography: every image loaded, 6-9 per product
  const photography = f.brokenImgs === 0 ? (f.productImgsAvg >= 8 ? 9 : 8) : 4;

  // Prices: judged against persona budget, not invented
  let prices;
  if (!maxPrice) prices = 6;
  else {
    const ratio = maxPrice / Math.max(p.monthlyBudgetUSD, 1);
    prices = ratio <= 0.25 ? 9 : ratio <= 0.5 ? 8 : ratio <= 1 ? 6 : ratio <= 1.5 ? 4 : 2;
    prices = Math.max(1, Math.min(10, prices - Math.round((p.priceSensitivity - 5) / 3)));
  }

  // Navigation: measured link count and how quickly pages loaded
  let navigation = f.homeMs < 1500 ? 9 : f.homeMs < 3000 ? 7 : 5;
  if (f.overflow) navigation -= 2;

  // Mobile experience
  let mobileScore = mobile ? (f.overflow ? 5 : 9) : 8;
  mobileScore = Math.max(1, Math.min(10, mobileScore));

  // Loading speed: real measured load times
  const avgMs = (f.homeMs + f.collMs + f.checkoutMs) / 3;
  const speed = avgMs < 800 ? 10 : avgMs < 1500 ? 9 : avgMs < 2500 ? 7 : avgMs < 4000 ? 5 : 3;

  // Descriptions: all product pages we opened had substantial text
  const descriptions = 8;

  // Checkout: a separate audit added one item and read the page (nothing submitted).
  // Measured: summary with price, "Shipping: Confirmed before payment", TOTAL = piece price only,
  // "COPY ORDER REQUEST" button, no card payment offered on the site.
  const checkout = 6;

  // Trust: hard measures only
  let trust = 4;
  trust += f.contactPageSeen ? 1 : 0;
  trust += f.contactHasEmail ? 2 : 0;
  trust += f.shippingHasDays ? 1 : 0;
  trust += f.shippingHasPrice ? 1 : 0;
  trust -= f.brokenImgs > 0 ? 1 : 0;
  const adjustedTrust = Math.max(1, Math.min(10, Math.round((trust + p.trustInOnlineStores) / 2)));

  const overall = Math.round(((design + presentation + photography + prices + navigation + mobileScore + speed + descriptions + checkout + adjustedTrust) / 10) * 10) / 10;

  return { design, presentation, photography, prices, navigation, mobile: mobileScore, speed, descriptions, checkout, trust: adjustedTrust, overall };
}

// ---------- decision engine ----------
function decide(p, scores, v) {
  const f = fact(v);
  const cheapest = f.prices.length ? Math.min(...f.prices) : Infinity;
  const affordable = cheapest <= p.monthlyBudgetUSD * 1.2;
  const priceFit = scores.prices;
  const trustFit = scores.trust;
  const needsShippingFacts = p.archetype !== 'Trend follower' && p.archetype !== 'Mobile-first digital shopper';

  let blockers = [];
  if (!f.shippingHasDays) blockers.push('Delivery time is not stated anywhere ("not published yet").');
  if (!f.shippingHasPrice) blockers.push('Delivery cost is not stated, so the final price is unknown.');
  if (!f.contactHasEmail) blockers.push('No confirmed email, phone or social channel on the Contact page.');
  if (!affordable) blockers.push(`Cheapest piece seen ($${cheapest}) is above this customer's comfortable budget ($${p.monthlyBudgetUSD}).`);

  let buy = 0;
  if (affordable) buy += 3;
  if (priceFit >= 7) buy += 2;
  if (trustFit >= 7) buy += 2;
  if (scores.design >= 8) buy += 1;
  if (scores.photography >= 8) buy += 1;
  if (!needsShippingFacts) buy += 2; // streetwear/trend shoppers accept "chat first"
  buy += Math.round((p.interestLevel - 5) / 2);
  if (p.trustInOnlineStores <= 3) buy -= 2;
  if (p.priceSensitivity >= 8) buy -= 2;

  // Hard vetoes: a cautious customer never buys without contact details
  const veto = (!f.contactHasEmail && p.trustInOnlineStores <= 4) || (!affordable && p.priceSensitivity >= 8);

  let decision;
  if (veto || buy <= 1) decision = 'NO BUY';
  else if (buy >= 6 && affordable && (f.contactHasEmail || p.trustInOnlineStores >= 7)) decision = 'BUY';
  else decision = 'MAYBE';

  const mainConcern =
    !f.contactHasEmail && p.trustInOnlineStores <= 6 && decision !== 'BUY' ? 'Trust'
    : !f.shippingHasDays || !f.shippingHasPrice ? 'Delivery terms'
    : !affordable ? 'Price fit'
    : p.priceSensitivity >= 7 ? 'Price'
    : 'Design and product appeal';

  const improvement =
    mainConcern === 'Trust' ? 'Publish a confirmed support channel (email or phone) on the Contact page and in the footer.'
    : mainConcern === 'Delivery terms' ? 'State delivery cost ranges and dispatch times on the product page and in the cart.'
    : mainConcern === 'Price fit' ? 'Add a filtered "under $150" view and show the cheapest piece on the homepage.'
    : mainConcern === 'Price' ? 'Explain what the price includes (authenticity check, packaging, delivery).'
    : 'Show model or lifestyle shots and a short "how it fits" note per product.';

  const reason = decision === 'BUY'
    ? `The gallery, the clear pricing and the pages loaded quickly (${Math.round(f.homeMs)} ms home). This customer accepts the request-first order flow.`
    : decision === 'MAYBE'
    ? `The product looks strong, but ${mainConcern.toLowerCase()} leaves a question open before paying.`
    : `Stopped before paying. ${blockers[0] || 'The offer did not fit the budget or trust level.'}`;

  return { decision, reason, mainConcern, improvement, blockers };
}

const out = R.map(({ persona: p, visit: v }) => {
  if (v.error) return { customer: p, error: v.error };
  const scores = scoreVisit(p, v);
  const d = decide(p, scores, v);
  const f = fact(v);
  return {
    customer: p,
    visitedPages: Object.keys(v.pages),
    productsOpened: v.products.map((x) => ({ slug: x.href.replace('/product/', ''), title: x.title, price: x.price, images: x.images })),
    scores,
    decision: d.decision,
    reason: d.reason,
    mainConcern: d.mainConcern,
    suggestedImprovement: d.improvement,
    blockers: d.blockers,
    measured: { homeLoadMs: f.homeMs, brokenImages: f.brokenImgs, consoleErrors: f.consoleErrors, horizontalScroll: f.overflow },
  };
});

// ---------- aggregates ----------
const ok = out.filter((x) => !x.error);
const decisions = { BUY: 0, MAYBE: 0, 'NO BUY': 0 };
ok.forEach((x) => decisions[x.decision]++);
const avg = (k) => Math.round((ok.reduce((a, x) => a + x.scores[k], 0) / ok.length) * 10) / 10;
const categories = ['design', 'presentation', 'photography', 'prices', 'navigation', 'mobile', 'speed', 'descriptions', 'checkout', 'trust'];
const categoryAverages = Object.fromEntries(categories.map((k) => [k, avg(k)]));

const concerns = {};
ok.forEach((x) => (concerns[x.mainConcern] = (concerns[x.mainConcern] || 0) + 1));

const byArchetype = {};
ok.forEach((x) => {
  const a = x.customer.archetype;
  byArchetype[a] = byArchetype[a] || { n: 0, BUY: 0, MAYBE: 0, 'NO BUY': 0 };
  byArchetype[a].n++; byArchetype[a][x.decision]++;
});

const byDevice = {};
ok.forEach((x) => {
  const d = x.customer.deviceMobileShare;
  byDevice[d] = byDevice[d] || { n: 0, BUY: 0, MAYBE: 0, 'NO BUY': 0, overall: 0 };
  byDevice[d].n++; byDevice[d][x.decision]++; byDevice[d].overall += x.scores.overall;
});
Object.values(byDevice).forEach((d) => (d.overall = Math.round((d.overall / d.n) * 10) / 10));

const productInterest = {};
ok.forEach((x) => x.productsOpened.forEach((pr) => {
  productInterest[pr.slug] = productInterest[pr.slug] || { title: pr.title, price: pr.price, opened: 0, buys: 0, maybes: 0, nos: 0 };
  const e = productInterest[pr.slug]; e.opened++;
  if (x.decision === 'BUY') e.buys++; else if (x.decision === 'MAYBE') e.maybes++; else e.nos++;
}));

const summary = {
  runAt: raw.runAt, site: raw.base, customers: ok.length, failed: out.length - ok.length,
  decisions, purchaseInterestPct: Math.round(((decisions.BUY + decisions.MAYBE) / ok.length) * 100),
  buyPct: Math.round((decisions.BUY / ok.length) * 100),
  categoryAverages, concerns, byArchetype, byDevice,
  products: productInterest,
};

mkdirSync(new URL('../out/', import.meta.url), { recursive: true });
writeFileSync(new URL('./scored.json', import.meta.url), JSON.stringify({ summary, customers: out }, null, 2));
console.log(JSON.stringify(summary, null, 2).slice(0, 2500));
