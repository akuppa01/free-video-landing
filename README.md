# ASVA Group website

Static site (no build step) for ASVA Group property marketing films.
Deployed by Vercel from `main` (project `site-package`, preset "Other") and
also published by GitHub Pages from `main`. Branches get Vercel preview URLs.

## Pages

| Route | Purpose |
| --- | --- |
| `index.html` | Homepage: hero, selected work, value, process, offer, partners, FAQ |
| `pricing.html` | Package, payment terms, comparison, portfolio inquiry |
| `start.html` | Lead form route (embeds the existing Tally form `xX1qMy`) |
| `contact.html` | Start, portfolio pricing and white-label routes (`?topic=portfolio|partner`) |

## Where things live

- `assets/css/site.css`: design tokens and all styles
- `assets/js/offer-config.mjs`: prices, timeline, package contents, bundles flag (single source of truth)
- `assets/js/attribution.mjs`: UTM/referrer capture passed to Tally hidden fields
- `assets/js/track.mjs`: analytics hook (no vendor installed yet)
- `assets/js/main.mjs`, `assets/js/start.mjs`: page behavior
- `assets/media/`: optimized images generated from `assets/photos/`
- `docs/`: audit, research, asset register, handoff (not deployed, see `.vercelignore`)

Do not add a `package.json` or a `public/` folder: with the "Other" preset,
Vercel would then run a build or serve only `public/`.

## Run locally

```bash
npx serve -l 4173 --no-clipboard -c serve.json .
```

with a `serve.json` of `{"cleanUrls": false, "rewrites": [{"source": "/", "destination": "/index.html"}]}`
(`serve` otherwise strips `.html` and drops query strings, unlike Vercel).

## Tests

```bash
node --test "tests/unit/*.test.mjs"
```

Browser smoke tests (needs Playwright + Chromium installed anywhere):

```bash
PLAYWRIGHT_MODULE=/path/to/node_modules/playwright BASE_URL=http://localhost:4173 node tests/e2e/smoke.cjs
```

## Changing a price or timeline

Edit `assets/js/offer-config.mjs`, then update the matching `data-offer`
text in the HTML until `node --test "tests/unit/*.test.mjs"` passes.
