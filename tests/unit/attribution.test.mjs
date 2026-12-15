import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  cleanValue, normalizeOffer, readAttribution, mergeFirstTouch, buildFormSrc, tallyEventName,
} from '../../assets/js/attribution.mjs';

test('captures UTM parameters and ignores other query params', () => {
  const a = readAttribution('https://asva-video.vercel.app/?utm_source=linkedin&utm_campaign=q1&gclid=abc&foo=bar', '');
  assert.equal(a.utm_source, 'linkedin');
  assert.equal(a.utm_campaign, 'q1');
  assert.equal(a.gclid, undefined);
  assert.equal(a.foo, undefined);
  assert.equal(a.landing_page, '/');
});

test('drops values that look like personal data', () => {
  assert.equal(cleanValue('jane@example.com'), '');
  assert.equal(cleanValue('972-742-4637'), '');
  assert.equal(cleanValue('<script>'), '');
  assert.equal(cleanValue('newsletter'), 'newsletter');
  const a = readAttribution('https://x.test/?utm_source=jane%40example.com&utm_medium=email', '');
  assert.equal(a.utm_source, undefined);
  assert.equal(a.utm_medium, 'email');
});

test('referrer is reduced to an external hostname', () => {
  const ext = readAttribution('https://asva-video.vercel.app/pricing.html', 'https://www.google.com/search?q=private+query');
  assert.equal(ext.referrer, 'www.google.com');
  const internal = readAttribution('https://asva-video.vercel.app/start.html', 'https://asva-video.vercel.app/');
  assert.equal(internal.referrer, undefined);
  const bad = readAttribution('https://asva-video.vercel.app/', 'not a url');
  assert.equal(bad.referrer, undefined);
});

test('first touch is kept across internal page views', () => {
  const first = { utm_source: 'linkedin', landing_page: '/' };
  const later = { landing_page: '/start.html' };
  assert.deepEqual(mergeFirstTouch(first, later), first);
  assert.deepEqual(mergeFirstTouch(null, later), later);
  const sourced = { referrer: 'www.google.com', landing_page: '/pricing.html' };
  assert.deepEqual(mergeFirstTouch({ landing_page: '/' }, sourced), sourced);
});

test('offer is limited to known values', () => {
  assert.equal(normalizeOffer('portfolio'), 'portfolio');
  assert.equal(normalizeOffer('STANDARD'), 'standard');
  assert.equal(normalizeOffer('free'), 'intro');
  assert.equal(normalizeOffer(undefined), 'intro');
});

test('form src carries only allowed, clean attribution plus offer', () => {
  const src = buildFormSrc('https://tally.so/embed/xX1qMy?alignLeft=1', {
    utm_source: 'linkedin', referrer: 'www.google.com', landing_page: '/', email: 'jane@example.com', utm_term: 'a@b.co',
  }, 'standard');
  const u = new URL(src);
  assert.equal(u.searchParams.get('alignLeft'), '1');
  assert.equal(u.searchParams.get('utm_source'), 'linkedin');
  assert.equal(u.searchParams.get('referrer'), 'www.google.com');
  assert.equal(u.searchParams.get('landing_page'), '/');
  assert.equal(u.searchParams.get('offer'), 'standard');
  assert.equal(u.searchParams.get('email'), null);
  assert.equal(u.searchParams.get('utm_term'), null);
});

test('Tally events are recognised by name without reading answers', () => {
  const submitted = JSON.stringify({ event: 'Tally.FormSubmitted', payload: { fields: [{ answer: { value: 'jane@example.com' } }] } });
  assert.equal(tallyEventName(submitted), 'Tally.FormSubmitted');
  assert.equal(tallyEventName('{"event":"Tally.FormPageView","payload":{"page":2}}'), 'Tally.FormPageView');
  assert.equal(tallyEventName('prefix Tally.FormLoaded'), 'Tally.FormLoaded');
  assert.equal(tallyEventName({ event: 'Tally.FormSubmitted' }), null);
  assert.equal(tallyEventName('{"event":"other"}'), null);
});
