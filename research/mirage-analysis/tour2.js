const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const OUT = path.join(__dirname, 'scan', 'full-tour');
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const note = s => { fs.appendFileSync(path.join(OUT, 'progress.log'), s + '\n'); };

(async () => {
  const browser = await chromium.launch({ args: ['--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, recordVideo: { dir: OUT, size: { width: 1280, height: 800 } } });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  const shot = async name => {
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 70 });
    fs.writeFileSync(path.join(OUT, name + '.jpg'), Buffer.from(data, 'base64'));
  };
  const logs = [];
  page.on('console', m => logs.push(`[${m.type()}] ${m.text()}`));

  await page.goto('https://mirage-miii.vercel.app/', { waitUntil: 'networkidle', timeout: 90000 });
  await page.waitForFunction(() => window.__warmupDone === true, null, { timeout: 90000 }).catch(() => {});
  await page.waitForTimeout(3000);
  await shot('00-landing');

  const box = await page.locator('#custom-cta').boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(500);
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(6000);
  await shot('01-entered');
  note('entered');

  const getText = () => page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').trim());
  let last = '', unchanged = 0, n = 2;
  const texts = [];
  for (let i = 0; i < 200 && unchanged < 25; i++) {
    await page.mouse.wheel(0, 500);
    await page.waitForTimeout(1200);
    const t = await getText();
    if (t !== last) {
      unchanged = 0;
      last = t;
      texts.push(`--- step ${i} ---\n${t}`);
      await shot(`${String(n++).padStart(3, '0')}-step${i}`);
    } else {
      unchanged++;
      if (i % 5 === 0) await shot(`${String(n++).padStart(3, '0')}-step${i}`);
    }
    note(`step ${i} unchanged=${unchanged}`);
  }
  // try clicking on anything interactive at the end (cards, links)
  const links = await page.evaluate(() => [...document.querySelectorAll('a')].map(a => ({ text: a.innerText.trim(), href: a.href })));
  fs.writeFileSync(path.join(OUT, 'texts.txt'), texts.join('\n'));
  fs.writeFileSync(path.join(OUT, 'links.json'), JSON.stringify(links, null, 2));
  fs.writeFileSync(path.join(OUT, 'console.txt'), logs.join('\n'));
  await context.close();
  await browser.close();
  note('DONE');
})().catch(e => { note('ERR ' + e.message); process.exit(1); });
