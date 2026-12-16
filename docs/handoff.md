# Redesign handoff

Branch: `redesign/film-studio`, merged to `main` on 2026-12-15 with owner approval. asvagroup.org and www redirect (308) to https://pm.asvagroup.org, which serves this project's production build and is the canonical URL. asva-video.vercel.app serves the same build. Rollback: promote the previous production deployment `site-package-myy7wvmfn` in Vercel, or `git revert -m 1 <merge commit>` on `main`.

Preview (always the latest commit on this branch): https://site-package-git-redesign-fi-686846-aditya-ks-projects-89027c29.vercel.app , currently deployment `site-package-j0abmc45g`. It is behind Vercel Authentication, so sign in to Vercel to view it.

## Launch blockers (production should wait for these)

1. **Tally form copy contradicts the site.** The embedded form says "free walkthrough video in about 48 hours. No cost, no catch" and the button says "Send My Free Video Request". Fix in Tally (steps below).
2. **Rights to the demonstration photos are unverified** (`docs/asset-register.md`).
3. **No privacy policy or terms.** The site collects names, emails and phone numbers; the brief's footer calls for both. These need legal text you approve, so none were invented.

## Tally changes to make (form `xX1qMy`)

1. Intro text: "Tell us about one property. We'll confirm photo suitability, scope and timing before production."
2. Submit button: "Send request".
3. Make **Phone number** and **Link to your listing** optional; make **Company name** required; label Email "Business email" (all per brief).
4. Add Hidden fields named exactly: `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content`, `referrer`, `landing_page`, `offer`. The site already sends these; Tally discards them until the fields exist.
5. Thank-you text: "We received your request. We'll confirm photo suitability, scope and timing before production." (The site also shows this on the page.)
6. Optional step 2 (brief, Phase 6): a file upload for photos and logo, a property details field, orientation/branding preferences, and a required checkbox when files are uploaded: "I confirm I have the rights to these photos and logo and agree to AI-assisted processing." Tally stores uploads privately to the form owner; check your plan's file limits and retention.
7. Confirm where responses go (email notification on; optionally the Google Sheets integration for your CRM sheet).
8. Test once: submit a response named "TEST", confirm it arrives where expected, then delete it in Tally. I did not submit the live form.

## Lead flow

```mermaid
flowchart LR
  A[Any page CTA<br/>data-cta tracked] --> B[start.html?offer=intro/standard/portfolio]
  L[Landing URL with UTMs / referrer] -->|first touch, sessionStorage, no PII| B
  B -->|iframe src + hidden-field params| T[Tally form xX1qMy<br/>system of record]
  T --> N[Tally notifications / integrations<br/>configured in Tally]
  T -->|postMessage Tally.FormSubmitted<br/>origin checked, answers not read| C[On-page confirmation<br/>+ lead_submitted event]
  P[Partners / portfolio CTAs] --> K[contact.html?topic=...]
  K -->|prefilled mailto| E[aditya.kuppa@asvagroup.org]
```

Inquiry vs order: the start page states it is a request, not an order; nothing is charged or produced until you confirm. No payment code exists; for the trial, send an invoice or payment link after approval (manual workflow, per brief).

Partner and portfolio inquiries use a prefilled email with the brief's fields (name, agency, work email, website, monthly volume, notes) because no second Tally form exists. If you want them in Tally, create a partner form and I'll wire it the same way.

## Design decisions

- **Two-tone system**: warm ivory editorial sections carry the offer and FAQ; charcoal sections carry media, process and partners. Tokens from the brief; `--muted #55544E` and `--bronze-ink #765838` were added so small text passes WCAG AA (`tests/unit/contrast.test.mjs`).
- **Type**: Cormorant Garamond display (56 to 88 px desktop hero) with Inter body text, both OFL via Google Fonts.
- **Hero**: the source photos are only 1200 px wide, so the hero uses a split layout (copy left, image right at half width) instead of a blurry full-bleed upscale. Static poster with a slow drift animation (disabled under reduced motion); the film only loads on tap.
- **Work**: one featured tile, because only one genuine film exists. No placeholder tiles are shipped. The "photo to film" strip shows 8 of the 20 source stills next to the result.
- **Label honesty**: the brief's example "Modern Apartment" didn't fit this unit (oak cabinets, carpet, wood stove), so it's "Apartment Rental". The label reads "AI-assisted film from existing listing photos", not "licensed photos", because licensing is unverified.
- **CTA**: "Start your first property" with a separated "$75" chip instead of the brief's dash, keeping your earlier no-long-dash rule.
- **Header**: logo, Work, Process, Pricing, Partners and the CTA, per brief. Your photo and LinkedIn moved from the header to the closing section and footer. This reverses an earlier request of yours, so confirm.
- **Removed claims**: unsourced statistics (87%, 300%, 1 in 4, Greystar), "rent faster", free/48-hour/2-day promises, old tier prices. A test blocks them from returning.
- **Pricing page comparison**: kept a qualified comparison with an on-site shoot. The $300 to $1,500+ videographer range comes from 2026 published price guides researched earlier (fash.com, realestatebees.com, roomlift.ai) and is captioned as a range. The brief warns these are adjacent services, so remove it if you prefer.
- **Bundles**: built but disabled (`OFFER.bundles.enabled = false`), per brief.

## Files changed

New: `start.html`, `assets/css/site.css`, `assets/js/{offer-config,attribution,track,main,start}.mjs`, `assets/media/*`, `sitemap.xml`, `robots.txt`, `.vercelignore`, `tests/unit/*`, `tests/e2e/smoke.cjs`, `docs/*`.
Rewritten: `index.html`, `pricing.html`, `contact.html`, `README.md`. Removed: `assets/site.css`.
Kept untouched: `assets/photos/*`, `assets/asva-logo.png`, `assets/aditya-headshot.jpg`, `CLAUDE_CODE_PROMPT.md`, `.claude/launch.json`.

## Tests run

- `node --test "tests/unit/*.test.mjs"`: **48/48 pass.** Covers document basics, alt text, link integrity, offer copy matching config, banned claims, sitemap, deploy exclusions, attribution sanitizing, Tally event parsing, tracking allow-list and contrast. Mutation-checked: changing one price makes 2 tests fail.
- `tests/e2e/smoke.cjs` (Chromium, local): **76/76 pass.** Covers no overflow at 375/768/1024/1440 on all 4 pages, nav mode per breakpoint, no script errors, keyboard menu with Escape and focus return, film iframe created only on tap and removed on close, every CTA routing into the lead flow, UTMs reaching the form, spoofed-origin submission ignored, confirmation and `lead_submitted` with no personal data, offer and topic routing, skip link and FAQ. LCP 248 ms (1440) and 460 ms (375); CLS 0.002 and 0. These are a local server with no throttling, so indicative only.
- Preview deployment: all 25 assets byte-identical to the tested files; HTML differs only by Vercel's preview-only feedback script. `.mjs` served as `application/javascript`; `docs/`, `tests/`, `README.md` return 404.

## Not verified / tooling limits

- **Real iPhone Safari playback**: not tested (no Xcode on this Mac; the Playwright WebKit build here fails to start). Please tap "Watch the demonstration film" on your phone in the preview.
- **A real Tally submission**: deliberately not done (no production test submissions). Simulated with Tally's documented message format.
- **The Tally event shape**: docs show JSON strings; the parser also accepts substring matches in case the wrapper differs. Confirm `lead_submitted` fires during your test submission (it's visible as an `asva:track` event in the browser console).
- **Lighthouse / field Core Web Vitals**: not run; numbers above are lab measurements on localhost.
- **Captions**: unknown whether the film has speech.

## Analytics

No analytics vendor exists. Events are emitted as `asva:track` DOM events and pushed to `window.dataLayer` if a tag manager is ever added: `primary_cta_click`, `portfolio_play`, `lead_form_start`, `lead_submitted`, `partner_inquiry`. `asset_submission`, `preview_sent`, `paid_order` and `repeat_order` happen off-site; log them in your CRM sheet. Vercel Web Analytics (cookieless) is one option; it needs enabling in the dashboard plus a script tag, with your approval.

## Remaining asset needs (production checklist)

1. Two more genuine demonstration films (the brief asks for three), for example Townhome and Single-Family Rental. Per film: 8 to 12 photos of **one** property, ideally 1600 px or wider, from your own shoots, a property owner's written permission, or a license that allows commercial use and modification (Unsplash and Pexels licenses do; avoid identifiable private homes without permission and never mix properties into one "listing"). Deliver a 16:9 and a 9:16 1080p export, a 1200 px poster, and the label "Demonstration project · AI-assisted film from licensed photos". Then add it to `WORKS` in `assets/js/main.mjs` and a tile in `index.html`.
2. A 9:16 vertical cut of the existing apartment film, to show a real vertical example.
3. A square logo mark for a favicon (not redrawn by me).
4. Privacy policy and terms pages.

Video generation tools (Higgsfield) are connected in this environment, but I didn't generate films: it spends paid credits, and the rights to the only source photos aren't confirmed.

## Decisions needed from you

1. Pricing: $75 first property and $150 standard, as launch hypotheses from the brief.
2. Timeline: 7 business days to first preview. Is that realistic at your capacity?
3. Header: keep your photo and LinkedIn out of the header (as per brief), or bring them back?
4. Pricing comparison table: keep or remove?
5. Canonical domain: currently `asva-video.vercel.app`. If this should live on `asvagroup.org` or a subdomain, I'll update canonical, OG and sitemap URLs.
6. GitHub Pages: it duplicates production and publishes `docs/` publicly. I recommend turning it off (repo Settings, Pages) once Vercel is the only host.
7. FAQ wording on rights, cancellation and payment terms reads like policy, so it needs your review (ideally a lawyer's).
8. Photo spec in the FAQ ("1200 pixels wide or larger") matches the demo's source photos; raise it if you want higher quality inputs.

## Deploy and rollback

- **Ship**: resolve the blockers, then merge `redesign/film-studio` into `main` (a pull request is recommended). That deploys production on Vercel and GitHub Pages.
- **Roll back Vercel**: Dashboard, Deployments, promote `site-package-myy7wvmfn` (the pre-redesign production build), or run `vercel rollback`.
- **Roll back the code and GitHub Pages**: `git revert -m 1 <merge-commit>` and push `main`.
