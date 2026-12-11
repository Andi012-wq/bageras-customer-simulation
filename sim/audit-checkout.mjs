// Adds one item to the bag and reads the checkout page. Nothing is submitted and no payment is made.
import { chromium } from 'playwright';
const BASE = 'https://bageras-u5vab7.freebuff.site';
const b = await chromium.launch({ channel: 'chrome', headless: true });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'no-preference' });
const p = await ctx.newPage();
await p.goto(BASE + '/product/o-bag-vienna-tote', { waitUntil: 'load' });
const addBtn = p.getByRole('button', { name: /add to bag/i }).first();
await addBtn.click();
await p.waitForTimeout(800);
await p.goto(BASE + '/checkout', { waitUntil: 'load' });
await p.waitForTimeout(800);
const info = await p.evaluate(() => {
  const t = document.body.innerText;
  return {
    text: t,
    totalMention: /total/i.test(t),
    deliveryMention: /delivery|shipping cost/i.test(t),
    priceMention: /\$\s?\d/.test(t),
    orderButton: [...document.querySelectorAll('button')].map((x) => x.innerText.trim()).filter(Boolean),
  };
});
console.log('TOTAL:', info.totalMention, 'DELIVERY:', info.deliveryMention, 'PRICE:', info.priceMention);
console.log('BUTTONS:', JSON.stringify(info.orderButton));
console.log('--- checkout body with item ---');
console.log(info.text.slice(0, 1400));
await b.close();
