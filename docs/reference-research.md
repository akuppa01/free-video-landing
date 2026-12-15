# Reference research (Phase 1)

Inspected 2026-12-14. Text was read through a page fetcher (markup and copy only); The Boundary was also viewed in a real browser at 1440 px. Nothing was copied: no assets, layouts or text.

## The Boundary (primary): https://www.the-boundary.com/ , /work/the-residences-at-mandarin-oriental-film

Seen in the browser:
- Full-bleed photographic hero with one short, poetic line in a large, light geometric sans, and a single outline "discuss your project" button.
- Below the hero, each service category is a full-screen image with one huge project title, a single underlined "view all ... case studies" link and prev/next arrows. A sticky row of category tabs sits on top.
- Almost no body copy on the homepage; projects carry the page.
- Case studies: a short intro (about two paragraphs) and a credits list (location, developer, architects, services). No testimonials, logos or awards; credibility comes from named collaborators.

Not determinable: whether project media autoplays, font names, exact grid.

**Translated into ASVA:** scale and restraint (one headline, one primary action, minimal copy per section); media-first sections with a single caption line; underlined text links as the secondary action; specific project facts in place of claims ("Pittsburgh, PA · about 1 minute · 16:9 · from 20 source photos"). We deliberately use an editorial serif rather than their sans, and keep a light, conversion-focused offer section they don't need.

## BoxBrownie 360 tours: https://www.boxbrownie.com/360-virtual-tours

- Fixed price per tour by photo count in a simple table, mid-page, after a three-step "shoot, upload, share" section.
- Demo before purchase ("view example tour" as the first call to action).
- Ten-item FAQ covering photo specs, turnaround, cost and sharing.
- Weakness: turnaround and hosting terms are stated differently in different places.

**Translated:** fixed per-property price, three plainly labeled steps, a spec-first FAQ (photo requirements), and one timeline phrase reused everywhere from `offer-config.mjs` so it cannot drift.

## Lemonlight real estate portfolio: https://www.lemonlight.com/portfolio/industry/real-estate/

- Industry-filtered portfolio of embedded videos titled by client, little metadata, no pricing.
- One closing purchase call to action with a delivery estimate.

**Translated:** the portfolio is industry-specific and each film gets a factual label. Unlike Lemonlight we label demonstration work explicitly and show the source photos next to the result.

## Luxury Presence: https://www.luxurypresence.com/

- Claim-heavy positioning, heavy proof (ratings, logos, awards, case studies). Services grouped by job to be done.

**Translated:** grouping by job to be done informed the value section. Their proof volume is not something ASVA can honestly match yet, so we use specificity and transparent terms instead of claims.

## Superside: https://www.superside.com/

- Largely rendered by JavaScript; only the headline, a three-pillar structure and "book a demo" calls to action were visible. Navigation: Services, Solutions, Performance, Pricing, Our work, Why us, Resources.

**Translated:** a short, task-based navigation (Work, Process, Pricing, Partners) and a single repeated primary action.

## Tally documentation (for the lead flow)

- https://tally.so/help/hidden-fields : hidden fields are populated from URL parameters with the same name.
- https://tally.so/help/embed-your-form : the embed script forwards the host page's query parameters to the form.
- https://developers.tally.so/widgets/events.md : embeds post `Tally.FormLoaded`, `Tally.FormPageView`, `Tally.FormSubmitted` to the host window as JSON strings; the submitted payload includes the answers, which this site deliberately never reads.
