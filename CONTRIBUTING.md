# Contributing to Cove

Thank you for helping build a calmer, local-first web!

## Core Engineering Principles

1. **Zero Mocks, Ever**: Never add fake/simulated browser tabs, seeded fake analytics, or placeholder controls. Every metric and control must reflect real runtime state.
2. **Split Code Budgets**: Runtime JS + CSS across the extension (`dist/` + `dist/background.js`) and the separate Everywhere companion (`dist-everywhere/`, including generated `sw.js`) is measured by `npm run budget` in CI and checked by `tests/core.test.mjs`. Limits: initial new-tab path 140 KB gzipped, each lazy surface 45 KB, the Everywhere entry 45 KB, background worker 10 KB, total runtime 320 KB. Keep dependencies near zero and heavy surfaces lazy-loaded.
3. **Offline-Capable Boot (pre-paint theme)**: Fonts (`.woff2`), icons, procedural Web Audio synthesis, and 8 curated wallpapers are bundled locally, so initial paint never waits on a network call. The cached theme is applied before the app mounts; this is not a literal zero-millisecond startup guarantee. The Everywhere companion ships its own bundled fonts and precaches its shell for offline use.
4. **Local-first by default**: No account, no Cove server, no analytics. New network destinations must be documented in the [privacy ledger](docs/privacy.md#network-ledger). Optional AI (Cove Mind) is off by default, ships no provider or key, and sends only on explicit user action to the endpoint the user configures.
5. **Manifest V3 CSP Compliance**: No inline `<script>` blocks in HTML entrypoints (`index.html`, `blocked.html`). No remote scripts, styles, or fonts.

## Local Setup

```bash
git clone https://github.com/DevAnimecx/cove.git
cd cove
npm ci
npm run dev
```

## Pre-PR Verification Checklist

```bash
npm run typecheck
npm test
npm run build
npm run test:core
npm run budget
npm run test:e2e
npm run verify
```

`npm run release:check` chains those non-visual gates. All PRs must pass the strict TypeScript check, the unit suite (149 tests across 21 files), the 3 integration audits (including lazy-surface registration and Everywhere separation), the split code budgets, and the 41 offline Playwright smoke/Horizon/Everywhere/axe tests across the extension and Everywhere previews. If a change genuinely needs more room, explain the trade-off and adjust the documented limit deliberately. Run `npm run test:visual` (6 platform-specific baselines) and update snapshots only when a visual change is intentional. Every new extension UI surface must be a lazy dynamic import — `src/newtab/App.svelte` for full surfaces, or the always-mounted `SideDock.svelte` for a dock panel like `DockToolsPanel`; register its lazy name in `tests/core.test.mjs` and add surfaces that must stay out of the first paint to `HEAVY_SURFACES` in `e2e/smoke.spec.ts`.

## Licensing

By submitting a contribution, you agree that your contribution is licensed under the [Apache License, Version 2.0](LICENSE) (per Section 5 of Apache-2.0).
