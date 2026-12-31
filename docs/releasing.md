# Releasing

Cove ships as a Manifest V3 extension for Chromium and Gecko, plus a source archive. Releases are built locally or in CI, verified, checksummed, and published as GitHub Release assets.

## Versioning

Cove uses semantic versioning for the extension:

- `MAJOR` for incompatible data or API changes,
- `MINOR` for new user-facing capabilities,
- `PATCH` for fixes and documentation.

`1.0.0` is the first stable release (tag `v1.0.0`, released **2026-12-29**; released as **Cove 1.0.0 “Horizon” — 2027 Edition**, where “2027 Edition” is an edition label, not a future date). After 1.0, breaking data or API changes require a major version. Every migration must keep old backups importable for at least one minor release.

The backup schema has its own `version` field: **8** in 1.0.0 (6 in the earlier `v0.1.3` preview), independent of the extension version. The settings schema is **11** in 1.0.0. Do not confuse these numbers with the extension version.

## Release checklist

### 1. Prepare

- [ ] Confirm `main` is green.
- [ ] Review open security advisories.
- [ ] Update `CHANGELOG.md` with user-visible changes.
- [ ] Update relevant docs, the website (`site/data/facts.mjs`, `site/data/faq.mjs`), and screenshots.
- [ ] Check that the README claims still match the build.
- [ ] Bump `version` in `package.json`.
- [ ] Run `npm run sync:version` to update all three manifests.
- [ ] Run `npm install` if dependencies changed, and commit the lockfile.
- [ ] After building archives, run `npm run sync:seo` and `npm run build:site` so the site downloads and checksums stay current.

### 2. Verify

```bash
npm ci
npm run typecheck
npm test
npm run build
npm run test:core
npm run budget
npm run test:site
npm run test:e2e
npm run verify
npm run test:visual   # run locally on UI changes; baselines are platform-specific
npm run sync:seo -- --check
```

`npm run release:check` chains typecheck, test, build, core, budget, site tests, e2e, and verify (without visual). `npm run build` runs the extension build, the Everywhere companion build (`dist-everywhere/`), and then `scripts/package-extensions.mjs`, which:

- syncs the root manifest from `public/manifest.json`,
- copies `dist/` to `unpacked-chrome-mv3/`,
- creates the canonical and versioned Chrome ZIP,
- stages a Firefox build with `manifest.firefox.json` and creates its ZIP,
- creates a clean source ZIP excluding `node_modules`, `dist`, `dist-everywhere`, `site-dist`, `.git`, `unpacked-chrome-mv3`, `releases`, `test-results`, `playwright-report`, `blob-report`, and local caches,
- writes `SHA256SUMS.txt` and `release-manifest.json`,
- copies the archives into `public/downloads/` and `dist/downloads/` for the web preview.

The extension ZIPs are built from `dist/` only; `dist-everywhere/` is a separate output and must not be copied into `dist/` or the extension archives. The source ZIP includes the Everywhere sources (`everywhere/`, `src/everywhere/`, `vite.everywhere.config.ts`), so anyone can build it with `npm run build:everywhere`. The website is built separately with `npm run build:site` into `site-dist/`; the source packager skips `site-dist/`, `test-results/`, `playwright-report/`, and `blob-report/`, and the Pages workflow runs `COVE_REQUIRE_DOWNLOADS=1 npm run build:site` so deployment fails if the v1.0.0 archives are missing or checksums do not match.

`npm run verify` checks the manifest, CSP, icons, wallpapers, archives, checksums, and release manifest. `npm run test:site` runs the 17 static-site checks (pages, metadata, local-only assets, JSON-LD/FAQ parity, SEO file sync, download checksums when archives exist). `npm run test:e2e` runs the Playwright smoke, Horizon M1–M6, Everywhere, and axe accessibility suites (41 tests) against the two production preview servers (extension on 4173, Everywhere on 4174) with offline fixtures; install Playwright Chromium once with `npx playwright install chromium`.

For the website, also run `npm run build:site` and `npm run preview:site` (port 4175, mounts both `/` and `/cove/`). Release metadata lives in `releases/release-manifest.json`; the site's install page reads sizes and SHA-256 checksums from it, and `npm run sync:seo` keeps root `llms.txt`, `llms-full.txt`, and `assets/seo/structured-data.json` aligned with the site sources.

### 3. Manual QA

Run the checklist in [Testing](testing.md#manual-qa) in a clean Chromium profile and a Firefox 140+ profile. Pay special attention to:

- install from the packaged ZIP, not only the dev server,
- the new tab override and the first-run Welcome tour,
- Discover feed, reader typography controls, and Library,
- read later from the context menu, **Capture to Cove**, Quick Capture, and Sidekick,
- focus blocker redirect and pause, Focus Review, and Deep Brown Noise,
- audio start/stop,
- backup export/import (schema v8 round-trip; never includes a Cove Mind API key),
- Cove Mind left off by default, then optionally against a test endpoint,
- offline rendering after a cache warm-up, plus the separate Everywhere PWA (`npm run preview:everywhere`).

### 4. Tag and publish

```bash
git add -A
git commit -m "release: vX.Y.Z"
git tag -a vX.Y.Z -m "Cove vX.Y.Z"
git push origin main
git push origin vX.Y.Z
```

The CI workflow runs verification on the tag and publishes the Chrome ZIP, Firefox ZIP, source ZIP, checksums, and release manifest to GitHub Releases.

### 5. Announce

- Update the website download links and version label.
- Update the README badge and quick facts.
- Post the release notes with a short "what changed" and a "what is still limited" section.
- Do not claim store availability until the listing is live.
- Do not claim benchmark numbers that were not measured on the release build.

## Packaging details

### Deterministic archives

`scripts/package-extensions.mjs` uses:

- `tar -a` on Windows (bsdtar),
- `zip -rq` on Unix.

Both include dotfiles and avoid a dependency on a platform-specific zip library. Archive bytes can still differ across zip implementations; checksums are generated from the actual file, not assumed.

### What ships

Chrome ZIP:

- `manifest.json` (Chromium MV3),
- `index.html`, `blocked.html`,
- `background.js`,
- hashed JS and CSS,
- icons,
- fonts,
- eight wallpapers.

Firefox ZIP:

- the same payload with `manifest.firefox.json` renamed to `manifest.json`,
- a Gecko ID and `strict_min_version: 140.0`.

Source ZIP:

- repository files needed to build, including the Everywhere sources (`everywhere/`, `src/everywhere/`, `vite.everywhere.config.ts`),
- no `node_modules`, `dist`, `dist-everywhere`, `.git`, release archives, or unpacked output.

### What does not ship

- source maps,
- test files? They are in the source ZIP but not the extension ZIP,
- node_modules,
- release archives inside the extension,
- analytics or remote scripts,
- `dist-everywhere/` inside the extension archive (it is a separate PWA build).

## Checksums

`releases/SHA256SUMS.txt` lists the versioned archives. Verify with:

```bash
# macOS / Linux
shasum -a 256 -c SHA256SUMS.txt

# Windows PowerShell
Get-FileHash .\cove-chrome-mv3-v1.0.0.zip -Algorithm SHA256
```

Compare the digest to `releases/release-manifest.json`.

## Store submission

Cove 1.0.0 is manual install only and not on the Chrome Web Store or Firefox Add-ons. Before submitting to a store:

- produce a privacy policy URL,
- justify every permission, especially `<all_urls>`,
- provide screenshots that match the shipped UI,
- test the store build in a clean profile,
- confirm the package does not include development routes,
- decide whether the Vite `/api/*` middleware is excluded (it is dev-only and not in `dist`),
- prepare a support URL and a security contact.

Do not describe Cove as "available on the Chrome Web Store" until the listing is approved and live.

## Rollback

If a release is broken:

1. Unpublish or mark the GitHub Release as pre-release.
2. Publish a patch release with the fix.
3. Update the README and website to point to the last known good version.
4. Post a short incident note with impact and data implications.
5. Add a regression test if the cause was testable.

There is no auto-update channel for manual installs. Users must download the new archive; say so plainly.

## Related reading

- [Testing](testing.md)
- [Security](security.md)
- [Publish to GitHub](publish-to-github.md)
- [Launch kit](launch-kit.md)
