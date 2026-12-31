# Roadmap

Cove 1.0.0 “Horizon” — 2027 Edition is released (tag `v1.0.0`, released 2026-12-29). The roadmap is a set of priorities, not a promise of dates. Items move when the work is ready and the release gates pass.

## Guiding constraints

1. Keep the runtime local-first and account-free.
2. Keep the runtime JS + CSS inside the split code budgets: 140 KB gzipped initial new-tab path, 45 KB per lazy surface, 10 KB background worker, 320 KB total, unless a deliberate, documented exception is approved.
3. Do not add engagement metrics, ads, or a recommendation server.
4. Prefer platform APIs over new dependencies.
5. Ship accessibility and privacy improvements before growth features.
6. Keep AI optional and off by default: any future AI feature must use a provider the user chooses, confirm before writes, and treat web content as untrusted.

## Shipped in Cove 1.0 “Horizon” (2027 Edition)

Cove 1.0 turns the new tab into a calm operating layer for the browser, shipped phase by phase behind the same release gates and released on 2026-12-29 alongside the 2027 Edition website. Primary surfaces: Home (Stillwater, Rooms, Layout 2.0), Read (Discover, Library, Reader), Studio (Atelier, Gallery, Worlds), Focus, Sidekick, and Everywhere (an installable PWA companion, not a mobile new-tab override).

- [x] M0 - Platform reset: split budgets and lazy surfaces, schema migrations, permissions pruned to what the code calls, Playwright smoke/axe/visual harness, and a PWA/Everywhere feasibility spike.
- [x] M1 - Stillwater: reduced-chrome calm home (`5`), Rooms (starter Plan/Read/Write contexts capturing visible cards, Quick Access groups, atmosphere, sound mix, and sound mode; create/rename/tune/delete up to 12; cycle with `r`), Layout 2.0 (explicit column/row spans plus Airy/Balanced/Compact density, keyboard edit dock), schema v9 migrations, 11-section Settings Studio, and M1 E2E + visual baselines.
- [x] M2 - Studio, Worlds & Gallery: five read-only starter Worlds plus up to 12 custom named local scene + optics presets (schema v10 migrations, name validation, rename, recapture, confirm-remove), a lazy-loaded Studio Gallery sheet (bundled 4K scenes with luminance metadata, Worlds chips, optics sliders/toggles, theme buttons, Full Studio handoff), the Atelier & Worlds settings section, command-palette entries, and M2 E2E + accessibility coverage. No new permissions or network destinations.
- [x] M3 - Workspace & Tabs: window- and tab-group-aware workspace summary (windows, colored groups, pins, audio, suspended counts), per-window colored domain grouping (`tabs.group` / `tabGroups.update`, standalone local fallback), Updates triage filter with unread badges and `Open first`, row group tags, accessible workspace bar with group chips, scoped Tab Sessions (current window by default or all windows), validated URL paste, inline rename, recapture with `updatedAt`, two-step delete confirmation, expanded group/pin rows, focused-window restore with best-effort pins/groups, focus trap and opener focus return, command-palette save-all/recapture/group entries, and M3 unit, E2E, and axe coverage. No new permissions or schema bump.
- [x] M4 - Command & Quick Capture: lazy Quick Capture inbox (`C`, side dock, palette, or context menu **Capture to Cove**) for local tasks, notes, and links; task/note/link parsing with prefixes, bare-host normalization, and labelled links; complete/clear/convert tasks to the pinned Notes checklist, save notes locally, and send links to Read Later; inline `todo:`/`link:` palette capture; backup schema v7; Quick Capture E2E and axe coverage. No new permissions or network destinations.
- [x] M5 - Sidekick: lazy local briefing panel (`S`, side dock, or palette **Open Sidekick**) that restates the current Room, stage, focus state, open captures, reading/notes counts, and workspace summary without inventing scores or recommendations; hands off to Quick Capture, Focus, Tab Sessions, and the command palette; focus trap, opener focus return, and M5 E2E coverage. No network calls.
- [x] M6 - Focus & Sound: lazy Focus Review with a rolling seven-day summary (completed sessions, focused minutes, active days, average session, top intentions), editable/deletable completed sessions, per-session reflection notes, repeat sprint, and a command-palette entry; optional per-session focus note; explainable, dismissible Focus Sound suggestions persisted as `dismissedSoundKey`; sixth procedural texture **Deep Brown Noise** (`soundMix.brown`, default 0); M6 E2E and axe coverage. No new permissions or network destinations.
- [x] M7 - Edition, Library & Reader + optional Cove Mind: lazy Library merges Read Later with cached Discover articles, full-text search, local tags, unread filter, offline badges, standalone HTML export, print, and local removal; Reader adds serif/sans, Small/Medium/Large scale, and Glass/Paper/Night paper tone controls plus print and standalone HTML export; optional, off-by-default **Cove Mind** that talks only to a user-configured OpenAI-compatible chat-completions endpoint (HTTPS or loopback HTTP), keeps the API key in memory/session storage only, wraps source text as untrusted data, confirms before writing a note, and never ships a provider, model, or key. Settings schema v11, backup schema v8 (including Read Later tags), and 12 Settings sections (Cove Mind added). M6/M7 E2E and axe coverage.
- [x] M8 - Passport, Everywhere & platform trust: first-run onboarding modal that explains network defaults with per-feature opt-outs, remembers dismissal, and can be replayed from Settings → General or the palette; separate installable offline **Cove Everywhere** PWA companion (`dist-everywhere/`, service worker precache, no network calls, accounts, sync, or extension APIs) for Read Later, Notes, Quick Capture, and JSON continuity; refreshed docs, privacy ledger, release artifacts, and split budgets (initial new-tab path, lazy surfaces, Everywhere entry, background worker, and total runtime). M6, Everywhere, and axe coverage.

## Now: 1.0.x hardening

- [x] Cross-platform release packaging and checksums.
- [x] Strict import validation for backups.
- [x] Story ID collision repair for cached Discover feeds.
- [x] Documentation suite and launch assets.
- [x] Playwright smoke suite against offline fixtures (built app in Chromium).
- [x] Automated axe accessibility scan across the dashboard, overlays, stages, settings, toolbar, and reader.
- [x] Split code budgets with heavy surfaces lazy-loaded on demand.
- [ ] Visual regression baselines in CI (baselines exist locally per platform).
- [ ] Manual accessibility audit with published findings.
- [ ] Extension install/load smoke in a real browser profile.
- [ ] Fix any feed-specific extraction regressions reported by users.

## Next: 1.1 and store readiness

- [ ] Chrome Web Store and Firefox Add-ons packaging review (Cove 1.0.0 is manual install only).
- [ ] Privacy policy and permission justification pages suitable for store review.
- [ ] Signed release artifacts and a documented verification path.
- [x] First-run onboarding that explains network features and opt-outs.
- [ ] Import/export round-trip tests across at least two previous backup versions.
- [ ] Localized settings descriptions for all five locales.
- [ ] A public compatibility matrix for Chromium and Gecko versions.

## Later: reading and focus depth

- [x] Full-text search across the local article cache (Library searches Read Later and cached Discover articles).
- [x] Saved-story collections with local tags (Read Later tags, filterable in Library and carried in backups).
- [x] Reader typography controls and a print/export path (serif/sans, three scales, Glass/Paper/Night tones, standalone HTML export and print).
- [ ] Per-source mute and priority rules.
- [x] Focus session notes and a weekly local review (per-session notes and rolling seven-day Focus Review).
- [x] Adaptive sound suggestions that are explainable and dismissible.
- [x] More procedural soundscapes, still without audio files (Deep Brown Noise).

## Exploratory

- [ ] Optional encrypted local backup.
- [ ] WebDAV or file-system sync that the user controls.
- [x] A portable web build with the same local data model (Cove Everywhere PWA companion: reading, capture, notes, and JSON continuity; not a full extension replacement).
- [ ] A command-line exporter for notes and read-later items.
- [ ] Firefox container-aware tab sessions.
- [ ] Reduced-motion and high-contrast presets.

## Non-goals

- A Cove account, cloud sync, or subscription.
- Advertising, sponsored stories, or affiliate ranking.
- Selling or sharing local data.
- A remote recommendation model or telemetry.
- Infinite scroll optimized for time on page.
- A paywall bypass.
- A native mobile app in the near term; Everywhere is an installable PWA companion, not a new-tab override.
- A team workspace or enterprise admin console.
- Autonomous AI actions without user confirmation, or a remote-code plugin marketplace.
- Crypto features or a Safari extension promise.
- Chasing a feature checklist at the expense of the code budget.

## How priorities are chosen

1. **Correctness and trust** - data loss, security, broken installs, misleading claims.
2. **Access** - keyboard, screen reader, localization, low-end devices.
3. **Core loop** - new tab, reading, focus.
4. **Polish** - visual and copy refinements.
5. **Growth** - launch and distribution work.

A feature that violates a guiding constraint is rejected even if it is popular. A feature that improves trust or access can jump the queue.

## Release rhythm

There is no fixed cadence. A release ships when:

- the test suite, typecheck, build, budget, and verification pass,
- the manual QA checklist is complete,
- the changelog and docs are updated,
- the archives and checksums are regenerated,
- a maintainer has reviewed the diff.

## Suggesting a roadmap change

Open a discussion with:

- the user problem,
- the proposed behaviour,
- the privacy and performance impact,
- the maintenance cost,
- what you would cut to stay within the budget.

Roadmap discussions are prioritization conversations, not feature auctions.

## Related reading

- [Features](features.md)
- [Comparison](comparison.md)
- [Releasing](releasing.md)
- [Contributing](contributing.md)
