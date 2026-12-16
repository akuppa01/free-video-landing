// Lead form page. The existing Tally form remains the system of record;
// this page adds offer context, passes attribution as hidden-field
// parameters, and confirms submission on the page.
import { OFFER, money } from './offer-config.mjs';
import { readAttribution, normalizeOffer, buildFormSrc, tallyEventName } from './attribution.mjs';
import { track } from './track.mjs';

const TALLY_BASE = 'https://tally.so/embed/xX1qMy?alignLeft=1&hideTitle=1&transparentBackground=1&dynamicHeight=1';
const TALLY_SCRIPT = 'https://tally.so/widgets/embed.js';

const offer = normalizeOffer(new URLSearchParams(location.search).get('offer'));

const OFFER_COPY = {
  intro: { name: 'First property', price: money(OFFER.package.introPrice), note: 'Introductory rate, one per company. Preview before you pay.' },
  standard: { name: 'Additional property', price: money(OFFER.package.standardPrice), note: 'Standard launch pricing, per property.' },
  portfolio: { name: 'Portfolio pricing', price: 'Quote', note: 'Tell us roughly how many properties you market and we will follow up with options.' },
};

const sel = OFFER_COPY[/** @type {keyof typeof OFFER_COPY} */ (offer)];
const box = document.querySelector('[data-selected-offer]');
if (box) {
  box.querySelector('[data-so-name]').textContent = sel.name;
  box.querySelector('[data-so-price]').textContent = sel.price;
  box.querySelector('[data-so-note]').textContent = sel.note;
}

let attribution = {};
try { attribution = JSON.parse(sessionStorage.getItem('asva_attr') || 'null') || {}; } catch { /* ignore */ }
if (!Object.keys(attribution).length) attribution = readAttribution(location.href, document.referrer);

const iframe = /** @type {HTMLIFrameElement|null} */ (document.querySelector('iframe[data-tally-src]'));
if (iframe) {
  iframe.dataset.tallySrc = buildFormSrc(TALLY_BASE, attribution, offer);
  const load = () => {
    const w = /** @type {any} */ (window);
    if (w.Tally) { w.Tally.loadEmbeds(); return; }
    document.querySelectorAll('iframe[data-tally-src]:not([src])').forEach((el) => {
      /** @type {HTMLIFrameElement} */ (el).src = /** @type {HTMLIFrameElement} */ (el).dataset.tallySrc || '';
    });
  };
  const s = document.createElement('script');
  s.src = TALLY_SCRIPT;
  s.async = true;
  s.onload = load;
  s.onerror = load;
  document.body.appendChild(s);
}

let started = false;
const confirmation = /** @type {HTMLElement|null} */ (document.querySelector('[data-confirmation]'));
window.addEventListener('message', (e) => {
  if (e.origin !== 'https://tally.so') return;
  const name = tallyEventName(e.data);
  if (name === 'Tally.FormPageView' && !started) {
    started = true;
    track('lead_form_start', { offer });
  }
  if (name === 'Tally.FormSubmitted') {
    // Payload contains the visitor's answers; it is deliberately not read.
    track('lead_submitted', { offer });
    if (confirmation) {
      confirmation.hidden = false;
      confirmation.focus();
    }
  }
});
