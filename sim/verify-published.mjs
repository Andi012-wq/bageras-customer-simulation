// Checks the published GitHub Pages report at iPhone and desktop sizes.
// Reports console errors, failed requests, overflow, cards, tables and the donut.
import { chromium } from 'playwright';

const SITE = process.env.REPORT_URL || 'https://andi012-wq.github.io/bageras-customer-simulation/';
const OUT = process.env.SHOT_DIR || '.';

const views = [
  { name: 'iphone-390x844', width: 390, height: 844, mobile: true },
  { name: 'desktop-1440x900', width: 1440, height: 900, mobile: false },
];

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const results = [];

for (const v of views) {
  const ctx = await browser.newContext({
    viewport: { width: v.width, height: v.height },
    deviceScaleFactor: v.mobile ? 3 : 1,
    isMobile: v.mobile,
    hasTouch: v.mobile,
  });
  const page = await ctx.newPage();
  const consoleErrors = [];
  const pageErrors = [];
  const failed = [];
  const bad = [];
  page.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.url().slice(0, 120)}`); });
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 200)); });
  page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 200)));
  page.on('requestfailed', (r) => failed.push(`${r.url().slice(0, 120)} :: ${r.failure()?.errorText}`));

  const resp = await page.goto(SITE, { waitUntil: 'load', timeout: 60000 });
  await page.waitForTimeout(1200);

  const info = await page.evaluate(() => {
    const doc = document.documentElement;
    const wide = [...document.querySelectorAll('body *')]
      .filter((el) => el.getBoundingClientRect().right > doc.clientWidth + 2)
      .slice(0, 5)
      .map((el) => `${el.tagName}.${el.className}`.slice(0, 60));
    return {
      title: document.title,
      cards: document.querySelectorAll('[class*="card d-"]').length,
      tables: document.querySelectorAll('table').length,
      svg: document.querySelectorAll('svg').length,
      h2: [...document.querySelectorAll('h2')].map((h) => h.textContent.trim().slice(0, 40)),
      docHeight: Math.round(doc.scrollHeight),
      scrollWidth: doc.scrollWidth,
      clientWidth: doc.clientWidth,
      overflowX: doc.scrollWidth > doc.clientWidth + 1,
      wideElements: wide,
      hasUndefined: document.body.innerText.includes('undefined') || document.body.innerText.includes('NaN'),
      textLength: document.body.innerText.length,
    };
  });

  const headers = resp ? resp.headers() : {};
  await page.screenshot({ path: `${OUT}/live-${v.name}-top.png` });
  await page.evaluate(() => window.scrollTo(0, Math.round(document.body.scrollHeight * 0.55)));
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/live-${v.name}-mid.png` });

  results.push({
    viewport: `${v.width}x${v.height}`,
    httpStatus: resp ? resp.status() : null,
    contentType: headers['content-type'] || null,
    ...info,
    consoleErrors,
    pageErrors,
    failedRequests: failed,
    badResponses: bad,
  });
  await ctx.close();
}

// Check that the data files are served, not downloaded.
const api = await browser.newContext();
for (const f of ['customer_simulations.json', 'customer_feedback.csv', 'improvement_priorities.md', 'customer_report.html']) {
  const r = await api.request.get(new URL(f, SITE).href, { timeout: 30000 });
  results.push({ file: f, status: r.status(), type: r.headers()['content-type'], bytes: (await r.body()).length });
}
await browser.close();
console.log(JSON.stringify(results, null, 1));
