const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const OUT = path.join(__dirname, 'scan', 'tour');
fs.mkdirSync(OUT, { recursive: true });

(async () => {
  const browser = await chromium.launch({ args: ['--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, recordVideo: { dir: OUT, size: { width: 1440, height: 900 } } });
  const page = await context.newPage();
  const logs = [];
  page.on('console', m => logs.push(`[${m.type()}] ${m.text()}`));
  await page.goto('https://mirage-miii.vercel.app/', { waitUntil: 'networkidle', timeout: 90000 });
  await page.waitForFunction(() => window.__warmupDone === true || document.querySelector('#custom-splash-wrapper.loaded'), null, { timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(4000);

  const cta = page.locator('#custom-cta');
  const box = await cta.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(600);
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(6000);
  await page.screenshot({ path: path.join(OUT, '00-after-enter.png') });

  const seen = new Set();
  let shot = 1;
  for (let i = 0; i < 60; i++) {
    await page.mouse.move(720 + (i % 5) * 20, 450);
    await page.mouse.wheel(0, 600);
    await page.waitForTimeout(1500);
    const text = (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ').trim();
    const key = text.slice(0, 400);
    if (!seen.has(key) || i % 6 === 0) {
      seen.add(key);
      await page.screenshot({ path: path.join(OUT, `${String(shot++).padStart(2, '0')}-step${i}.png`) });
      fs.appendFileSync(path.join(OUT, 'texts.txt'), `--- step ${i} ---\n${text}\n`);
    }
  }
  fs.writeFileSync(path.join(OUT, 'console.txt'), logs.join('\n'));
  await context.close();
  await browser.close();
  console.log('shots', shot - 1);
})().catch(e => { console.error('ERR', e); process.exit(1); });
