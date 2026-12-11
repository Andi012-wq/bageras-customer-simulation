// Measures specific content claims on the 12 product pages so the report cites facts.
import { chromium } from 'playwright';
const BASE = 'https://bageras-u5vab7.freebuff.site';
const slugs = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chrome', headless: true });
const p = await b.newPage({ viewport: { width: 1366, height: 900 } });
await p.goto(BASE + '/collections', { waitUntil: 'load' });
const links = await p.$$eval('a[href^="/product/"]', (as) => [...new Set(as.map((a) => a.getAttribute('href')))]);
const rows = [];
for (const href of links) {
  await p.goto(BASE + href, { waitUntil: 'load' });
  await p.waitForTimeout(300);
  const r = await p.evaluate(() => {
    const t = document.body.innerText;
    const imgs = [...document.images].map((i) => (i.alt || '') + ' ' + i.src);
    return {
      dims: /dimension|measurement|\d+\s?(cm|in\b|inch)/i.test(t),
      stock: /in stock|sold out|out of stock|available now|only \d+ left/i.test(t),
      reviews: /review|rating|stars|testimonial/i.test(t),
      pay: /paypal|visa|mastercard|apple pay|bank transfer|card payment/i.test(t),
      gift: /gift/i.test(t),
      material: /leather|coating|canvas|lining|fabric/i.test(t),
      care: /care|clean|protect/i.test(t),
      modelShot: imgs.some((s) => /model|worn|carried|lifestyle|on-body|hand/i.test(s)),
      imgCount: imgs.length,
      sizeChart: /size|fit/i.test(t),
    };
  });
  rows.push({ slug: href.replace('/product/', ''), ...r });
}
await b.close();
console.log(JSON.stringify(rows, null, 1));
const sum = (k) => rows.filter((r) => r[k]).length + '/' + rows.length;
console.log('dims', sum('dims'), 'stock', sum('stock'), 'reviews', sum('reviews'), 'pay', sum('pay'), 'gift', sum('gift'), 'material', sum('material'), 'care', sum('care'), 'modelShot', sum('modelShot'), 'sizeChart', sum('sizeChart'));
