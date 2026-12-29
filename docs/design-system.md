# Design system

Cove is designed to feel like a quiet room with good light: editorial type, restrained colour, soft spatial layers, and controls that appear when needed. The system is implemented with CSS custom properties in `src/newtab/styles/tokens.css` and `src/newtab/styles/themes.css`.

## Principles

1. **Calm is a feature.** Fewer simultaneous accents, generous negative space, and no badge anxiety.
2. **Editorial first.** Type carries the interface. Decoration supports hierarchy rather than replacing it.
3. **Spatial, not flat.** Glass surfaces, diffuse light, and subtle depth create place without heavy shadows.
4. **Local honesty.** No fake data, no decorative metrics, no progress that is not real.
5. **Keyboard parity.** Every important action has a keyboard path or a command-palette entry.
6. **Motion with consent.** Animation clarifies state and respects `prefers-reduced-motion`.

## Colour

The default is **Smoked Dark** with the **Website Cobalt** preset. A light theme and a system-following mode are available.

### Accent presets

| Preset | Character |
| :--- | :--- |
| Website Cobalt | Sapphire blue, the default and most recognisable Cove accent |
| Harbor Teal | Cool marine green for calmer, lower-arousal sessions |
| Nordic Slate | Desaturated blue-grey for minimal setups |
| Cedar Moss | Warm green for natural wallpapers |
| Twilight | Violet-rose for evening and creative scenes |

Accents are exposed as tokens and are used for focus rings, active navigation, links, and data emphasis. They are not used for large background fills except in controlled atmospheric layers.

### Surfaces

The dark theme uses a near-black indigo canvas, layered translucent panels, one-pixel specular rims, and low-opacity highlights. The light theme uses warm paper and frosted white surfaces. Both themes share the same semantic token names so components do not branch on theme.

### Contrast

Body text targets WCAG AA against its surface. Muted text is reserved for secondary metadata, never for the only label of an interactive control. Focus rings use the accent plus an outline offset so they remain visible on glass. See [Accessibility](accessibility.md).

## Typography

### Pairings

| Pair | Display | Body / UI | Mood |
| :--- | :--- | :--- | :--- |
| Swiss | Plus Jakarta Sans | Inter | Neutral, precise, product-focused |
| Editorial | Instrument Serif | Inter | Literary, calm, magazine-like |
| Humanist | Instrument Serif / humanist sans | Plus Jakarta Sans | Warm and approachable |
| Technical | JetBrains Mono accents | Inter | Engineered, tabular, developer-friendly |

Fonts are self-hosted `.woff2` files in `public/fonts/`. There are no Google Fonts requests, no render-blocking third-party styles, and no layout shift from late font swaps.

### Scale

Three UI scales adjust the base size and spacing rhythm:

- **Compact**: dense, for large monitors and keyboard-heavy use.
- **Balanced**: default.
- **Spacious**: larger touch targets and more air.

The scale changes tokens, not individual components, so layouts stay proportional.

### Clock faces

- **Light Sans** - modern and quiet.
- **Literary Serif** - editorial display.
- **Sculptural Bold** - high-presence hero.
- **Tabular Mono** - technical, aligned digits.

## Shape and spacing

Corner profiles:

- **Architectural** - small radii, crisp edges.
- **Balanced** - default softness.
- **Sculptural Soft** - larger radii and pill-like controls.

Spacing follows a 4px base rhythm with larger gaps for stage-level grouping. Cards use internal padding that scales with the UI scale. Avoid arbitrary pixel values in components; extend tokens instead.

## Glass and atmosphere

Glass is a composition of:

- a translucent surface tint,
- a subtle border highlight,
- a diffuse shadow,
- optional backdrop blur,
- a vignette or light bloom from the wallpaper.

Backdrop blur is capped for performance. On lower-powered devices, reducing blur and vignette is the first performance lever. The atmosphere controls expose dim, blur, brightness, contrast, and vignette separately so users can tune legibility rather than accept a single preset.

### Wallpapers

Eight local scenes ship with the extension: Alpine Mist, Sheltered Cove, Summer Cumulus, Blue Hour Café, Golden Crosswalk, Aurora Fjord, Kyoto Veranda, and Still Horizon. Each has a recommended theme, luminance metadata, and an accent colour used by chameleon mode.

Wallpapers are decorative. Text contrast must remain acceptable with the wallpaper removed or replaced, which is why panels carry their own surface tint.

### Worlds and Studio Gallery

**Worlds** are named local scene + optics presets layered over the atmosphere system. Five starter Worlds ship read-only — Cloud Sanctuary, Still Horizon, Aurora Fjord, Kyoto Rain, and Twilight Café — and up to 12 custom Worlds can capture the live look. A World stores the accent preset, a bundled scene, Cloud Sky, gradient, or solid canvas, and optics (fit, dim, blur, brightness, contrast, vignette, auto-brightness, chameleon accent). Capturing a local upload or a remote URL is refused; Worlds stay portable and offline.

Applying a World updates the live backdrop and captures the active Room. Settings → Atelier & Worlds embeds the Worlds card (live pill, save, rename, recapture from the current look, confirm-remove), and the command palette exposes Apply/Live World entries. The **Studio Gallery** is a lazy-loaded sheet opened from the bottom micro-bar, side dock, or command palette: it gathers Worlds chips with inline save, the eight bundled 4K scenes with local luminance badges, Brightness / Scrim Dim / Backdrop Blur sliders, Auto-Brightness Adapt and Chameleon Accent toggles, Frosted Light / Smoked Dark buttons, and a Full Studio handoff to Settings → Atelier & Worlds. `Esc` closes the sheet and restores focus. Selection is expressed with native buttons, `aria-pressed`, and a live pill rather than colour alone.

## Motion

- Stage changes use short opacity and transform transitions.
- Panels enter with a small rise, not a bounce.
- The live audio visualizer is driven by real analyser data.
- No infinite decorative animation runs behind text.
- `prefers-reduced-motion: reduce` disables non-essential transitions and parallax.

Motion durations sit in the 120-320ms range for interface changes. Longer transitions are reserved for atmosphere and should never block input.

## Iconography

Cove uses a small set of inline SVG icons with consistent stroke weight and rounded joins. Brand icons are generated marks or local assets; external favicon services are optional. Icons never appear alone when the action is ambiguous: they are paired with a label or an accessible name.

## Components

### Layout 2.0

Layer 2.0 gives the Bento grid predictable control without free-form canvas chaos:

- **Explicit spans.** Each card stores a `colSpan` (1–6 columns) and `rowSpan` (1–3 rows). Cards saved with the older `size` field (`S`/`M`/`L`) still map to spans until they are edited.
- **Density presets.** Global density is **Airy**, **Balanced**, or **Compact**, expressed as CSS variables that adjust card gaps, internal padding, and the grid row floor. Airy uses a 22px gap, Balanced 16px, and Compact 10px. A card can override the global density or follow it.
- **Contract with the grid.** The grid does not allow arbitrary overlap. Bounded spans keep a single card from swallowing the page, and pinned cards can be reordered with the arrow controls.
- **Keyboard parity.** Settings → Bento Layout exposes global columns, density, and per-card column/row/density steppers. Inside the Bento edit dock, every toggle, span stepper, column button, and density button is a native button with `aria-pressed`; the toolbar is a labelled region with `role="toolbar"`.

### Stillwater

Stillwater is the calm home stage (`5`). It is a layout mode, not a separate app:

- The centrepiece carries the active Room name alongside the greeting, large clock, date, and the same search field used on Bento and Ambient.
- A Room rail below the search lets the user switch Rooms with `aria-pressed` buttons and opens Settings → Rooms from the “Rooms…” action.
- Entering Stillwater trims the surrounding floating corners and bottom micro-bar so the wallpaper, type, and clock breathe; global shortcuts and the command palette still work.
- It obeys the same theme, accent preset, typography scale, font pair, and reduced-motion rules as every other stage.

### Rooms

Rooms are **named local workspace contexts**, not accounts, sync profiles, or private browsing containers. A Room remembers:

- which Bento cards are visible,
- which Quick Access groups are shown,
- the atmosphere: accent preset, background type, curated scene index, gradient, and solid colour,
- the Focus Sound mix and sound mode.

Three starter Rooms ship with the default settings (settings schema v11, alongside Worlds and the reader/Cove Mind/onboarding fields): **Plan** (the classic dashboard defaults, including Cobalt/cloud/Sheltered Cove atmosphere and no sound), **Read** (Quick Access, Read Later, RSS; Harbor/pastel horizon; Calm Reading sound with no neural mode), and **Write** (Quick Access, Focus, Notes; work/dev link groups; Nordic/zen garden; rain + café sound with Creative Flow mode). Users can create up to 12 Rooms from the current setup, rename them, retune visibility, groups, sound, or atmosphere, and delete any Room while at least one remains. Switching captures the live state back into the outgoing Room before restoring the incoming one. Rooms are stored inside `CoveSettings`, included in JSON backups, and never leave the device.

### Surfaces

- Stage canvas: wallpaper or gradient plus atmosphere filters.
- Stillwater stage: single centred sanctuary column with reduced persistent chrome and a Room switcher rail.
- Side dock: a fixed single-column rail of 36px icon buttons on desktop — Dashboard, Stillwater, Discover, Ambient, Focus, a divider, Tools, and Settings — roughly 50px wide and 300px tall at the default viewport, with right-side tooltips and accessible names. **Tools** is a disclosure (`aria-expanded`, `aria-controls`) that opens the labelled **Cove tools** panel beside the rail; each tool is an icon + label row with real count chips (open captures, unread Read Later, saved sessions), a Room tag, a Playing tag, or a keyboard hint where a shortcut exists. Quick Capture, Sidekick, Library, and Sound Sanctuary sit above a divider; Command Palette, Tab Sessions, Studio Gallery, Rooms, Edit Cards, and the Smart Engine Inspector (when enabled) sit below it. An accent dot on Tools signals open captures, unread Read Later items, or tab cleanup attention. The panel is a lazy chunk (`DockToolsPanel`, 2.6 KB) loaded on first open so the rail stays inside the initial budget. Opening Tools focuses the first row; `ArrowDown`/`ArrowUp`/`Home`/`End` move between rows, `Escape` closes the panel and returns focus to Tools, and an outside pointer/focus or stage change dismisses it. Choosing a tool focuses Tools before the surface opens, so closing the surface restores focus to the dock. At 900px and narrower the rail becomes a centered bottom row and the panel opens above it, centred and width-capped to the viewport.
- Panel: glass surface with a 1px rim and a soft shadow.
- Popover: elevated panel with a stronger rim and a compact shadow.
- Modal: full-viewport scrim plus a centred or edge-aligned panel.

### Controls

- Pill switch with `role="switch"` and a visible label.
- Segmented control for mutually exclusive visual choices.
- Ghost button for secondary actions.
- Primary button for the single next action in a flow.
- Destructive action requires confirmation or an undo path.

### Empty states

Empty states explain the value of the surface and offer one action. They do not use fake sample content. For example, Read Later says what it does and invites the user to save a page; it does not preload invented articles.

## Copy

Voice: calm, specific, quietly confident. Prefer "Cove keeps your tabs healthy" over "Revolutionary AI-powered tab optimization." Avoid exclamation marks, growth language, and unverifiable superlatives. Every claim should survive a skeptical reader checking the source.

## Design review checklist

- [ ] Does the surface work in dark and light themes?
- [ ] Is the primary action obvious without colour alone?
- [ ] Can the entire flow be completed with a keyboard?
- [ ] Does it respect reduced motion?
- [ ] Are empty, loading, error, and offline states designed?
- [ ] Is any displayed number real and sourced?
- [ ] Does the layout hold at 360px and at 2560px?
- [ ] Are long labels and translated strings accommodated?
- [ ] Is the new asset local, licensed, and optimised?

## Related reading

- [Accessibility](accessibility.md)
- [Brand](brand.md)
- [Features](features.md)
- [Performance](performance.md)
