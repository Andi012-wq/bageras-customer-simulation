// Runs 100 persona visits with a real browser (Playwright) against the live site.
// Read-only: never clicks "place order", never types personal data, never submits forms.
import { chromium, devices } from 'playwright';
import { writeFileSync } from 'node:fs';
import { makePersonas } from './personas.mjs';

const BASE = process.env.SITE_URL || 'https://bageras-u5vab7.freebuff.site';
const PAGES = ['/', '/collections', '/brands', '/about', '/contact', '/shipping', '/returns', '/privacy', '/terms', '/checkout'];

const browser = await chromium.launch({ headless: true, channel: 'chrome' });

async function visit(p) {
  const device = p.deviceMobileShare === 'mobile' ? devices['iPhone 13'] : { viewport: { width: 1366, height: 768 } };
  const ctx = await browser.newContext({ ...device, reducedMotion: 'no-preference' });
  const page = await ctx.newPage();
  const consoleErrors = [];
  const brokenImages = [];
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 160)); });
  const steps = [];
  const obs = { id: p.id, device: p.deviceMobileShare, pages: {}, products: [], steps };

  const timed = async (url) => {
    const t0 = Date.now();
    const res = await page.goto(BASE + url, { waitUntil: 'load', timeout: 30000 });
    await page.waitForTimeout(400);
    const ms = Date.now() - t0;
    const info = await page.evaluate(() => {
      const imgs = [...document.images];
      return {
        title: document.querySelector('h1')?.innerText?.trim() || '',
        linksCount: document.querySelectorAll('a').length,
        images: imgs.length,
        brokenImages: imgs.filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.src.slice(-60)),
        text: document.body.innerText.slice(0, 4000),
        hasCartOrCheckout: !!document.querySelector('a[href="/checkout"], button[aria-label*="bag" i]'),
        overflowX: document.documentElement.scrollWidth > window.innerWidth + 2,
        fontSizePx: parseFloat(getComputedStyle(document.body).fontSize),
      };
    });
    return { status: res?.status(), ms, ...info };
  };

  // 1. Home
  obs.pages['/'] = await timed('/');
  steps.push('home loaded');
  // Explore navigation: go to each visible nav link briefly
  const navLinks = await page.$$eval('nav a, header a', (as) => as.map((a) => a.getAttribute('href')).filter((h) => h && h.startsWith('/')));
  steps.push(`nav links seen: ${[...new Set(navLinks)].length}`);

  // 2. Browse collection, open 1-3 products (depends on patience)
  obs.pages['/collections'] = await timed('/collections');
  const productSlugs = await page.$$eval('a[href^="/product/"]', (as) => [...new Set(as.map((a) => a.getAttribute('href')))]);
  const want = Math.min(productSlugs.length, 1 + (p.patience % 3));
  const chosen = productSlugs.slice((p.id * 7) % Math.max(productSlugs.length, 1)).concat(productSlugs).slice(0, want);
  for (const href of chosen) {
    const d = await timed(href);
    const price = (d.text.match(/\$\s?\d[\d,]*(\.\d{2})?/) || [''])[0];
    const hasDesc = d.text.length > 600;
    const hasShipText = /shipping|delivery/i.test(d.text);
    obs.products.push({ href, title: d.title, price, images: d.images, brokenImages: d.brokenImages.length, hasDescription: hasDesc, shippingMentionedOnPage: hasShipText, ms: d.ms, overflowX: d.overflowX, status: d.status });
  }
  steps.push(`opened ${chosen.length} product(s)`);

  // 3. Trust and policy pages, only if persona is cautious or patience is high
  const trustNeed = p.trustInOnlineStores <= 5 || p.patience >= 6;
  for (const u of trustNeed ? ['/shipping', '/returns', '/about', '/contact'] : []) {
    obs.pages[u] = await timed(u);
  }
  steps.push(trustNeed ? 'checked trust pages' : 'skipped trust pages');

  // 4. Checkout view (never submit)
  obs.pages['/checkout'] = await timed('/checkout');
  steps.push('viewed checkout (not submitted)');

  // Loading speed of homepage and mobile overflow
  obs.consoleErrors = consoleErrors.length;
  obs.consoleErrorSamples = consoleErrors.slice(0, 3);
  await ctx.close();
  return obs;
}

const personas = makePersonas();
const results = [];
for (const p of personas) {
  try {
    const r = await visit(p);
    results.push({ persona: p, visit: r });
  } catch (e) {
    results.push({ persona: p, visit: { error: String(e).slice(0, 300) } });
  }
  process.stdout.write(`#${p.id} `);
}
await browser.close();
writeFileSync(new URL('./raw-visits.json', import.meta.url), JSON.stringify({ base: BASE, runAt: new Date().toISOString(), results }, null, 2));
console.log('\nDONE', results.length);
