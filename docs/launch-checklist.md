# Launch checklist — Cove 1.0.0 “Horizon” (2027 Edition)

Sign-off list for the first stable release and its public website. Use it before pushing the release tag and again right after GitHub Pages finishes deploying. Do not tick an item until the command or page has actually been checked.

## Release identity

- **Version:** `1.0.0`
- **Title:** Cove 1.0.0 “Horizon” — 2027 Edition
- **Tag:** `v1.0.0`
- **Release date:** 2026-12-29
- **Edition note:** “2027 Edition” is a product edition label for the 1.0 release and its website. It is not a future release date.
- **Copyright:** © 2026–2027 DevAnimecx & Cove Contributors
- **Repository:** <https://github.com/DevAnimecx/cove>
- **Website:** <https://devanimecx.github.io/cove/>
- **Install wizard:** <https://devanimecx.github.io/cove/install/>
- **License:** Apache-2.0

## What ships

- Chromium MV3 archive: `releases/cove-chrome-mv3-v1.0.0.zip` (plus canonical `cove-chrome-mv3.zip`).
- Firefox MV3 archive: `releases/cove-firefox-mv3-v1.0.0.zip` (plus canonical `cove-firefox-mv3.zip`).
- Source archive: `releases/cove-github-source-v1.0.0.zip` (plus canonical `cove-github-source.zip`).
- Checksums and metadata: `releases/SHA256SUMS.txt`, `releases/release-manifest.json`, mirrored in `public/downloads/` and embedded on the website.
- Unpacked reference build: `unpacked-chrome-mv3/`.
- Static website source in `site/`, built by `scripts/build-site.mjs` into gitignored `site-dist/`, deployed by `.github/workflows/pages.yml`.
- Separate offline companion build in `dist-everywhere/` (never inside the extension archives or `dist/`).
- SEO/GEO/AIO files generated from shared sources: `sitemap.xml`, `robots.txt` (explicit AI crawler allowances), `feed.xml`, `facts.json`, `structured-data.json`, `llms.txt`, `llms-full.txt`, `humans.txt`, `.well-known/security.txt`, per-page JSON-LD.

## Measured build (v1.0.0)

| Check | Result | Limit |
| :--- | :--- | :--- |
| Initial new-tab path (gzipped JS + CSS) | 139.4 KB | 140 KB |
| Largest lazy surface (Settings Studio) | 30.0 KB | 45 KB |
| Side dock Tools panel (`DockToolsPanel`) | 2.6 KB | 45 KB |
| Everywhere entry closure | 41.5 KB | 45 KB |
| Everywhere service worker (`sw.js`) | 0.7 KB | — |
| Background service worker | 1.7 KB | 10 KB |
| Total runtime including Everywhere | 289.2 KB | 320 KB |

`npm run budget` is the source of truth for these numbers. They measure runtime JS + CSS, not the full archive download: eight local wallpapers and bundled fonts are in the ZIPs and make no network requests.

## Pre-push verification gates

Run from the repository root after the final source edit, with `test-results/`, `playwright-report/`, and `blob-report/` removed first.

- [x] `npm run typecheck` — TypeScript project and Node configs pass.
- [x] `npm test` — 149 tests across 21 files pass.
- [x] `npm run build` — extension, Everywhere companion, archives, unpacked build, checksums, and release manifest rebuilt.
- [x] `npm run test:core` — 3 integration audits pass (packaging + budgets, product integrity, Everywhere separation).
- [x] `npm run budget` — 5 split-budget gates pass; totals above match `npm run budget`.
- [x] `npm run test:site` — 17 site tests pass, including download checksum verification, JSON-LD/FAQ parity, no remote assets, no stale claims, and root SEO file sync.
- [x] `npm run sync:seo -- --check` and `npm run sync:version -- --check` — root AI/SEO files and manifests match their sources.
- [x] `npm run test:e2e` — 41 Playwright E2E/axe tests pass (6 smoke + 5 M1 + 4 M2 + 4 M3 + 3 M4 + 2 M5 + 5 M6 + 5 Everywhere + 7 axe; axe scans are automated checks, not a formal WCAG audit).
- [x] `npm run test:visual` — 6 platform-specific visual baselines pass.
- [x] `npm run verify` — 94/94 release artifact, CSP, icon, wallpaper, archive, checksum, and manifest checks pass.
- [x] `COVE_REQUIRE_DOWNLOADS=1 npm run build:site` — 8 pages and 5 downloads built from the verified manifest.
- [x] Source archive inspection — contains no `node_modules`, `dist`, `dist-everywhere`, `site-dist`, `releases`, `unpacked-chrome-mv3`, `test-results`, `playwright-report`, or `blob-report`.

A local Playwright browser pass over the built preview (Chromium at desktop and mobile widths, in addition to the committed tests) checked:

- [x] All pages return 200 and an unknown path returns the `404.html` page with status 404.
- [x] No console errors on content pages (the only console message is the expected 404 document response), no failed assets, and no requests to any host other than the local preview server.
- [x] One `h1` per page, no horizontal overflow at 390 px, fonts loaded, and reduced-motion mode keeps content visible with instant scrolling.
- [x] Theme toggle persists `cove-site-theme`; light-mode primary buttons keep white text on the cobalt gradient; dark mode renders correctly.
- [x] Install wizard switches between 5 browsers and 3 operating systems, updates the filename, checksum, download link, one-line command, and verify command, and persists checklist progress across reloads.
- [x] Home metrics count up to the measured values, and the screenshot gallery lightbox opens and closes with Escape.
- [x] The three versioned ZIP downloads return 200 with byte sizes matching `releases/release-manifest.json`.

## Publish the release

1. Confirm `git status` is clean and `git rev-list --count db3d753..HEAD` reports the intended release history.
2. Push `main` to `https://github.com/DevAnimecx/cove`.
3. Confirm **Settings → Pages → Build and deployment → Source** is **GitHub Actions** (or enable it once with `gh api -X POST repos/DevAnimecx/cove/pages -f build_type=workflow`).
4. Create and push the annotated tag:

   ```bash
   git tag -a v1.0.0 -m "Cove 1.0.0 Horizon - 2027 Edition"
   git push origin v1.0.0
   ```

5. Set the repository **Website** field to `https://devanimecx.github.io/cove/` and update About/topics/social preview from [Repo metadata](repo-metadata.md).
6. Confirm the `CI & Release Packaging` workflow is green. It runs unit, core, budget, site, E2E, verify, and site-build gates, restores the committed checksum-verified archives, and publishes them to the GitHub Release for `v1.0.0`.
7. Confirm the `Deploy Website` workflow is green and the deployment URL is `https://devanimecx.github.io/cove/`.

## Verify after deploy

- [ ] `https://devanimecx.github.io/cove/` loads over HTTPS with the Horizon hero, metrics, gallery, and install strip.
- [ ] `/install/`, `/privacy/`, `/docs/`, `/changelog/`, `/compare/`, `/faq/` return 200; `/404.html` renders for a missing path with `/cove/`-rooted assets.
- [ ] `/sitemap.xml`, `/robots.txt`, `/feed.xml`, `/llms.txt`, `/llms-full.txt`, `/facts.json`, `/structured-data.json`, `/humans.txt`, and `/.well-known/security.txt` return 200 with canonical `https://devanimecx.github.io/cove/` URLs.
- [ ] `/downloads/cove-chrome-mv3-v1.0.0.zip`, `/downloads/cove-firefox-mv3-v1.0.0.zip`, `/downloads/cove-github-source-v1.0.0.zip`, `/downloads/SHA256SUMS.txt`, and `/downloads/release-manifest.json` return 200.
- [ ] SHA-256 values on `/install/` match both the live download files and the GitHub Release assets.
- [ ] The GitHub Release for `v1.0.0` lists the Chrome ZIP, Firefox ZIP, source ZIP, canonical ZIPs, `SHA256SUMS.txt`, and `release-manifest.json`, with the 2027 Edition release copy and honest manual-install limitations.
- [ ] The site makes no requests to any host other than `devanimecx.github.io` in browser devtools.
- [ ] Optional: submit `https://devanimecx.github.io/cove/sitemap.xml` in search consoles you own.

## Honest limitations to keep in release copy

- Manual install only in 1.0.0; not on the Chrome Web Store or Firefox Add-ons.
- No account, no cloud sync, no analytics, no Cove server.
- No paywall bypass.
- Firefox release requires signed add-ons for persistent installs; temporary loading works today.
- Automated axe checks only; not a formal WCAG audit.
- Cove Mind is optional and off by default, requires your own OpenAI-compatible endpoint/model, and its output can be wrong.
- Cove Everywhere is a companion PWA, not an extension replacement, and does not sync automatically.
- Website theme preference and install checklist progress live only in browser `localStorage`.

## If something goes wrong

1. Re-run the failing gate locally and read the first real error, not only the summary.
2. If the release assets or checksums are wrong, mark the GitHub Release as a pre-release or draft, remove the tag/release, fix the cause, rebuild, and re-tag.
3. If a website page is wrong, fix it on `main` or via `workflow_dispatch` on the Pages workflow; Pages keeps serving the last successful deployment until the new one is ready.
4. Never weaken a gate or claim an unverified result to get a launch out.
