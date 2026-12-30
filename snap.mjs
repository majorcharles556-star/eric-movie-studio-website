import { chromium } from 'playwright';
const url = 'file://' + process.argv[1];
const browser = await chromium.launch({ args: ['--no-sandbox','--disable-gpu','--disable-dev-shm-usage'] });
const errors = [];
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type()==='error') errors.push(m.text()); });
await page.goto(url, { waitUntil: 'load' }); await page.waitForTimeout(2200);
const shots = [
  ['hero', '#film'],
  ['acts2', '#acts', 700],
  ['gallery', '#gallery'],
  ['timeline-top', '#cutting-room'],
  ['prompt', '#cutting-room', 1200],
  ['continuity', '#continuity'],
  ['contact', '#contact'],
];
for (const [name, id, dy=0] of shots) {
  await page.evaluate((sel) => document.querySelector(sel)?.scrollIntoView({block:'start'}), id);
  await page.waitForTimeout(900);
  if (dy) await page.evaluate((d) => window.scrollBy(0, d), dy);
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${name}.png`, fullPage: false });
}
// Interact: open first shot in Act I
await page.evaluate(() => document.querySelector('#acts')?.scrollIntoView({block:'start'}));
await page.waitForTimeout(800);
await page.evaluate(() => window.scrollBy(0, 1200)); await page.waitForTimeout(400);
await page.click('article button:has-text("A1_S010")');
await page.waitForTimeout(700);
await page.screenshot({ path: 'shot-panel.png' });
// Try dragging: select first queue item, drag over third
await page.evaluate(() => document.querySelector('#cutting-room')?.scrollIntoView({block:'start'}));
await page.waitForTimeout(800);
await page.screenshot({ path: 'queue.png', fullPage: false });
await page.close();
console.log('errors:', JSON.stringify(errors));
await browser.close();
