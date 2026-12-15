// Single source of truth for offer, pricing and timeline copy.
// Pages ship the same text as static HTML (for no-JS visitors and search
// engines); tests/unit/site.test.mjs fails if the HTML drifts from this file.
// To change a price or a timeline: edit here, then update the HTML until the
// tests pass. Launch hypotheses from the brief; owner to confirm before production.

/**
 * @typedef {Object} Bundle
 * @property {number} properties  Number of property films included.
 * @property {number} price        Total prepaid price in USD.
 */

/**
 * @typedef {Object} OfferConfig
 * @property {string} currency
 * @property {{ name: string, introPrice: number, standardPrice: number,
 *              lengthText: string, maxPhotos: number,
 *              includes: string[], excludes: string[] }} package
 * @property {{ firstPreviewBusinessDays: number }} timeline
 * @property {{ enabled: boolean, validityDays: number, items: Bundle[] }} bundles
 * @property {string[]} offers  Allowed values for the ?offer= parameter.
 */

/** @type {OfferConfig} */
export const OFFER = {
  currency: 'USD',
  package: {
    name: 'Cinematic Listing Package',
    introPrice: 75,
    standardPrice: 150,
    lengthText: '30 to 60 seconds',
    maxPhotos: 12,
    includes: [
      'One edited property film, 30 to 60 seconds, from up to 12 suitable photos of one property or unit',
      'Landscape 16:9 and vertical 9:16 exports of the same edit, 1080p where source quality allows',
      'Your company branding with a simple intro and outro',
      'Commercially licensed music',
      'One ready-to-publish caption',
      'One consolidated revision round within scope',
    ],
    excludes: [
      'Custom voiceover',
      'Filming or new photography',
      'Social posting or ad management',
      'Additional properties or major creative rework (quoted separately)',
    ],
  },
  timeline: { firstPreviewBusinessDays: 7 },
  // Prepaid bundles stay off until the owner confirms costs and terms.
  bundles: {
    enabled: false,
    validityDays: 90,
    items: [
      { properties: 3, price: 399 },
      { properties: 5, price: 625 },
      { properties: 10, price: 1150 },
    ],
  },
  offers: ['intro', 'standard', 'portfolio'],
};

/** @param {number} n */
export const money = (n) => '$' + n.toLocaleString('en-US');

/** Flat map used by [data-offer="key"] elements in the HTML. */
export const TEXT = {
  packageName: OFFER.package.name,
  introPrice: money(OFFER.package.introPrice),
  standardPrice: money(OFFER.package.standardPrice),
  previewDays: OFFER.timeline.firstPreviewBusinessDays + ' business days',
  maxPhotos: String(OFFER.package.maxPhotos),
  lengthText: OFFER.package.lengthText,
};

/**
 * Replace the text of every [data-offer] element with the configured value.
 * @param {ParentNode} root
 */
export function applyOfferText(root) {
  root.querySelectorAll('[data-offer]').forEach((el) => {
    const key = el.getAttribute('data-offer');
    if (key && Object.prototype.hasOwnProperty.call(TEXT, key)) {
      el.textContent = TEXT[/** @type {keyof typeof TEXT} */ (key)];
    }
  });
}
