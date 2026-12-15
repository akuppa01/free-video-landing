# ASVA website audit (Phase 0)

Audited on 2026-12-14, before any redesign changes, at commit `57e5744` on `main`.

## Stack and repository

- Plain static HTML: `index.html`, `pricing.html`, `contact.html`, one stylesheet `assets/site.css`, inline `<script>` blocks.
- No framework, no `package.json`, no build step, no lint, no type checking, no tests. The baseline "build" is the files themselves.
- Repository `akuppa01/free-video-landing` is **public**: anything committed, including `docs/`, is publicly readable on GitHub.
- No environment variables, secrets, API keys or `.env` files are used anywhere.
- `.claude/launch.json` (local preview config) and `.vercel/` (CLI link, gitignored) were left untouched.

## Hosting and deployment

| Host | Source | URL | Notes |
| --- | --- | --- | --- |
| Vercel project `site-package` (team `aditya-ks-projects-89027c29`) | Git integration, `main` branch, root `.` | `https://asva-video.vercel.app` | Framework preset "Other". If a `package.json` appears, Vercel runs `npm run build`; if a `public/` folder appears, only it is served. Both are avoided and enforced by a test. Branch pushes get protected preview URLs (Vercel Authentication). |
| GitHub Pages | `main`, `/` (legacy build) | `https://akuppa01.github.io/free-video-landing/` | A second production copy of the same site. It ignores `.vercelignore`, so it publishes everything in the repo. See decisions. |

Production at the time of audit: deployment `site-package-myy7wvmfn` (commit `57e5744`).

## Integrations traced end to end

| Integration | Where | Finding |
| --- | --- | --- |
| Lead form | `contact.html` (iframe `data-tally-src` + Tally `embed.js` loader) | Tally form `xX1qMy`. The only lead capture on the site. |
| CRM | none in code | No CRM API, webhook or database in the repo. Where Tally sends responses (email notifications, Google Sheets, other) is configured inside the Tally account and could not be inspected from here. |
| Booking | none | Earlier Calendly links had already been removed. |
| Payments | none | No processor, checkout or invoice integration. |
| Email | `mailto:` links only | No transactional email. |
| Analytics | none | No tag manager, analytics script or consent banner. |
| Auth, admin, webhooks, database | none | Nothing to preserve. |
| Video | YouTube `0sU4fHYD-rc` via `iframe_api` | Autoplaying muted preview iframe loaded on every homepage view, plus a modal player. |

### Tally form `xX1qMy` (read from the public form, not submitted)

Page 1 fields, in order: Link to your listing (required), Your name (required), Email (required), Phone number (required), Company name (optional), How many properties do you manage? (required: Just this one, 2-5, 6-20, 21-50, +50), Anything else I should know? (optional). The form shows "Page 1 of 2"; page 2 was not visible.

- Intro text: "Fill this out and I'll build your free walkthrough video in about 48 hours. No cost, no catch."
- Submit button: "Send My Free Video Request".
- No hidden fields, so no source, campaign or offer attribution is captured today.
- Both texts contradict the new offer ($75, 7-business-day preview target). **This is the main launch blocker; it can only be changed inside Tally.**

Submission path: visitor fills the embedded form, Tally stores the response, and Tally's own notifications or integrations (unknown) deliver it. The site itself saw no submission event and recorded nothing.

## Assets

- `assets/photos/photo-01..20.jpg`: 20 photos, 1200 x 798 px. Per the original README they were downloaded from franklinwest.com's image host for a listing. **No license or permission is recorded.** See `docs/asset-register.md`.
- `assets/asva-logo.png` (1128 x 536, transparent, navy `#30388A` mark).
- `assets/aditya-headshot.jpg` (EXIF stripped in an earlier session).
- One film: YouTube `0sU4fHYD-rc`, about 61 seconds, built from those photos.

## Baseline quality

- Screenshots: `docs/screenshots/before-home-1440.jpg`, `before-home-375.jpg` (full set in the session scratchpad).
- No horizontal overflow at 375, 768, 1024 or 1440 px on any page.
- No canonical URLs, Open Graph tags, sitemap, robots file or structured data.
- Copy issues against the brief: "free video" framing, "about 2 days" turnaround, old tiers ($149, $89, $59), "rent faster" outcome language, and unsourced statistics (87% more views, 300% more likely, 1 in 4 renters, Greystar claim).
- Friction: three identical "Get My Free Video" buttons on one page, no dedicated lead route (the form lived on a generic contact page), no proof beyond one demo.
- Mobile: the modal film previously showed a black screen on some phones (addressed in the last session by creating the player on tap, but never verified on a real iPhone).
