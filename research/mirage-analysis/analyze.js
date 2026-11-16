const { chromium } = require('playwright');
(async () => {
  const url = 'https://mirage-miii.vercel.app';
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  const requests = [];
  const consoleMsgs = [];
  page.on('response', r => requests.push(`${r.status()} ${r.request().resourceType()} ${r.url()}`));
  page.on('console', m => consoleMsgs.push(`${m.type()}: ${m.text()}`));
  const resp = await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(2000);
  const headers = resp.headers();
  const info = await page.evaluate(() => ({
    title: document.title,
    finalUrl: location.href,
    lang: document.documentElement.lang,
    metas: [...document.querySelectorAll('meta')].map(m => `${m.name || m.getAttribute('property') || m.httpEquiv || m.getAttribute('charset')}=${m.content || ''}`),
    headings: [...document.querySelectorAll('h1,h2,h3')].map(h => `${h.tagName}: ${h.innerText.trim()}`).slice(0, 40),
    links: [...document.querySelectorAll('a[href]')].map(a => `${a.innerText.trim().slice(0, 50)} -> ${a.href}`).slice(0, 60),
    buttons: [...document.querySelectorAll('button')].map(b => b.innerText.trim()).filter(Boolean).slice(0, 30),
    forms: [...document.querySelectorAll('form, input, textarea')].map(f => `${f.tagName} ${f.type || ''} ${f.name || f.placeholder || ''}`).slice(0, 30),
    images: document.images.length,
    scripts: [...document.scripts].map(s => s.src).filter(Boolean),
    text: document.body.innerText.slice(0, 4000),
    frameworks: {
      next: !!window.__NEXT_DATA__ || !!document.querySelector('#__next') || [...document.scripts].some(s => s.src.includes('/_next/')),
      vite: [...document.scripts].some(s => /assets\/index-.*\.js/.test(s.src)),
      react: !!document.querySelector('[data-reactroot]') || !!window.React,
    },
  }));
  console.log('STATUS', resp.status());
  console.log('HEADERS', JSON.stringify(headers, null, 1));
  console.log(JSON.stringify(info, null, 1));
  console.log('REQUESTS\n' + requests.join('\n'));
  console.log('CONSOLE\n' + consoleMsgs.join('\n'));
  await page.screenshot({ path: 'C:/Users/eagle/AppData/Local/Temp/pwtest/mirage.png', fullPage: false });
  await browser.close();
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
