import { chromium } from 'playwright';
const file = 'file:///' + process.argv[2].replace(/\\/g, '/');
const b = await chromium.launch({ channel: 'chrome', headless: true });
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = [];
p.on('pageerror', (e) => errs.push(String(e)));
await p.goto(file);
await p.waitForTimeout(500);
await p.screenshot({ path: process.argv[3] });
const m = await p.evaluate(() => ({
  h: document.body.scrollHeight,
  overflow: document.documentElement.scrollWidth > window.innerWidth + 2,
  cards: document.querySelectorAll('.card').length,
  tables: document.querySelectorAll('table').length,
  svg: !!document.querySelector('svg circle'),
}));
console.log(JSON.stringify(m), 'errors:', errs.length);
await b.close();
