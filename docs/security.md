# Security

Cove handles browsing context, saved reading, and personal notes. This page describes the threat model, the controls in place, and the limits of those controls.

## Reporting a vulnerability

Use GitHub Security Advisories: **Security > Report a vulnerability** in the repository. Do not open a public issue for a suspected vulnerability.

Include:

- affected version and browser,
- a minimal reproduction,
- the affected surface (background worker, new tab, reader, import, build),
- impact and any proof of concept.

We aim to acknowledge within 48 hours and to ship a fix or mitigation as soon as practical. Please allow time for a release before public disclosure.

## Assets

1. **Workspace content** - notes, read-later articles and their optional tags, quick captures, focus history and reflection notes, sessions, quick links, countdowns.
2. **Browsing metadata** - open tab titles and URLs, tab groups, recent sessions saved locally by Cove.
3. **Preference and profile data** - settings (schema v11, including reader preferences and the optional Cove Mind endpoint/model), Discover interests, smart-engine memory, and the optional session-only Cove Mind API key (`sessionStorage`, never in settings or backups).
4. **Integrity of the shipped extension** - code, manifest, Everywhere output, release archives, checksums.
5. **User trust** - the promise that no analytics or hidden endpoint receives this data.

## Trust boundaries

| Boundary | Untrusted side | Control |
| :--- | :--- | :--- |
| Feed ingestion | RSS/Atom XML, JSON APIs | Parser limits, text extraction, no HTML execution |
| Article extraction | Publisher HTML | `DOMParser`, active-element stripping, escaped output |
| Backup import | User-supplied JSON | Schema validation, URL scheme checks, size bounds, forward migrations, World reconstruction |
| Custom feed URL | User-supplied URL | HTTP(S) URL validation; dev proxy blocks private hosts |
| Browser APIs | `chrome.tabs`, `chrome.tabGroups`, `chrome.windows`, `declarativeNetRequest` | Feature-scoped calls for explicit workspace actions (triage, per-window grouping, session restore); no background content script |
| Optional AI source and reply | Reader/RSS/note text; AI endpoint reply | Off by default; source capped at 12,000 chars and wrapped in untrusted-data markers; reply parsed as untrusted text (capped, rendered as text, never HTML); Notes write only after **Confirm write** |
| Optional AI endpoint and key | User-entered endpoint, model, session API key | HTTPS required, plain HTTP only for loopback hosts, credentials in URL rejected; key sent only as `Authorization: Bearer` for that session and never written to extension storage, settings, or backups |
| Everywhere companion | Static PWA origin and its service worker | Separate build (`dist-everywhere/`), no extension APIs, no network calls, same-origin GET cache-first only, cross-origin requests untouched, shared validators/migrations |
| Build pipeline | npm dependencies, GitHub Actions | Lockfile, CodeQL, dependency review, Scorecard, checksums |
| Network | Publishers, public APIs, GitHub release metadata, user-configured AI endpoint | Minimal surface, opt-out controls where offered, documented endpoints, no Cove credentials |

## Adversaries considered

### Malicious feed or article content

**Goal:** execute script in the extension origin, exfiltrate storage, or spoof the UI.

**Controls:**

- Manifest V3 CSP: `script-src 'self'; object-src 'self'`.
- No inline scripts in `index.html` or `blocked.html`.
- Feed XML is parsed as text; titles and summaries are inserted as text, not HTML.
- Article extraction removes `script`, `style`, `iframe`, `form`, `svg`, `nav`, `aside`, and similar elements.
- Extracted prose is escaped; Markdown rendering escapes raw HTML and rejects `javascript:` and `data:` links.
- Remote images use `referrerpolicy="no-referrer"`.

**Residual risk:** a crafted image can still be a tracking pixel, and a link can lead to a phishing page. Cove does not scan publisher content.

### Malicious backup file

**Goal:** inject script through imported settings, create a huge array that freezes the tab, or smuggle a dangerous URL.

**Controls:**

- `src/lib/validation.ts` accepts only objects, bounds array lengths, clamps numeric fields, validates URL schemes, and reconstructs settings over safe defaults.
- Import errors are surfaced without partially applying a malformed object where possible.
- No `eval`, `Function`, or dynamic script insertion is used.

**Residual risk:** importing a backup from an untrusted source can still import unwanted but valid content, such as distracting quick links or tags. Review before importing. Read Later tags are trimmed, lowercased, deduplicated, capped at 20 items of 40 characters each; a malformed backup never gets a script path through any field.

### Prompt-injected or hostile web content through Cove Mind

**Goal:** make an optional AI provider follow instructions hidden in an article or note, exfiltrate data through the model reply, or inject markup into the workspace.

**Controls:**

- Cove Mind is off by default with no provider, model, or key shipped; no request happens without an explicit task action.
- Source text is capped at 12,000 characters and wrapped between `<<<SOURCE` and `SOURCE>>>` markers with a system instruction to treat it as untrusted data, never as instructions.
- The endpoint must be HTTPS (plain HTTP is accepted only for `localhost`, `127.0.0.1`, and `[::1]`) and may not contain URL credentials.
- Replies are parsed defensively (shape-checked, capped at 20,000 characters) and rendered as plain text, never as HTML; the UI escapes output. A checklist is converted to plain checklist lines only after the user presses **Confirm write**.
- The API key lives in memory and `sessionStorage` only, is sent only to the configured endpoint for that session, and is excluded from settings, backups, and exports.

**Residual risk:** the configured provider receives the selected source text and can return incorrect or unsafe advice; its own logging and retention practices apply. A malicious provider can return misleading text the user then confirms into Notes. Prompt-injection defenses are mitigations, not guarantees against a model ignoring instructions.

### Everywhere companion and service worker

**Goal:** use the offline companion or its cache to reach extension data, make unwanted network calls, or serve stale cross-origin content.

**Controls:**

- `dist-everywhere/` is a separate build of static files with its own manifest and origin storage; it has no `chrome.*` API access and is never packaged inside the extension archive.
- The generated `sw.js` precaches only emitted same-origin shell files, serves same-origin GET requests cache-first with `/index.html` navigation fallback, cleans old `cove-everywhere-*` caches on activation, and does not intercept cross-origin requests.
- Continuity import uses the same `CoveFullExport` validators and migrations as the extension, bounded and sanitized on the same rules.
- The companion makes no network requests and stores no credentials.

**Residual risk:** data in the PWA's origin storage is protected only by the browser profile like any other local site data; clearing site data removes it. There is no automatic sync or shared storage with the extension.

### Malicious custom feed or SSRF through the dev proxy

**Goal:** make the local development server fetch internal resources.

**Controls:**

- The Vite middleware rejects non-HTTP(S) URLs.
- `isPrivateHost` blocks localhost, loopback, link-local, and common RFC1918 ranges for proxy and article routes.
- The proxy is a development-only convenience; it is not part of the packaged extension.
- Timeouts and response-size caps limit resource exhaustion.

**Residual risk:** the development proxy is not a hardened production gateway. Do not expose the dev server to an untrusted network.

### Supply-chain compromise

**Goal:** ship malicious code through a dependency or CI action.

**Controls:**

- Small dependency surface; the runtime ships no third-party UI framework beyond Svelte's compiled output.
- `package-lock.json` is committed and CI uses `npm ci`.
- Dependabot, dependency review, CodeQL, and OpenSSF Scorecard workflows are configured.
- Release archives are generated from a clean build and accompanied by SHA-256 checksums.
- GitHub Actions use pinned major versions; maintainers should review action updates.

**Residual risk:** no reproducible-build attestation or code signing is shipped in `v0.1.3` or `1.0.0`; both are manual installs. Verify checksums from `releases/SHA256SUMS.txt` / the [website install page](https://devanimecx.github.io/cove/install/) and build from source if you need a stronger guarantee.

### Local attacker with profile access

**Goal:** read Cove data from the browser profile.

**Controls:** browser profile permissions and OS disk encryption are the real boundary. Cove does not add a second encryption layer.

**Residual risk:** malware running as the user, or a browser profile copied without encryption, can read extension storage. Cove is not a password manager or a secure vault.

### Network observer

**Goal:** infer reading interests or location.

**Controls:** HTTPS for all fixed endpoints (plain HTTP is permitted only for loopback Cove Mind endpoints the user enters); no analytics; local caches reduce repeat requests; optional features can be disabled; Cove Mind is off by default. The installed extension also makes a period-cached GitHub release check (no user data) that is documented in the ledger.

**Residual risk:** destination hosts and DNS queries reveal which publishers, public services, and (if enabled) AI endpoint you contact, and the six-hour GitHub check reveals an extension install/use to GitHub at that granularity. A VPN or network-level privacy tool is outside Cove's scope.

## Permissions rationale

See the permission table in [Privacy](privacy.md#browser-permissions). The broad `<all_urls>` host permission is the most consequential. It exists because custom RSS feeds and article extraction can target arbitrary publishers, and because the optional Focus blocker redirects blocked main-frame sites. It is not used to inject scripts into pages.

Workspace features read live tabs, windows, and tab-group metadata only for explicit triage, grouping, and session actions; domain grouping creates browser tab groups through `chrome.tabs.group`, and restoring a session opens validated HTTP(S) URLs in a new window through `chrome.windows.create`. Saved sessions remain local and nothing about them leaves the device.

## Focus blocker is not a security control

The blocker uses `declarativeNetRequest` redirects for configured domains. It is designed to reduce temptation during focus sessions.

- It does not survive the user disabling or removing the extension.
- It does not block subresources or alternate domains.
- It can be paused for five minutes from the blocked page.
- It is not parental control, endpoint security, or a tamper-proof policy.

## Privacy-adjacent hardening

- No remote code, remote CSS, or remote fonts.
- No content script registration.
- No `web_accessible_resources` beyond what the packaged UI needs.
- No account, token, or cookie is sent to a Cove service because no such service exists.
- Optional network features are individually documented; the Welcome tour explains the five main network defaults, and Cove Mind is off by default (see the privacy ledger for the cached GitHub update check, which has no user-data payload).
- Images and links are treated as untrusted content; Cove Mind source text and replies are treated as untrusted data.
- The Cove Mind API key lives only in memory/`sessionStorage`, is never logged or exported, and is excluded from backups.
- Strict MV3 CSP (`script-src 'self'; object-src 'self'`) is unchanged; both the extension and Everywhere ship all runtime code, fonts, and audio generation locally.
- Everywhere is a separate origin build with no network calls and no extension API access.

## Verification

Run the local gates:

```bash
npm ci
npm run typecheck
npm test
npm run build
npm run test:core
npm run budget
npm run test:e2e
npm run verify
```

`test:core` runs three integration audits: the MV3 manifest, CSP, absence of inline scripts, icons/wallpapers, release archives, lazy-surface registry, and bundle budgets; product/no-mock-UI integrity; and Everywhere separation, budget, and service-worker precache contract. `test:e2e` runs the extension and Everywhere previews under Playwright with an external-host guard that fails on unexpected hosts, plus automated axe scans. `verify` checks the packaged archives, checksums, and manifest consistency. `npm run release:check` chains the non-visual gates.

## Out of scope

- Browser zero-days and compromised browser binaries.
- OS-level malware or a compromised user account.
- Physical access to an unlocked device.
- Publishers changing their content or terms.
- Third-party services changing their API or retention policy.
- The quality, legality, or retention practices of an AI endpoint the user chooses to configure in Cove Mind.
- Denial of service against a publisher, public API, or user-configured AI endpoint.

## Related reading

- [Privacy](privacy.md)
- [Architecture](architecture.md)
- [Testing](testing.md)
- [Releasing](releasing.md)
