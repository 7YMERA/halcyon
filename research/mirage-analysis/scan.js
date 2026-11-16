// Full client-side scan of a public site with Playwright.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const URL_ = 'https://mirage-miii.vercel.app/';
const OUT = path.join(__dirname, 'scan');
const SRC = path.join(OUT, 'source');
const SHOTS = path.join(OUT, 'screens');
for (const d of [OUT, SRC, SHOTS]) fs.mkdirSync(d, { recursive: true });

const log = (...a) => console.log(...a);
const safeName = u => {
  const p = new URL(u);
  let f = (p.hostname + p.pathname).replace(/[^a-zA-Z0-9._/-]/g, '_');
  if (f.endsWith('/')) f += 'index.html';
  return f;
};

(async () => {
  const browser = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    recordVideo: { dir: OUT, size: { width: 1440, height: 900 } },
  });
  const page = await context.newPage();

  const resources = [];
  const consoleMsgs = [];
  const errors = [];
  page.on('console', m => consoleMsgs.push(`[${m.type()}] ${m.text()}`));
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', async r => {
    const u = r.url();
    if (u.startsWith('blob:') || u.startsWith('data:')) return;
    const type = r.request().resourceType();
    let size = 0;
    try {
      if (r.status() === 206) return resources.push({ url: u, type, status: r.status(), size: Number(r.headers()['content-length'] || 0) });
      const body = await r.body();
      size = body.length;
      const ct = r.headers()['content-type'] || '';
      if (/javascript|css|json|html|text/.test(ct) || /\.(js|css|json|html)$/.test(new URL(u).pathname)) {
        const f = path.join(SRC, safeName(u));
        fs.mkdirSync(path.dirname(f), { recursive: true });
        fs.writeFileSync(f, body);
      }
    } catch {}
    resources.push({ url: u, type, status: r.status(), size, ct: r.headers()['content-type'] });
  });

  await page.coverage.startJSCoverage({ resetOnNavigation: false });
  await page.coverage.startCSSCoverage({ resetOnNavigation: false });

  const t0 = Date.now();
  await page.goto(URL_, { waitUntil: 'networkidle', timeout: 90000 });
  // wait for loader to disappear
  await page.waitForFunction(() => {
    const t = document.body.innerText;
    return t.includes('ENTER THE LAB') && !/\b\d{1,2}\s?%/.test(document.querySelector('[class*=load], #loader, .loading')?.innerText || '');
  }, null, { timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(5000);
  const loadMs = Date.now() - t0;
  await page.screenshot({ path: path.join(SHOTS, '01-landing.png') });

  // Structure / design extraction
  const dom = await page.evaluate(() => {
    const els = [...document.querySelectorAll('*')];
    const tagCount = {};
    els.forEach(e => (tagCount[e.tagName] = (tagCount[e.tagName] || 0) + 1));
    const tree = (el, depth = 0) => {
      if (depth > 6) return '';
      const id = el.id ? '#' + el.id : '';
      const cls = el.classList.length ? '.' + [...el.classList].slice(0, 3).join('.') : '';
      let s = '  '.repeat(depth) + el.tagName.toLowerCase() + id + cls + '\n';
      for (const c of el.children) if (!['SCRIPT', 'STYLE', 'LINK', 'META'].includes(c.tagName)) s += tree(c, depth + 1);
      return s;
    };
    const colors = {}, fonts = {}, sizes = {};
    els.forEach(e => {
      const cs = getComputedStyle(e);
      if (e.offsetParent === null && e !== document.body) return;
      [cs.color, cs.backgroundColor, cs.borderColor].forEach(c => { if (c && c !== 'rgba(0, 0, 0, 0)') colors[c] = (colors[c] || 0) + 1; });
      fonts[cs.fontFamily] = (fonts[cs.fontFamily] || 0) + 1;
      sizes[cs.fontSize] = (sizes[cs.fontSize] || 0) + 1;
    });
    const rootVars = {};
    for (const sh of document.styleSheets) {
      try { for (const r of sh.cssRules) if (r.selectorText === ':root') for (const p of r.style) if (p.startsWith('--')) rootVars[p] = r.style.getPropertyValue(p).trim(); } catch {}
    }
    const canvas = document.querySelector('canvas');
    let gl = null;
    if (canvas) {
      const ctx = canvas.getContext('webgl2') || canvas.getContext('webgl');
      if (ctx) {
        const dbg = ctx.getExtension('WEBGL_debug_renderer_info');
        gl = { version: ctx.getParameter(ctx.VERSION), renderer: dbg ? ctx.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : ctx.getParameter(ctx.RENDERER) };
      }
    }
    // PlayCanvas runtime introspection
    let pcInfo = null;
    const app = window.pc && (pc.app || pc.Application?.getApplication?.());
    if (app) {
      const entities = [];
      const walk = (e, d) => {
        if (d > 4) return;
        const comps = Object.keys(e.c || {});
        const scripts = e.script ? Object.keys(e.script._scriptsIndex || {}) : [];
        entities.push('  '.repeat(d) + e.name + (comps.length ? ` [${comps.join(',')}]` : '') + (scripts.length ? ` scripts:{${scripts.join(',')}}` : ''));
        e.children.forEach(c => c.name !== undefined && walk(c, d + 1));
      };
      walk(app.root, 0);
      const assets = app.assets.list();
      const assetTypes = {};
      assets.forEach(a => (assetTypes[a.type] = (assetTypes[a.type] || 0) + 1));
      pcInfo = {
        engineVersion: pc.version, revision: pc.revision,
        graphicsDevice: app.graphicsDevice?.deviceType || (app.graphicsDevice?.isWebGL2 ? 'webgl2' : 'webgl'),
        resolution: [app.graphicsDevice.width, app.graphicsDevice.height],
        fillMode: app.fillMode, resolutionMode: app.resolutionMode,
        scenes: app.scenes?.list?.().map(s => s.name),
        registeredScripts: Object.keys(app.scripts?._scripts || {}),
        assetCount: assets.length, assetTypes,
        entityCount: entities.length,
        entities,
        lights: app.root.findComponents('light').map(l => `${l.entity.name}: ${l.type} intensity=${l.intensity}`),
        cameras: app.root.findComponents('camera').map(c => `${c.entity.name}: fov=${c.fov} clear=${c.clearColor}`),
      };
    }
    return {
      title: document.title,
      bodyClasses: document.body.className,
      tagCount, totalElements: els.length,
      tree: tree(document.body),
      colors: Object.entries(colors).sort((a, b) => b[1] - a[1]).slice(0, 15),
      fonts: Object.entries(fonts).sort((a, b) => b[1] - a[1]),
      fontSizes: Object.entries(sizes).sort((a, b) => b[1] - a[1]).slice(0, 12),
      rootVars,
      gl,
      pcInfo,
      globals: Object.keys(window).filter(k => !/^(webkit|on)/.test(k)).slice(-60),
      perf: (() => { const n = performance.getEntriesByType('navigation')[0]; return n && { ttfb: Math.round(n.responseStart), domContentLoaded: Math.round(n.domContentLoadedEventEnd), load: Math.round(n.loadEventEnd) }; })(),
      memoryMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null,
    };
  });
  fs.writeFileSync(path.join(OUT, 'dom-tree.txt'), dom.tree);
  if (dom.pcInfo) fs.writeFileSync(path.join(OUT, 'scene-graph.txt'), dom.pcInfo.entities.join('\n'));
  const a11y = await page.locator('body').ariaSnapshot().catch(() => '');
  fs.writeFileSync(path.join(OUT, 'aria-snapshot.txt'), a11y);

  // Interaction tour
  const enter = page.getByText('ENTER THE LAB', { exact: false }).first();
  if (await enter.isVisible().catch(() => false)) {
    await enter.click().catch(() => {});
    await page.waitForTimeout(4000);
    await page.screenshot({ path: path.join(SHOTS, '02-entered.png') });
  }
  await page.mouse.move(720, 450);
  for (let i = 0; i < 14; i++) {
    await page.mouse.wheel(0, 900);
    await page.waitForTimeout(2500);
    await page.screenshot({ path: path.join(SHOTS, `${String(i + 3).padStart(2, '0')}-scroll-${i + 1}.png`) });
  }
  const textsSeen = await page.evaluate(() => document.body.innerText);
  fs.writeFileSync(path.join(OUT, 'visible-text-after-tour.txt'), textsSeen);

  // Coverage
  const js = await page.coverage.stopJSCoverage();
  const css = await page.coverage.stopCSSCoverage();
  const cov = list => list.filter(e => e.url && !e.url.startsWith('blob')).map(e => {
    const total = (e.source || e.text || '').length;
    let used = 0;
    if (e.functions) {
      // V8 block coverage: count top-level ranges with count>0
      const ranges = e.functions.flatMap(f => f.ranges).filter(r => r.count > 0);
      const marks = new Uint8Array(total);
      ranges.forEach(r => marks.fill(1, r.startOffset, Math.min(r.endOffset, total)));
      e.functions.flatMap(f => f.ranges).filter(r => r.count === 0).forEach(r => marks.fill(0, r.startOffset, Math.min(r.endOffset, total)));
      used = marks.reduce((a, b) => a + b, 0);
    } else used = e.ranges.reduce((a, r) => a + r.end - r.start, 0);
    return { url: e.url.replace(URL_, '/'), kb: Math.round(total / 1024), usedPct: total ? Math.round((used / total) * 100) : 0 };
  });

  const byType = {};
  resources.forEach(r => { byType[r.type] = byType[r.type] || { count: 0, kb: 0 }; byType[r.type].count++; byType[r.type].kb += r.size / 1024; });
  Object.values(byType).forEach(v => (v.kb = Math.round(v.kb)));
  const assetsByExt = {};
  resources.forEach(r => { const ext = (new URL(r.url).pathname.match(/\.([a-z0-9]+)$/i) || [, 'none'])[1].toLowerCase(); assetsByExt[ext] = assetsByExt[ext] || { count: 0, kb: 0 }; assetsByExt[ext].count++; assetsByExt[ext].kb += Math.round(r.size / 1024); });

  const report = { url: URL_, loadMs, dom: { ...dom, tree: undefined, pcInfo: dom.pcInfo && { ...dom.pcInfo, entities: undefined } }, requests: resources.length, totalMB: +(resources.reduce((a, r) => a + r.size, 0) / 1048576).toFixed(1), byType, assetsByExt, jsCoverage: cov(js), cssCoverage: cov(css), consoleMsgs, errors };
  fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 2));
  fs.writeFileSync(path.join(OUT, 'resources.json'), JSON.stringify(resources, null, 2));
  await context.close();
  await browser.close();
  log(JSON.stringify(report, null, 1).slice(0, 15000));
})().catch(e => { console.error('ERR', e); process.exit(1); });
