# Program Partner marketing site

Source for **myprogrampartner.com**. A static site built with [Eleventy](https://www.11ty.dev/) from the Claude Design canvas, published to Cloudflare on every push to `main` (`.github/workflows/deploy.yml`; see "Hosting").

## Working on it

```
npm install
npm start        # local preview at http://localhost:8080
npm run build    # writes the site to _site/
```

## Staging review copy

Changes are reviewed on the Cloudflare Pages project `program-partner-marketing-staging` (https://program-partner-marketing-staging.pages.dev) before they reach `main`. Production stays on GitHub Pages and is never touched by this.

```
npm ci
npm run build:staging   # _site/, then a review copy in _staging/
npx wrangler pages deploy _staging --project-name program-partner-marketing-staging --branch staging
```

`scripts/prepare-staging.mjs` makes the review copy: every page is `noindex`, the content editor and `CNAME` are left out, the contact form posts nowhere, and app links point to the staging app. Upload only `_staging/`, never `_site/`.

## Where things live

| What | Where |
| --- | --- |
| Pages | `src/*.njk` — one file per page; `feature.njk`, `audience.njk` and `legal.njk` generate several pages each from data |
| Shared header, footer, layout | `src/_includes/` |
| Reusable sections (hero, CTA band, FAQ, steps, screenshot frames) | `src/_includes/macros.njk` |
| Site-wide settings (booking link, form endpoint, analytics token, CTA labels) | `src/_data/site.json` |
| Navigation | `src/_data/nav.json` |
| Feature page copy | `content/features/` |
| Audience page copy (directors, boosters, schools, studios) | `content/audiences/` |
| Privacy, terms, accessibility text | `content/legal/` |
| Styles and script | `src/assets/site.css`, `src/assets/site.js` |
| Screenshots | `src/screenshots/<slot>.png` — see below |

## Screenshots

Every screenshot frame on the site has a slot name. Drop a PNG, JPG or WebP named after the slot into `src/screenshots/` and it appears in that frame on the next build; until then the frame shows a quiet placeholder with the slot's description. Take them from the Westbrook demo school only.

Slot names: open any built page and look for `class="placeholder"` — the text inside is the description, and the slot name is the file to add. The main ones:

- Home hero: `home-hero-{all,band,orchestra,choir,theatre,studio}-{browser,phone}`
- Home: `home-woodshed`, `home-fam-parent`, `home-fam-student`
- Product: `product-fees`, `product-forms`, `product-events`
- Feature pages: `<feature>-how-0`, `<feature>-how-1`, `<feature>-how-2` (and `-how-3` for teaching), `feature-<feature>-phone`, plus `fees-walkthrough` and `seating-how-main`
- Families: `families-hero-browser`, `families-hero-phone`
- Woodshed: `woodshed-hero-browser`, `woodshed-hero-phone`, `woodshed-create`, `woodshed-share`, `woodshed-practice`, `woodshed-linked`
- Honor Band: `honorband-hero-browser`, `honorband-hero-phone`, and one per audition-day step: `honorband-setup`, `honorband-logins`, `honorband-judge` (tablet), `honorband-correction`, `honorband-results`
- Theatre: `theatre-hero-browser`, `theatre-hero-phone`, and one per auditions step: `theatre-auditions-link`, `theatre-auditions-video`, `theatre-auditions-callbacks`, `theatre-auditions-cast`, `theatre-auditions-publish`. Its Thespian Points section reuses the home hero's `home-hero-theatre-browser`.

Browser frames are 16:10, tablet frames 1180×820, phone frames iPhone 15 shape (393×852, so 786×1704 at 2×). Phone shots already include the iPhone status bar, Dynamic Island and home indicator (`tools/iphone.py` adds them to a raw 390-wide capture); the frame adds the titanium edge and buttons. Anything else is cropped from the top-left.

Two extras:

- **Dark mode.** Add `<slot>-dark.webp` next to a home hero shot and the hero's Light/Dark switch shows it. Every home hero slot has one.
- **Animations.** Add `<slot>.mp4` (and optionally `<slot>.webm`) and the frame plays it as a short muted loop, with `<slot>.webp` as its poster. It plays only while on screen, has a pause button, and stays paused for visitors who ask for reduced motion. Current animations: `fees-walkthrough` (create a fee, a parent uploads a receipt, approve it), `teaching-how-2` (review a Skill Pathways submission and pass it) and `seating-how-main` (move a student on a concert chart; a taken chair swaps).

How the current set was taken: the Westbrook demo at app.myprogrampartner.com/demo, captured at 2× (desktop 1440×900, tablet 1180×820, phone 390×845) in both light and dark color schemes. The demo resets nightly, so retakes look the same.

The Honor Band shots show the demo district (Westbrook Music District) and its seeded audition day: the same fictional students, schools and marks the demo resets to each night. They were captured at 2× (desktop 1440×900, the correction at 1600×1000, tablet 1180×820, phone 390×845, light only) from the score app's own page in the app repository's isolated harness (`e2e/honorband-isolated`), so they carry no demo banner. The phone shot went through `tools/iphone.py`.

The theatre page's auditions shots show the Westbrook Theatre demo's two shows (Spring Musical: The Lantern Keeper, part cast, and Summer Showcase, taking sign-ups) with the rows the demo seeds each night, loaded into the app repository's isolated auditions harness (`e2e/auditions-isolated`) and captured at 2× (desktop 1280×800, phone 390×845, light only). Two things differ from the demo: Summer Showcase offers the video upload and one sign-up has an uploaded video (the harness's sample clip), and the sign-up link uses a token no program has, so its QR code leads nowhere. The phone shot went through `tools/iphone.py`.

**Phone-sized copies.** The build also writes smaller WebP copies of every screenshot (400, 800 and 1200 px wide, whichever are narrower than the original) to `/screenshots/w/`, and the frames list them in `srcset`, so a phone downloads a phone-sized file. Nothing to do by hand: add or replace a screenshot and the next build makes its copies (`scripts/responsive-images.mjs`, cached in `.cache/responsive/`). The first home hero shot loads straight away; everything else loads as it nears the screen.

## Blog

The blog at `/blog/` is written and published in HeyCatch, not here. The build reads the published articles from HeyCatch's API (`scripts/blog.mjs`, following https://heycatch.ai/blog-agents.md) and writes `/blog/` (title, date and read time of each) and one page per article at `/blog/<slug>`. There is no article text in this repository.

- **The key.** `HEYCATCH_API_KEY` is HeyCatch's read-only blog key (`hck_lv_…`), a repository secret under Settings → Secrets and variables → Actions. It is not the `hck_pk_…` analytics key in `base.njk`. For a local build, put `HEYCATCH_API_KEY=…` in the environment (`HEYCATCH_API_KEY=… npm start`). Without it the blog builds empty: `/blog/` says "No articles yet." and the Blog links in the header and footer stay hidden. Pull request builds and the staging copy have no key unless you give them one.
- **New articles.** `.github/workflows/blog-check.yml` asks HeyCatch every 15 minutes whether its articles differ from the ones the live site was built from (`/blog/version.txt`) and starts the deploy only when they do. So a published or edited article is live within about 20 minutes, and nothing is deployed when nothing changed.
- **When HeyCatch can't be reached.** The check does nothing, so the live site keeps its articles. A build that can't read HeyCatch uses the last good copy the deploy keeps (`.cache/heycatch/`, an Actions cache) and otherwise builds an empty blog; it never fails the build.
- **What an article page is.** HeyCatch's HTML, in order, through an allowlist that drops scripts, styles, frames and event handlers; a "Table of contents" after the Key takeaways; the title, description, canonical address and HeyCatch's structured data in the head. Articles are written to `blog/<slug>.html`, which the site's host serves at `/blog/<slug>`.

## Proof, profiles and what's new

These fill in through the content editor and stay hidden until something real goes in them. Never fill them for show.

- **Customer quotes** (Home → Customer quotes): a quote wall after "Your money stays yours". Each quote has a first name, role, program and an optional photo, and needs the customer's permission. The usage line ("14 programs run on Program Partner") shows on its own once filled in.
- **Mentioned in** (Home → Mentioned in): a slim dated strip under the founder story, for outside mentions such as an association newsletter, a directory listing or a review profile. The date is the month it ran (YYYY-MM).
- **Profile links** (About → Meet the team → each person → Professional profile link): shows on the team card, in the footer beside Facebook and Instagram, and in the site's Organization data (the founder as founder, everyone else as a member).
- **What's new** (`/changelog/`): Program Partner's What's new list, newest first, read when the site is built (`scripts/whats-new.mjs`, from `https://app.myprogrampartner.com/api/public/release-notes`). Entries are written and approved in Program Partner's console (What's new list), not here; the editor keeps only the page's heading and introduction (`content/changelog.json`). Each entry shows its time in Eastern Time, or its date or month for older ones, and has a stable anchor from its id; the anchors the page had before the list (date and title) still land. The page ends with Woodshed's newest three, links an RSS feed (`/changelog/feed.xml`), and `/whats-new` redirects to it (`scripts/redirects.mjs` writes `_redirects`).
  - **If the list can't be read**, the build doesn't fail: it uses the last good copy (`.cache/whats-new/`, kept between deploys by the deploy workflow's cache), then the entries the page had before the list (`content/changelog-before-feed.json`).
  - **New entries reach the site** through the same 15-minute check as the blog (`.github/workflows/blog-check.yml`): `scripts/whats-new-changed.mjs` compares the list with the live `/changelog/version.txt` and starts a deploy only when they differ.
  - **In tests and local builds**, `WHATS_NEW_FEED_BASE` points the build at another copy of the feed, or `off` to read none, and `WHATS_NEW_CACHE_FILE` keeps the copy somewhere else (`tests/whats-new.test.mjs`).
- **`/llms.txt`** (`src/llms.11ty.js`): a plain-text map of the site for AI assistants, built from the same prices, page descriptions and What's new entries, so it changes with them.

## Search: titles, descriptions, structured data and links

Rules from the November 2026 SEO audit (HeyCatch), kept by `tests/seo.test.mjs`:

- **Titles.** The layout adds " | Program Partner" to every page's own title (Content editor: SEO, or the page's front matter), so write that part 12 to 42 characters long: 30 to 60 in all. Keep the main words of the page's heading in it ("Fees and budgets: know who owes what" for "Know who owes what, without the envelope pile."). The home page's title is in `base.njk`.
- **Descriptions.** 110 to 160 characters, saying what the reader gets on the page, with no sales adjectives.
- **First paragraph.** Each page opens by saying what its subject is, in one sentence: "Event HQ is one page for each concert, competition and trip that tracks…".
- **Images.** The build adds each image's own width and height (`scripts/image-sizes.mjs`), so nothing to do by hand.
- **Structured data.** Every page carries one JSON-LD graph (`base.njk`): the company (Organization, with its profiles as `sameAs`), the site, the app (SoftwareApplication), the page itself and its breadcrumb trail. The pricing page adds the prices, and each FAQ section its FAQPage.
- **Company profiles.** Facebook and Instagram, plus Site settings → Other company profiles for any other profile Program Partner, LLC owns (LinkedIn company page, YouTube channel). Each shows in the footer and in the company's `sameAs`. Add only real ones.
- **Related pages.** Each page ends with three to five links on the same topic (`src/_data/related.js`), so every page is linked from other pages and not only from the menus. A new page gets an entry there, and a place in a few other pages' lists.

## Sitemap and IndexNow

- `<lastmod>` in `/sitemap.xml` is when the page's own files last changed on main (its template and its content files, not the shared layout or SEO text), read from git (`scripts/lastmod.mjs`). The deploy checks out the whole history for this; a build without it leaves lastmod out rather than guess. The pricing and subscribe pages also count their price switch-over moments, and the blog index its newest article.
- After each deploy, the pages whose lastmod is new or changed since the live site are sent to IndexNow (Bing and the other engines that take it; not Google) by `scripts/indexnow.mjs`, with the key in `src/_data/indexnow.js` served at `/<key>.txt`. Neither step can fail a deploy.

## Security headers

The build writes `_site/_headers` (`scripts/headers.mjs`), which Cloudflare reads (see "Hosting"):

- `Strict-Transport-Security: max-age=31536000; includeSubDomains` (every subdomain must be on HTTPS: app., woodshed., www.)
- `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`
- `Content-Security-Policy-Report-Only`, allowing the pages' own inline scripts by hash plus HeyCatch, the Cloudflare beacon, Turnstile and the app. Report-only blocks nothing; it logs in the browser console what it would block. After a week without reports, rename it to `Content-Security-Policy`.
- Cloudflare reads at most 2,000 characters a line, so the build stops if a line is longer. Keep inline scripts few and identical across pages (the short links share one) so the policy stays short.
- The Cloudflare copy's workers.dev address gets `X-Robots-Tag: noindex`.

The pages also carry `<meta name="referrer">`, which works on any host.

## Hosting

myprogrampartner.com is served by a Cloudflare Worker that serves the built site as static assets (`wrangler.jsonc`, worker `program-partner-site` in jsenglish3@gmail.com's Cloudflare account), the way Woodshed is served, so the headers above are sent. A second, tiny Worker (`www/`, `program-partner-www`) sends www.myprogrampartner.com to the same address on myprogrampartner.com.

- `deploy.yml` builds once and deploys both Workers with the `CLOUDFLARE_API_TOKEN` repository secret: a Cloudflare user token on jsenglish3@gmail.com's account with Workers Scripts Edit, Workers Routes Edit, Account Settings Read, Zone Read, DNS Edit and Zone Settings Edit (the custom domains need Workers Routes on the zone; the move needs DNS and Zone Settings).
- The move itself (`scripts/cloudflare-switch-over.mjs`, run by the deploy before wrangler): deletes only the records that pointed at GitHub Pages (the apex's A and AAAA records on GitHub's addresses and www's CNAME to jsenglish3.github.io), turns on Always Use HTTPS, and puts the GitHub records back if the deploy fails. Once nothing points at GitHub it does nothing; it and the token's DNS and zone-settings permissions can then be removed.
- Each Worker owns its custom domain: Cloudflare made the DNS records and certificates. Don't add other A, AAAA or CNAME records on myprogrampartner.com or www.
- SSL/TLS → Edge Certificates → Always Use HTTPS sends http to https.
- To see which Workers answer the two names, run Actions → "Cloudflare routes for myprogrampartner.com". With "fix" ticked it removes routes and custom domains on them that belong to any other Worker (a Cloudflare dashboard Git connection made one on 24 Nov). Don't connect this repository in the Cloudflare dashboard: the build refuses to run there.
- GitHub Pages no longer serves the site (moved in November 2026).

## Demo school instead of a trial

There is no free trial (owner decision, 24 November 2026). "Explore the demo school" on the school price card and the subscribe page links to the app's own `/demo` page, where a visitor asks for access and gets a link by email once it's approved by hand. The site's own demo request form (`/demo/`) is a demo request too (owner, 5 December 2026): it waits in the app's Console → Demo for the same approval, and a demo is 7 days of Program Partner and 7 days of Woodshed All-Access.

## Settings in `src/_data/site.json`

- `bookingUrl` — the public booking page. While empty, "Request a demo" scrolls to the demo request form instead.
- `chatEndpoint` — where the demo request form posts (the app's `/api/public/demo-access-request`). The app records a demo request waiting for approval in Console → Demo, saves the visitor as a prospect and emails support@ the request with an approval link (5 December 2026; from 24 October to then it was only a message and never a demo request). Approving it sends the Program Partner demo link, good for 7 days from approval. Woodshed's 7 days are given separately; the approval email to support@ says so. Empty means preview mode: the form goes straight to the thank-you page. The app accepts only the fields in its `demoAccessRequestSchema` (`src/lib/demo-access.ts` in programhq-fmms) and only from https://myprogrampartner.com and https://www.myprogrampartner.com, so the form can't be tested from a preview address. If you change the form's fields or role list, change the app's schema to match.
- `turnstileSiteKey` — optional Cloudflare Turnstile widget on the form. The app doesn't check Turnstile yet, so the token isn't sent; leave this empty until it does.
- `cloudflareAnalyticsToken` — optional Cloudflare Web Analytics beacon.

## Founder photo

Put the photo at `src/assets/trey-english.jpg` (portrait, roughly 2:3). The home and About pages show a placeholder until it exists.

## Visual content editor

The Decap content editor is implemented at `/admin/` with a live preview and separate draft/publish workflow. **It is not activated until the dedicated GitHub App and Cloudflare OAuth Worker secrets are configured.** See [setup, editing instructions and verification status](docs/content-editor.md).

Content lives in `content/` JSON files, with thin Eleventy data loaders in `src/_data/`. The existing templates, Cabin typography (docs/TYPOGRAPHY.md), CSS, scripts and deployment remain in place. Run `npm run build` and `npm test` for the editor checks.

## Pricing and the subscribe page

The price is $299 a year per program (the founding price) for programs that subscribe by June 30, 2027, kept every year they renew, then $349 a year. The words are in `content/copy/pricing.json` and `content/copy/subscribe.json` (both in the content editor). What the editor must not change lives in `src/_data/pricing.js`:

- `founding` switches from the founding to the standard wording at the start of July 1, 2027, Eastern time (`2027-07-01T04:00:00Z`). The site only changes when it's rebuilt, so `deploy.yml` also runs on a schedule at 04:05 UTC on July 1. GitHub turns scheduled workflows off in a public repository after 60 days without a commit, so check the pricing page that morning and run the deploy by hand if it didn't run.
- `checkout.founding` and `checkout.standard` are Stripe Payment Links on the Program Partner, LLC account. An empty link sends Subscribe to the demo request form with Pricing checked. The $349 link isn't set yet.
- Private studios have their own plan and their own deadline, under `studio`. The founding price is $19 a month or $190 a year for studios that subscribe by December 31, 2026; from January 1, 2027 it's $24 a month or $240 a year.
  - `studio.founding` switches at the start of January 1, 2027, Eastern time (`2027-01-01T05:00:00Z`), and `deploy.yml` also runs at 05:05 UTC on January 1.
  - Between January 1 and June 30, 2027 the Pricing page shows schools' founding price and studios' standard price, with the hero's `subhead_school_founding`.
  - `studio.checkout` holds both pairs of studio links, all set.
- Build as another moment with `PRICING_NOW=2027-07-01T00:00:00-04:00 npm run build`; `tests/pricing.test.mjs` builds both sides of each deadline.

The staging review copy points every Subscribe button back at the page (`scripts/prepare-staging.mjs`), so nobody pays from a review copy.
