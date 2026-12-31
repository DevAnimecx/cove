# SEO, GEO, and AIO playbook

Cove is a small open-source project. It will not outrank established products on generic terms by volume. It can win specific, high-intent queries by being the most precise, verifiable answer.

- **SEO** — search engine optimization: crawlable, canonical, fast pages with honest titles, descriptions, and structured data.
- **GEO** — generative engine optimization: consistent canonical facts that generative answer engines can quote and cite without inventing claims.
- **AIO** — AI optimization: explicit crawler policy, `llms.txt` / `llms-full.txt`, and machine-readable structured data consistent with the visible pages.

The public website at <https://appcove.vercel.app/> is the reference implementation. It is the separate `cove-landing` Next.js project (deployed on Vercel), which owns its own `llms.txt`, `llms-full.txt`, `humans.txt`, `.well-known/security.txt`, `robots.txt`, `sitemap.xml`, and JSON-LD. This repository no longer builds or deploys a website; the old GitHub Pages site has been removed.

## Positioning

**Category:** local-first browser new tab / RSS reader / focus workspace.

**Primary promise:** a calm, account-free new tab with curated reading, offline articles, and focus tools.

**Proof points:**

- Apache-2.0, source available.
- No account, no analytics, no Cove server.
- Release identity: **Cove 1.0.0 “Horizon” — 2027 Edition**, released **2026-12-29** (tag `v1.0.0`). “2027 Edition” is an edition label, not a future release date.
- 139.4 KB gzipped initial new-tab path, 30.0 KB largest lazy surface, 41.5 KB Everywhere entry, 1.7 KB background, and 289.2 KB total runtime on the released v1.0.0 build; enforced split budgets (140 KB initial, 45 KB per lazy surface, 45 KB Everywhere entry, 320 KB total, 10 KB background).
- 11 curated RSS sources + 3 keyless APIs.
- Offline article cache up to 120 articles, plus Library search/tags over Read Later and cached articles.
- Manifest V3 for Chromium and Gecko, plus a separate offline PWA companion (Cove Everywhere) for reading, capture, and notes.
- Optional, off-by-default Cove Mind AI bridge using an endpoint the user configures; no provider, model, or API key shipped.
- 149 unit tests across 21 files, 3 integration audits, 41 Playwright E2E/axe tests (47 with 6 visual baselines). axe scans are automated checks, not a formal WCAG audit.
- Manual install only in 1.0.0: not on the Chrome Web Store or Firefox Add-ons; website install guide at <https://appcove.vercel.app/install>.

## Query clusters

### High intent

- local-first new tab extension
- privacy-focused new tab extension
- open source RSS reader extension
- Chrome new tab extension with RSS
- Firefox new tab extension open source
- Momentum alternative open source
- new tab extension no account
- offline RSS reader browser extension

### Comparative

- Cove vs Momentum
- local-first RSS reader vs Feedly
- browser new tab with focus timer
- open source alternative to start page extensions

### Technical

- Svelte 5 Manifest V3 extension
- IndexedDB RSS article cache
- Web Audio procedural focus sound
- on-device Smart Engine heuristics
- Manifest V3 CSP no inline script

Do not target all of these in the README. Pick the top three and let the docs own the long tail.

## README as the landing page

The README should answer, in order:

1. What is Cove?
2. Who is it for?
3. What is actually included?
4. How is it different?
5. How do I install it?
6. What does it cost, and what data does it collect?
7. How is it built and verified?
8. Where can I read more?

Use:

- one `H1`,
- a short answer paragraph in the first screen,
- a quick-facts table,
- real screenshots with descriptive alt text,
- a comparison table with honest limits,
- FAQ links,
- a star history chart only if it renders reliably.

Avoid:

- keyword lists disguised as paragraphs,
- fake awards,
- "best" claims without a source,
- unverified performance numbers,
- "0 network calls" when the product fetches feeds,
- store badges before a store listing exists.

## Structured data

The `cove-landing` website emits JSON-LD (WebSite, SoftwareApplication, FAQPage, BreadcrumbList, HowTo) from its own `src/lib/release-data.ts`, `src/lib/faq-data.ts`, and page metadata. It also serves `/llms.txt`, `/llms-full.txt`, `/humans.txt`, `/.well-known/security.txt`, `/robots.txt`, `/sitemap.xml`, `/manifest.webmanifest`, and `/opengraph-image`.

Use structured data on the website, not as a GitHub README script (GitHub strips scripts). Keep FAQ answers identical to the visible page. Do not add `aggregateRating` without real ratings, and do not add fake reviews, awards, or download counts.

## llms.txt, structured data, and crawler policy

`llms.txt` is a compact, link-rich summary for AI crawlers. `llms-full.txt` is a longer plain-text reference. Both live in the `cove-landing` project under `public/` and must be updated alongside `src/lib/release-data.ts` and `src/lib/faq-data.ts` when facts, FAQ, metrics, or release identity change. They:

- state what Cove is in the first sentence,
- link to canonical pages and source docs,
- list facts with units, versions, and the real release date,
- describe limits and caveats honestly,
- never use marketing adjectives or unverified claims.

The landing site's `robots.txt` allows search and AI crawlers and points at its sitemap; its `sitemap.xml` lists the home, news, install, features, compare, privacy, and changelog pages. Do not create a separate set of claims for AI systems.

## GitHub discovery

1. Repository name: `cove`.
2. About: one clear sentence with the category and differentiators.
3. Topics: 15-20 relevant, specific topics.
4. Social preview: 1280x640 PNG with the product name and one line.
5. Releases: semantic tags with notes and checksums.
6. Discussions: enable Q&A and show-and-tell.
7. Pinned issue: installation help and known limitations.
8. README: screenshots, install, privacy, architecture, FAQ.
9. License: visible and correct.
10. Security policy: visible.

See [Repo metadata](repo-metadata.md) for copy-paste values.

## Website

The website is live at **<https://appcove.vercel.app/>**, set as the repository's **Website** field. It is the separate `cove-landing` Next.js 15 / React 19 / Tailwind 4 project, deployed on Vercel. The old GitHub Pages site (`https://devanimecx.github.io/cove/`) has been removed and this repository no longer contains a website build.

Pages in `cove-landing`:

- `/` — Horizon landing page with hero, measured budgets, interactive workspace preview, screenshot tour (`#horizon`), feature bento, market comparison, downloads, and FAQ.
- `/news` — live hosted Discover preview streaming 14 curated feeds (the 11 extension sources plus MIT Technology Review, TechCrunch, and Quanta Magazine) and 3 keyless APIs through website API routes.
- `/install` — browser-specific download and unpack steps for Chromium and Firefox/Zen, SHA-256 checksums, shortcuts, troubleshooting, and `HowTo` JSON-LD.
- `/features` — six core systems and the verified split-budget table.
- `/compare` — factual comparison with honest caveats for competitor details.
- `/privacy` — local-first framing, network defaults, permission table, storage locations, and the complete 17-row production network ledger.
- `/changelog` — Horizon release notes, v1.0.0 artifacts with SHA-256, source-build commands, and earlier 0.1.x cards.

The site ships static release downloads in `public/downloads/`, generated OG/Twitter metadata, `robots.txt`, `sitemap.xml`, `manifest.webmanifest`, `llms.txt`, `llms-full.txt`, `humans.txt`, and `.well-known/security.txt`. The landing site is a separate project: do not add its tooling back to this repository.

## Content plan

| Piece | Intent | Owner |
| :--- | :--- | :--- |
| "A local-first new tab" | Category | Maintainer |
| "How Cove caches articles offline" | Technical | Maintainer |
| "What 139.4 KB initial new-tab path actually means" | Proof | Maintainer |
| "Why Cove has no analytics" | Trust | Maintainer |
| "Momentum alternative for people who want local data" | Comparative | Maintainer |
| "Manifest V3 without inline script" | Developer | Contributor |
| "Designing a calm settings studio" | Design | Contributor |

Publish on the project site and cross-post a condensed version to dev.to or Hashnode with a canonical link.

## Measurement without surveillance

Use:

- GitHub stars, forks, watchers, and traffic (repository insights),
- release download counts,
- issue and discussion quality,
- referrer data from the website host,
- search console impressions and queries,
- direct replies and mentions.

Do not add a Cove analytics endpoint, a pixel, or a third-party tag to the extension. Website analytics, if used, must be disclosed and should be privacy-preserving.

## Launch ethics

- Do not buy stars, reviews, or upvotes.
- Do not astroturf comparisons.
- Do not claim a store listing before approval.
- Do not claim an award or "repo of the month" that was not given.
- Disclose that you are the maintainer when posting.
- Answer criticism with specifics, not defensiveness.

## 30-day checklist

- [x] Rewrite README with the answer-first structure for Cove 1.0.0.
- [x] Add `llms.txt`, `llms-full.txt`, `humans.txt`, and `security.txt` to the website.
- [x] Add structured data and per-page JSON-LD to the website.
- [x] Deploy the `cove-landing` site on Vercel and set the Website field to <https://appcove.vercel.app/>.
- [x] Set About, topics, and social preview.
- [x] Publish v1.0.0 “Horizon” release notes and checksums.
- [x] Write the install guide / interactive wizard.
- [x] Publish the privacy ledger on the website and in docs.
- [ ] Post one technical deep dive.
- [ ] Submit to relevant open-source newsletters.
- [ ] Review search queries after two weeks and improve the matching page.
- [ ] Fix any inaccurate claim immediately.

Also verify after deployment: `/sitemap.xml`, `/robots.txt`, `/manifest.webmanifest`, `/llms.txt`, `/llms-full.txt`, `/humans.txt`, `/.well-known/security.txt`, `/downloads/release-manifest.json`, `/downloads/SHA256SUMS.txt`, `/api/latest-release`, and `/opengraph-image`. Request indexing for the canonical website URL in search consoles you own; do not create fake backlinks or spam AI crawlers.

## Related reading

- [Launch kit](launch-kit.md)
- [Repo metadata](repo-metadata.md)
- [Brand](brand.md)
- [FAQ](faq.md)
