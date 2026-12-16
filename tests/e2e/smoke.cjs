// Browser smoke tests. Requires Playwright with Chromium, kept out of the repo
// so Vercel's static build is unaffected:
//   npx serve -l 4173 .                    (in one terminal)
//   PLAYWRIGHT_MODULE=/path/to/node_modules/playwright BASE_URL=http://localhost:4173 node tests/e2e/smoke.cjs
// It never submits the real Tally form; submission is simulated with a
// postMessage that mirrors Tally's documented event shape.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const BASE = (process.env.BASE_URL || 'http://localhost:4173').replace(/\/$/, '');
const PAGES = ['/', '/pricing.html', '/start.html', '/contact.html'];
const WIDTHS = [375, 768, 1024, 1440];
const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok, detail }); console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? '  ' + detail : '')); };

async function ctx(browser, width) {
  return browser.newContext({ viewport: { width, height: width < 800 ? 812 : 900 }, isMobile: width < 800, hasTouch: width < 800 });
}

(async () => {
  const browser = await chromium.launch();

  // 1. Layout at every width
  for (const w of WIDTHS) {
    const c = await ctx(browser, w);
    const page = await c.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/tally|youtube|fonts\.g/i.test(m.text())) errors.push(m.text()); });
    for (const p of PAGES) {
      await page.goto(BASE + p, { waitUntil: 'load' });
      const o = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
      check(`no horizontal overflow ${p} @${w}`, o.sw <= o.cw, o.sw + ' vs ' + o.cw);
      const navVisible = await page.locator('.primary-nav').isVisible();
      const toggleVisible = await page.locator('[data-menu-open]').isVisible();
      check(`nav mode ${p} @${w}`, w < 900 ? (!navVisible && toggleVisible) : (navVisible && !toggleVisible));
    }
    check(`no script errors @${w}`, errors.length === 0, errors.join(' | '));
    await c.close();
  }

  // 2. Mobile menu: open, focus inside, Escape closes and returns focus
  {
    const c = await ctx(browser, 375); const page = await c.newPage();
    await page.goto(BASE + '/', { waitUntil: 'load' });
    await page.locator('[data-menu-open]').focus();
    await page.keyboard.press('Enter');
    const open = await page.evaluate(() => document.getElementById('menu-dialog').open);
    const focusInside = await page.evaluate(() => document.getElementById('menu-dialog').contains(document.activeElement));
    check('mobile menu opens with keyboard', open && focusInside);
    check('menu toggle reports expanded', (await page.locator('[data-menu-open]').getAttribute('aria-expanded')) === 'true');
    await page.keyboard.press('Escape');
    const closed = await page.evaluate(() => !document.getElementById('menu-dialog').open);
    const focusBack = await page.evaluate(() => document.activeElement && document.activeElement.hasAttribute('data-menu-open'));
    check('Escape closes menu and returns focus', closed && focusBack);
    // menu link navigates and closes
    await page.locator('[data-menu-open]').click();
    await page.locator('#menu-dialog a[href="./#process"]').click();
    await page.waitForTimeout(400);
    check('menu link closes menu', await page.evaluate(() => !document.getElementById('menu-dialog').open));
    await c.close();
  }

  // 3. Film dialog: iframe only created on tap, removed on close
  for (const w of [375, 1440]) {
    const c = await ctx(browser, w); const page = await c.newPage();
    await page.goto(BASE + '/', { waitUntil: 'load' });
    check(`no video iframe before interaction @${w}`, (await page.locator('#film-dialog iframe').count()) === 0);
    await page.locator('.hero__play').click();
    const src = await page.locator('#film-dialog iframe').getAttribute('src');
    check(`film opens with autoplay iframe @${w}`, /youtube-nocookie\.com\/embed\/0sU4fHYD-rc\?autoplay=1/.test(src || ''), src || 'none');
    check(`film dialog is modal and focused @${w}`, await page.evaluate(() => { const d = document.getElementById('film-dialog'); return d.open && d.contains(document.activeElement); }));
    await page.keyboard.press('Escape');
    await page.waitForTimeout(250); // the dialog 'close' event is dispatched asynchronously
    check(`Escape stops film (iframe removed) @${w}`, (await page.locator('#film-dialog iframe').count()) === 0);
    check(`focus returns to play control @${w}`, await page.evaluate(() => document.activeElement && document.activeElement.classList.contains('hero__play')));
    await page.locator('.work-tile').scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    check(`work poster loads after scroll @${w}`, await page.evaluate(() => document.querySelector('.work-tile img').naturalWidth > 0));
    await c.close();
  }

  // 4. CTA destinations
  {
    const c = await ctx(browser, 1440); const page = await c.newPage();
    for (const p of PAGES) {
      await page.goto(BASE + p, { waitUntil: 'load' });
      const hrefs = await page.$$eval('[data-cta]', (els) => els.map((e) => e.getAttribute('href')));
      const bad = hrefs.filter((h) => !/^(start\.html\?offer=(intro|standard|portfolio)|contact\.html\?topic=(portfolio|partner)#\w+)$/.test(h || ''));
      check(`CTAs route to the lead flow ${p}`, bad.length === 0, bad.join(', '));
    }
    await c.close();
  }

  // 5. Attribution flows from landing page into the form's hidden fields
  {
    const c = await ctx(browser, 1440); const page = await c.newPage();
    await page.goto(BASE + '/?utm_source=linkedin&utm_medium=social&utm_campaign=launch_test', { waitUntil: 'load' });
    await page.locator('.hero [data-cta="hero"]').click();
    await page.waitForURL(/start/);
    await page.waitForFunction(() => { const f = document.querySelector('iframe[data-tally-src]'); return f && f.getAttribute('src'); }, null, { timeout: 15000 });
    const src = await page.locator('iframe[data-tally-src]').getAttribute('src');
    const u = new URL(src);
    check('form iframe points at the existing Tally form', u.hostname === 'tally.so' && u.pathname.includes('xX1qMy'), u.origin + u.pathname);
    check('utm_source reaches form', u.searchParams.get('utm_source') === 'linkedin');
    check('utm_campaign reaches form', u.searchParams.get('utm_campaign') === 'launch_test');
    check('landing_page reaches form', u.searchParams.get('landing_page') === '/');
    check('offer reaches form', u.searchParams.get('offer') === 'intro');

    // 6. Simulated submission: confirmation and tracking without personal data
    await page.evaluate(() => { window.__events = []; window.addEventListener('asva:track', (e) => window.__events.push(e.detail)); });
    const fake = JSON.stringify({ event: 'Tally.FormSubmitted', payload: { formId: 'xX1qMy', fields: [{ title: 'Email', answer: { value: 'test@example.com' } }] } });
    await page.evaluate((data) => window.dispatchEvent(new MessageEvent('message', { data, origin: 'https://evil.example' })), fake);
    check('spoofed-origin message is ignored', await page.locator('[data-confirmation]').isHidden());
    await page.evaluate((data) => window.dispatchEvent(new MessageEvent('message', { data, origin: 'https://tally.so' })), fake);
    check('confirmation shown after submission', await page.locator('[data-confirmation]').isVisible());
    const confirmText = await page.locator('[data-confirmation]').innerText();
    check('confirmation copy matches brief', confirmText.includes("We received your request. We'll confirm photo suitability, scope and timing before production."));
    const events = await page.evaluate(() => window.__events);
    check('lead_submitted tracked once', events.filter((e) => e.event === 'lead_submitted').length === 1, JSON.stringify(events));
    check('tracking payload has no personal data', !JSON.stringify(events).includes('example.com'));
    await c.close();
  }

  // 7. Offer selection and contact routing
  {
    const c = await ctx(browser, 375); const page = await c.newPage();
    await page.goto(BASE + '/start.html?offer=portfolio', { waitUntil: 'load' });
    check('portfolio offer shown on start page', (await page.locator('[data-so-name]').innerText()) === 'Portfolio pricing');
    await page.goto(BASE + '/start.html?offer=bogus', { waitUntil: 'load' });
    check('unknown offer falls back to first property', (await page.locator('[data-so-name]').innerText()) === 'First property');
    await page.goto(BASE + '/contact.html?topic=partner#partner', { waitUntil: 'load' });
    check('partner route highlighted', await page.locator('#partner').evaluate((el) => el.classList.contains('is-active')));
    const mail = await page.locator('#partner a.btn').getAttribute('href');
    check('partner email prefilled with requested fields', /Agency.*Website.*monthly%20volume/.test(mail));
    await c.close();
  }

  // 8. Keyboard entry and FAQ
  {
    const c = await ctx(browser, 1440); const page = await c.newPage();
    await page.goto(BASE + '/', { waitUntil: 'load' });
    await page.keyboard.press('Tab');
    check('first Tab reaches skip link', await page.evaluate(() => document.activeElement.classList.contains('skip-link')));
    const faq = page.locator('#faq details').first();
    await faq.locator('summary').click();
    check('FAQ item expands', await faq.evaluate((d) => d.open));
    await c.close();
  }

  // 9. Core Web Vitals (local server, no throttling: indicative only)
  for (const w of [375, 1440]) {
    const c = await ctx(browser, w); const page = await c.newPage();
    await page.addInitScript(() => {
      window.__lcp = 0; window.__cls = 0;
      new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
      new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
    });
    await page.goto(BASE + '/', { waitUntil: 'load' });
    await page.waitForTimeout(2500);
    const v = await page.evaluate(() => ({ lcp: Math.round(window.__lcp), cls: +window.__cls.toFixed(3) }));
    check(`LCP < 2500ms @${w}`, v.lcp > 0 && v.lcp < 2500, v.lcp + 'ms');
    check(`CLS < 0.1 @${w}`, v.cls < 0.1, String(v.cls));
    await c.close();
  }

  await browser.close();
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  process.exit(failed.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
