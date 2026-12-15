// Static checks across every page: SEO basics, accessibility basics, links,
// offer copy matching assets/js/offer-config.mjs, and retired claims.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { OFFER, TEXT } from '../../assets/js/offer-config.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const PAGES = ['index.html', 'pricing.html', 'start.html', 'contact.html'];
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const decode = (s) => s.replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const visibleText = (html) => html
  .replace(/<script[\s\S]*?<\/script>/g, '')
  .replace(/<style[\s\S]*?<\/style>/g, '')
  .replace(/<!--[\s\S]*?-->/g, '');

for (const page of PAGES) {
  const html = read(page);

  test(`${page}: document basics`, () => {
    assert.match(html, /<html lang="en">/);
    assert.match(html, /<meta name="viewport" content="width=device-width, initial-scale=1">/);
    assert.match(html, /<title>[^<]{10,}<\/title>/);
    assert.match(html, /<meta name="description" content="[^"]{50,}">/);
    assert.match(html, /<link rel="canonical" href="https:\/\/asva-video\.vercel\.app\/[^"]*">/);
    assert.match(html, /<meta property="og:image" content="https:\/\/[^"]+">/);
    assert.equal((html.match(/<h1[\s>]/g) || []).length, 1, 'exactly one h1');
    assert.match(html, /<a class="skip-link" href="#main">/);
    assert.match(html, /<main id="main"/);
  });

  test(`${page}: images have alt text and dimensions`, () => {
    for (const tag of html.match(/<img\b[^>]*>/g) || []) {
      assert.match(tag, /\salt="[^"]*"/, 'missing alt: ' + tag);
      assert.match(tag, /\swidth="\d+"/, 'missing width: ' + tag);
      assert.match(tag, /\sheight="\d+"/, 'missing height: ' + tag);
    }
  });

  test(`${page}: internal links and assets resolve`, () => {
    const refs = [...html.matchAll(/\s(?:href|src|data-tally-src)="([^"]+)"/g)].map((m) => m[1]);
    for (const raw of refs) {
      if (/^(https?:|mailto:|tel:|#)/.test(raw)) continue;
      let path = raw.replace(/&amp;/g, '&').split('#')[0].split('?')[0];
      if (path === './' || path === '') path = 'index.html';
      assert.ok(existsSync(join(ROOT, path)), `${page} links to missing ${raw}`);
    }
  });

  test(`${page}: new-tab links are safe`, () => {
    for (const tag of html.match(/<a\b[^>]*target="_blank"[^>]*>/g) || []) {
      assert.match(tag, /rel="[^"]*noopener[^"]*"/, tag);
    }
  });

  test(`${page}: offer copy matches offer-config.mjs`, () => {
    for (const m of html.matchAll(/data-offer="(\w+)"[^>]*>([^<]*)</g)) {
      const [, key, text] = m;
      assert.ok(key in TEXT, `unknown data-offer key ${key}`);
      assert.equal(decode(text), TEXT[key], `${page} data-offer="${key}"`);
    }
    for (const m of html.matchAll(/data-offer-list="(\w+)">([\s\S]*?)<\/ul>/g)) {
      const items = [...m[2].matchAll(/<li>([\s\S]*?)<\/li>/g)].map((x) => decode(x[1]));
      assert.deepEqual(items, OFFER.package[m[1]], `${page} list ${m[1]}`);
    }
  });

  test(`${page}: retired or unapproved claims are absent`, () => {
    const text = visibleText(html);
    const banned = [
      [/free video/i, 'free-video framing'],
      [/48 hours|about 2 days|in 2 days/i, 'old turnaround promise'],
      [/\$149|\$89|\$59\b/, 'old pricing'],
      [/Highland/i, 'street address'],
      [/no cost, no catch/i, 'old trial copy'],
      [/rent faster|more leads|guarantee(d)? (results|leases)/i, 'outcome promise'],
      [/—/, 'em dash (owner style rule)'],
    ];
    for (const [re, label] of banned) assert.doesNotMatch(text, re, `${page}: ${label}`);
  });
}

test('every page is in the sitemap', () => {
  const sitemap = read('sitemap.xml');
  for (const page of PAGES) {
    const loc = page === 'index.html' ? 'https://asva-video.vercel.app/' : 'https://asva-video.vercel.app/' + page;
    assert.ok(sitemap.includes('<loc>' + loc + '</loc>'), loc);
  }
});

test('internal docs and tests are excluded from deployment', () => {
  const ignore = read('.vercelignore');
  for (const p of ['docs', 'tests']) assert.match(ignore, new RegExp('^' + p + '$', 'm'));
});

test('no package.json or public/ dir (would change the Vercel "Other" preset build)', () => {
  assert.equal(existsSync(join(ROOT, 'package.json')), false);
  assert.equal(existsSync(join(ROOT, 'public')), false);
});

test('bundles stay disabled until the owner approves terms', () => {
  assert.equal(OFFER.bundles.enabled, false);
});
