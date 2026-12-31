# Launch checklist — Cove 1.0.0 “Horizon” (2027 Edition)

Sign-off list for the first stable release and its public website. Use it before pushing the release tag and again right after deploying the website. Do not tick an item until the command or page has actually been checked.

## Release identity

- **Version:** `1.0.0`
- **Title:** Cove 1.0.0 “Horizon” — 2027 Edition
- **Tag:** `v1.0.0`
- **Release date:** 2026-12-29
- **Edition note:** “2027 Edition” is a product edition label for the 1.0 release and its website. It is not a future release date.
- **Copyright:** © 2026–2027 DevAnimecx & Cove Contributors
- **Repository:** <https://github.com/DevAnimecx/cove>
- **Website:** <https://appcove.vercel.app/> (separate `cove-landing` Next.js project on Vercel; the old GitHub Pages site has been removed)
- **Install guide:** <https://appcove.vercel.app/install>
- **License:** Apache-2.0

## What ships

- Chromium MV3 archive: `releases/cove-chrome-mv3-v1.0.0.zip` (plus canonical `cove-chrome-mv3.zip`).
- Firefox MV3 archive: `releases/cove-firefox-mv3-v1.0.0.zip` (plus canonical `cove-firefox-mv3.zip`).
- Source archive: `releases/cove-github-source-v1.0.0.zip` (plus canonical `cove-github-source.zip`).
- Checksums and metadata: `releases/SHA256SUMS.txt`, `releases/release-manifest.json`, mirrored in `public/downloads/` and on the separate `cove-landing` website.
- Unpacked reference build: `unpacked-chrome-mv3/`.
- Website: separate `cove-landing` Next.js project deployed on Vercel at <https://appcove.vercel.app/>. This repository no longer builds or deploys a static site; the old GitHub Pages site was removed.
- Separate offline companion build in `dist-everywhere/` (never inside the extension archives or `dist/`).
- Website SEO/GEO/AIO files live in `cove-landing`: `public/llms.txt`, `public/llms-full.txt`, `public/humans.txt`, `public/.well-known/security.txt`, `robots.txt`, `sitemap.xml`, `manifest.webmanifest`, JSON-LD, and `opengraph-image`.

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
- [x] `npm run sync:version -- --check` — manifests match `package.json` (the old static-site tests and SEO sync scripts were removed with the GitHub Pages site).
- [x] `npm run test:e2e` — 41 Playwright E2E/axe tests pass (6 smoke + 5 M1 + 4 M2 + 4 M3 + 3 M4 + 2 M5 + 5 M6 + 5 Everywhere + 7 axe; axe scans are automated checks, not a formal WCAG audit).
- [x] `npm run test:visual` — 6 platform-specific visual baselines pass.
- [x] `npm run verify` — 94/94 release artifact, CSP, icon, wallpaper, archive, checksum, and manifest checks pass.
- [x] Source archive inspection — contains no `node_modules`, `dist`, `dist-everywhere`, `releases`, `unpacked-chrome-mv3`, `test-results`, `playwright-report`, or `blob-report`.

A local Playwright browser pass over the separate `cove-landing` site (Chromium at 1440px desktop and 390px mobile widths) checked:

- [x] `/`, `/news`, `/install`, `/features`, `/compare`, `/privacy`, and `/changelog` return 200; an unknown route returns 404.
- [x] One `h1` per page, unique IDs where used, valid JSON-LD, no horizontal overflow at 390px, and screenshots render.
- [x] The home page contains v1.0.0 “Horizon” — 2027 Edition facts (`139.4 KB`, `Stillwater`, `Rooms`, `Cove Mind`, `Everywhere`, `149`, `Apache-2.0`) and no stale v0.1.x claims.
- [x] The `#horizon` anchor resolves from the nav and scrolls the Horizon tour into view.
- [x] Internal links and static assets return 200; the downloadable ZIP links and `/api/latest-release` resolve to v1.0.0; `/llms.txt`, `/llms-full.txt`, `/humans.txt`, `/.well-known/security.txt`, `/downloads/SHA256SUMS.txt`, and `/downloads/release-manifest.json` return 200.
- [x] Reduced-motion emulation renders the home page without errors.
- [x] Discover preview publisher logos and images resolve through `/api/logo` and `/api/image-proxy`; an upstream image that fails falls back without breaking the layout.

## Publish the release

1. Confirm `git status` is clean and `git rev-list --count db3d753..HEAD` reports the intended release history.
2. Push `main` to `https://github.com/DevAnimecx/cove`.
3. Confirm GitHub Pages remains disabled for the repository (the Pages site and `pages.yml` workflow were removed).
4. Create and push the annotated tag:

   ```bash
   git tag -a v1.0.0 -m "Cove 1.0.0 Horizon - 2027 Edition"
   git push origin v1.0.0
   ```

5. Set the repository **Website** field to `https://appcove.vercel.app/` and update About/topics/social preview from [Repo metadata](repo-metadata.md).
6. Confirm the `CI & Release Packaging` workflow is green. It runs typecheck, unit, build, core, budget, E2E, and verify gates, restores the committed checksum-verified archives, and publishes them to the GitHub Release for `v1.0.0`.
7. Confirm the Vercel deployment for the separate `cove-landing` project is live at `https://appcove.vercel.app/`.

## Verify after deploy

- [ ] `https://appcove.vercel.app/` loads with the Horizon hero, measured budgets, `#horizon` tour, and install strip.
- [ ] `/news`, `/install`, `/features`, `/compare`, `/privacy`, and `/changelog` return 200; an unknown route returns 404.
- [ ] `/sitemap.xml`, `/robots.txt`, `/manifest.webmanifest`, `/llms.txt`, `/llms-full.txt`, `/humans.txt`, and `/.well-known/security.txt` return 200 with canonical `https://appcove.vercel.app/` URLs.
- [ ] `/downloads/cove-chrome-mv3-v1.0.0.zip`, `/downloads/cove-firefox-mv3-v1.0.0.zip`, `/downloads/cove-github-source-v1.0.0.zip`, `/downloads/SHA256SUMS.txt`, and `/downloads/release-manifest.json` return 200.
- [ ] SHA-256 values on `/install` match both the live download files and the GitHub Release assets.
- [ ] `https://devanimecx.github.io/cove/` returns HTTP 404.
- [ ] The GitHub Release for `v1.0.0` lists the Chrome ZIP, Firefox ZIP, source ZIP, canonical ZIPs, `SHA256SUMS.txt`, and `release-manifest.json`, with the 2027 Edition release copy and honest manual-install limitations.
- [ ] Optional: submit `https://appcove.vercel.app/sitemap.xml` in search consoles you own.

## Honest limitations to keep in release copy

- Manual install only in 1.0.0; not on the Chrome Web Store or Firefox Add-ons.
- No account, no cloud sync, no analytics, no Cove server.
- No paywall bypass.
- Firefox release requires signed add-ons for persistent installs; temporary loading works today.
- Automated axe checks only; not a formal WCAG audit.
- Cove Mind is optional and off by default, requires your own OpenAI-compatible endpoint/model, and its output can be wrong.
- Cove Everywhere is a companion PWA, not an extension replacement, and does not sync automatically.

## If something goes wrong

1. Re-run the failing gate locally and read the first real error, not only the summary.
2. If the release assets or checksums are wrong, mark the GitHub Release as a pre-release or draft, remove the tag/release, fix the cause, rebuild, and re-tag.
3. If a website page is wrong, fix it in the separate `cove-landing` project and redeploy on Vercel; the previous deployment stays live until the new one is ready.
4. Never weaken a gate or claim an unverified result to get a launch out.
