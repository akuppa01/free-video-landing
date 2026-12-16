// Attribution capture for the lead form. Pure functions, unit tested in
// tests/unit/attribution.test.mjs. Nothing here stores or forwards personal
// data: values that look like emails or phone numbers are dropped, and the
// referrer is reduced to a hostname.

export const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];
export const OFFERS = ['intro', 'standard', 'portfolio'];
export const DEFAULT_OFFER = 'intro';

const EMAIL_RE = /[^\s@]+@[^\s@]+\.[^\s@]+/;
const PHONE_RE = /\d[\d\s().-]{7,}\d/;
const SAFE_RE = /^[\w .:/+-]+$/;

/**
 * Keep a value only if it is short, plain, and not personal data.
 * @param {unknown} value
 * @returns {string}
 */
export function cleanValue(value) {
  if (typeof value !== 'string') return '';
  const v = value.trim().slice(0, 100);
  if (!v || EMAIL_RE.test(v) || PHONE_RE.test(v) || !SAFE_RE.test(v)) return '';
  return v;
}

/**
 * @param {unknown} value
 * @returns {string} one of OFFERS
 */
export function normalizeOffer(value) {
  const v = typeof value === 'string' ? value.trim().toLowerCase() : '';
  return OFFERS.includes(v) ? v : DEFAULT_OFFER;
}

/**
 * Read campaign parameters, external referrer host and landing path.
 * @param {string} href       Current page URL.
 * @param {string} referrer   document.referrer.
 * @returns {Record<string,string>}
 */
export function readAttribution(href, referrer) {
  const url = new URL(href);
  /** @type {Record<string,string>} */
  const out = {};
  for (const key of UTM_KEYS) {
    const v = cleanValue(url.searchParams.get(key));
    if (v) out[key] = v;
  }
  if (referrer) {
    try {
      const ref = new URL(referrer);
      if (ref.hostname && ref.hostname !== url.hostname) out.referrer = ref.hostname;
    } catch { /* ignore malformed referrer */ }
  }
  out.landing_page = url.pathname.slice(0, 100);
  return out;
}

/**
 * First-touch wins for the session: once a visit has campaign or referrer
 * data, later internal page views don't overwrite it.
 * @param {Record<string,string>|null} stored
 * @param {Record<string,string>} current
 */
export function mergeFirstTouch(stored, current) {
  const hasSource = (a) => !!a && (UTM_KEYS.some((k) => a[k]) || !!a.referrer);
  if (hasSource(stored)) return stored;
  if (hasSource(current)) return current;
  return stored && stored.landing_page ? stored : current;
}

/**
 * Append attribution and offer as query parameters for Tally hidden fields.
 * Tally saves a parameter only if the form has a Hidden field with that name.
 * @param {string} base
 * @param {Record<string,string>} attribution
 * @param {string} offer
 */
export function buildFormSrc(base, attribution, offer) {
  const url = new URL(base);
  for (const [k, v] of Object.entries(attribution || {})) {
    const clean = cleanValue(v);
    if (clean && (UTM_KEYS.includes(k) || k === 'referrer' || k === 'landing_page')) url.searchParams.set(k, clean);
  }
  url.searchParams.set('offer', normalizeOffer(offer));
  return url.toString();
}

/**
 * Parse a Tally postMessage. Returns only the event name, never answers.
 * @param {unknown} data
 * @returns {string|null}
 */
export function tallyEventName(data) {
  if (typeof data !== 'string' || !data.includes('Tally.')) return null;
  try {
    const parsed = JSON.parse(data);
    const name = parsed && typeof parsed.event === 'string' ? parsed.event : null;
    if (name && name.startsWith('Tally.')) return name;
  } catch { /* fall through to substring detection */ }
  for (const name of ['Tally.FormSubmitted', 'Tally.FormPageView', 'Tally.FormLoaded']) {
    if (data.includes(name)) return name;
  }
  return null;
}
