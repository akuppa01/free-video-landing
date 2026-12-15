// Analytics hook. No analytics vendor is installed on this site yet (see
// docs/asva-audit.md), so events are pushed to window.dataLayer if a tag
// manager is added later, and always dispatched as an 'asva:track' DOM event.
// Only allow-listed, non-personal properties are ever sent.

export const EVENTS = [
  'primary_cta_click',
  'portfolio_play',
  'lead_form_start',
  'lead_submitted',
  'partner_inquiry',
];

const ALLOWED_PROPS = ['location', 'offer', 'work', 'topic'];

/**
 * @param {string} name
 * @param {Record<string, unknown>} [props]
 * @returns {{event: string} & Record<string,string>|null}
 */
export function buildEvent(name, props = {}) {
  if (!EVENTS.includes(name)) return null;
  /** @type {Record<string,string>} */
  const clean = {};
  for (const key of ALLOWED_PROPS) {
    const v = props[key];
    if (typeof v === 'string' && /^[\w-]{1,40}$/.test(v)) clean[key] = v;
  }
  return { event: name, ...clean };
}

/**
 * @param {string} name
 * @param {Record<string, unknown>} [props]
 */
export function track(name, props) {
  const evt = buildEvent(name, props);
  if (!evt || typeof window === 'undefined') return;
  const w = /** @type {any} */ (window);
  if (Array.isArray(w.dataLayer)) w.dataLayer.push(evt);
  window.dispatchEvent(new CustomEvent('asva:track', { detail: evt }));
}
