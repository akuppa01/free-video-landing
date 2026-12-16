import { applyOfferText, OFFER, money } from './offer-config.mjs';
import { readAttribution, mergeFirstTouch } from './attribution.mjs';
import { track } from './track.mjs';

const ATTR_KEY = 'asva_attr';

/** Portfolio films. Only published, genuine outputs belong here. */
export const WORKS = {
  apartment: {
    youtubeId: '0sU4fHYD-rc',
    title: 'Apartment Rental, Pittsburgh, PA',
  },
};

applyOfferText(document);

// ---- First-touch attribution (session only, no personal data) ----
try {
  const stored = JSON.parse(sessionStorage.getItem(ATTR_KEY) || 'null');
  const merged = mergeFirstTouch(stored, readAttribution(location.href, document.referrer));
  sessionStorage.setItem(ATTR_KEY, JSON.stringify(merged));
} catch { /* storage unavailable: the form page falls back to the current URL */ }

// ---- Header border on scroll ----
const header = document.querySelector('.site-header');
if (header) {
  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
}

// ---- Mobile menu (native <dialog>: inert page, Escape closes, focus returns) ----
const menu = /** @type {HTMLDialogElement|null} */ (document.getElementById('menu-dialog'));
const menuToggle = document.querySelector('[data-menu-open]');
if (menu && menuToggle && typeof menu.showModal === 'function') {
  menuToggle.addEventListener('click', () => {
    menu.showModal();
    menuToggle.setAttribute('aria-expanded', 'true');
  });
  menu.addEventListener('close', () => {
    menuToggle.setAttribute('aria-expanded', 'false');
    /** @type {HTMLElement} */ (menuToggle).focus();
  });
  menu.querySelectorAll('[data-menu-close], a').forEach((el) =>
    el.addEventListener('click', () => menu.close())
  );
}

// ---- CTA and inquiry tracking ----
document.addEventListener('click', (e) => {
  const target = /** @type {Element} */ (e.target);
  const cta = target.closest('[data-cta]');
  if (cta) track('primary_cta_click', { location: cta.getAttribute('data-cta') || '', offer: cta.getAttribute('data-cta-offer') || '' });
  const tracked = target.closest('[data-track]');
  if (tracked) track(tracked.getAttribute('data-track') || '', { topic: tracked.getAttribute('data-topic') || '' });
});

// ---- Film dialog: iframe is created on the tap that opens it ----
const film = /** @type {HTMLDialogElement|null} */ (document.getElementById('film-dialog'));
if (film && typeof film.showModal === 'function') {
  const frame = film.querySelector('.film-dialog__frame');
  const titleEl = film.querySelector('.film-dialog__title');
  const ytLink = /** @type {HTMLAnchorElement|null} */ (film.querySelector('[data-film-link]'));
  /** @type {HTMLElement|null} */
  let opener = null;

  document.querySelectorAll('[data-film]').forEach((btn) => {
    // Play controls are real YouTube links, so they still work without JS.
    btn.addEventListener('click', (e) => {
      const id = btn.getAttribute('data-film') || '';
      const work = WORKS[/** @type {keyof typeof WORKS} */ (id)];
      if (!work || !frame) return;
      e.preventDefault();
      opener = /** @type {HTMLElement} */ (btn);
      const iframe = document.createElement('iframe');
      iframe.src = 'https://www.youtube-nocookie.com/embed/' + work.youtubeId +
        '?autoplay=1&rel=0&playsinline=1&modestbranding=1';
      iframe.title = work.title + ' (demonstration film)';
      iframe.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media';
      iframe.allowFullscreen = true;
      frame.replaceChildren(iframe);
      if (titleEl) titleEl.textContent = work.title;
      if (ytLink) ytLink.href = 'https://www.youtube.com/watch?v=' + work.youtubeId;
      film.showModal();
      track('portfolio_play', { work: id });
    });
  });

  film.addEventListener('close', () => {
    if (frame) frame.replaceChildren(); // removing the iframe stops playback
    if (opener) opener.focus();
  });
  film.querySelector('[data-film-close]')?.addEventListener('click', () => film.close());
  // Click on the backdrop closes the dialog.
  film.addEventListener('click', (e) => { if (e.target === film) film.close(); });
}

// ---- Contact page: highlight the requested route (?topic=portfolio|partner|start) ----
const topic = new URLSearchParams(location.search).get('topic');
if (topic) {
  const route = document.querySelector('[data-route="' + CSS.escape(topic) + '"]');
  if (route) {
    route.classList.add('is-active');
    route.scrollIntoView({ block: 'center' });
  }
}

// ---- Prepaid bundles (disabled until the owner confirms terms) ----
const bundleBox = document.querySelector('[data-bundles]');
if (bundleBox && OFFER.bundles.enabled) {
  const list = bundleBox.querySelector('ul');
  if (list) {
    list.replaceChildren(...OFFER.bundles.items.map((b) => {
      const li = document.createElement('li');
      li.innerHTML = '<strong></strong><br><span class="muted small"></span>';
      li.querySelector('strong').textContent = b.properties + ' properties, ' + money(b.price);
      li.querySelector('span').textContent = 'Credits valid ' + OFFER.bundles.validityDays + ' days from purchase';
      return li;
    }));
  }
  bundleBox.hidden = false;
}
