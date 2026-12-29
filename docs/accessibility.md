# Accessibility

Cove aims to be a calm, keyboard-friendly surface. This page describes what is implemented, what is verified, and what still needs work. It is not a claim of full WCAG conformance.

## Implemented

### Keyboard

- Global shortcuts for search, palette, settings, stages, sound, Discover, Quick Capture (`C`), Sidekick (`S`), and cycling Rooms.
- Single-key shortcuts are ignored inside inputs, textareas, selects, and contenteditable elements.
- `Esc` closes the topmost surface in a predictable order (the Welcome tour first, then Sidekick, Focus Review, Library, Cove Mind, Quick Capture, reader, story, smart engine, settings, sound mixer, weather, edit mode, Studio Gallery, and Tab Sessions). In Tab Sessions, `Esc` first cancels an active inline rename or delete confirmation without closing the dialog.
- The command palette is operable with arrow keys and `Enter`.
- The side dock Tools panel opens with focus on its first tool, moves between tools with `ArrowDown`/`ArrowUp`/`Home`/`End`, closes with `Esc` while returning focus to the Tools button, and closes on an outside pointer/focus or stage switch. Choosing a tool focuses Tools before opening the surface so the surface's focus restoration lands on a stable dock control.
- Tab Sessions, Quick Capture, Sidekick, Focus Review, Library, Cove Mind, and the Welcome to Cove tour trap Tab/Shift+Tab focus within the dialog, focus the dialog on open, close with `Esc`, and return focus to their opener.
- Extension commands are registered in the manifest and can be rebound by the user.

### Semantics

- Interactive controls are native `button` elements where possible.
- Settings toggles use `role="switch"` with an accessible name and checked state. The Welcome tour's five network controls are native labelled checkboxes inside a labelled `Network features` group, and Quick Capture kinds are a labelled button group with `aria-pressed`; the Sound Sanctuary suggestion exposes its reason as text and a labelled dismiss button.
- Room switcher buttons, Layout 2.0 selection controls, World cards/chips, Studio Gallery scene cards, gallery optics toggles, Tab Sessions scope buttons, Quick Capture kind buttons, Focus Review and Library filter controls, and triage filter tabs use native buttons with `aria-pressed`, `aria-selected`, and/or tab semantics where they reflect state.
- The Bento workspace summary bar is a labelled `role="group"`; the Tab Sessions dialog has `aria-labelledby` and labelled inputs; decorative color dots are paired with text group names. Sidekick, Focus Review, Library, Cove Mind, Quick Capture, and the Welcome tour all expose labelled modal dialog semantics, and Cove Mind exposes labelled source-type and task groups plus a labelled reply region.
- Navigation rails use `nav` with labels; the Edit Layout dock is a labelled region with `role="toolbar"`. The side dock is a labelled `nav` whose Tools button is a disclosure (`aria-expanded`, `aria-controls`) opening a labelled `Cove tools` region of native buttons with icon + label rows and text count chips.
- Images have alt text; decorative marks are hidden where appropriate.
- Form fields have associated labels or accessible names.

### Focus

- A global `:focus-visible` rule draws a two-pixel accent outline with an offset.
- Focus is not indicated by colour alone.
- Modal surfaces close with `Esc` and return the user to the previous context where implemented. Studio Gallery, Tab Sessions, Quick Capture, Sidekick, Focus Review, Library, Cove Mind, and the Welcome tour trap Tab focus and restore focus to their opener; Tab Sessions also moves focus to its delete confirmation. In Focus Review, deleting a completed session stays keyboard-operable with a two-step confirmation.

### Motion

- `prefers-reduced-motion: reduce` disables non-essential transitions.
- No infinite decorative animation runs behind body text.
- The audio visualizer is driven by real data and stops when audio stops.

### Contrast and type

- Body text and controls target WCAG AA contrast against their surfaces.
- Muted text is reserved for metadata, not the only label of a control.
- UI scale options increase base size and spacing.
- Fonts are local, so text does not disappear while a third-party font loads.

### Audio

- Audio starts only after a user gesture.
- Volume is adjustable, and the mixer's Deep Brown Noise and other texture sliders are labelled range controls.
- Sound can be stopped from the mixer or the focus stage.
- The speech shield is a gentle filter, not a masking promise.
- Sound suggestions show a visible reason and can be dismissed with a labelled button; dismissing never starts audio.

### Automated checks

`npm run test:e2e` runs `@axe-core/playwright` (WCAG 2.0/2.1 A, AA, and best-practice tags) against the production preview builds and fails on any violation. Seven tests in `e2e/a11y.spec.ts` cover: the Bento dashboard (including the workspace summary bar, group chips, and Updates filter), the open side dock Tools panel (with its keyboard and focus-return behavior), and overlays (Command Palette, Smart Engine Inspector, Sound Sanctuary, Tab Sessions empty and populated states with expanded rows, inline rename, and delete confirmation, Studio Gallery, Quick Capture, and Sidekick); all **twelve** Settings Studio sections; the Edit Layout toolbar and Cove News reader; workspace summary and populated session controls; the Discover, Focus Sanctuary, Ambient Home, Stillwater, and Stillness stages; the Welcome tour and empty Horizon modals (Focus Review, Library, Cove Mind); and populated Focus Review, Library, and configured Cove Mind states. Five tests in `e2e/everywhere.spec.ts` also run axe against the Everywhere PWA's empty, populated, and light surfaces. Automated checks do not replace the manual and screen-reader passes listed below, and passing them is not a formal WCAG audit.

## Verification status

| Area | Status |
| :--- | :--- |
| Keyboard paths | Implemented, manually checked |
| Focus visibility | Token-level rule, manually checked |
| Switch semantics | Covered by `tests/core.test.mjs` |
| Reduced motion | CSS media query present |
| Colour contrast | Designed for AA and checked by the automated axe scan, not formally audited |
| Screen reader pass | Not yet published |
| Automated axe scan | In CI via `npm run test:e2e` (zero violations on covered extension and Everywhere surfaces; Chromium only) |
| 200% zoom / reflow | Manually checked at common widths |
| RTL layout | Not supported |

## Known gaps

1. **No formal WCAG audit.** The project should not claim "WCAG AA compliant" until an audit is published; automated axe checks are a regression gate, not an audit.
2. **No screen-reader test matrix.** VoiceOver, NVDA, and Orca passes are welcome contributions.
3. **Some custom controls need review.** Icon-only buttons, drag-and-drop reordering, and the audio mixer need a dedicated accessibility pass.
4. **Discovery and reading surfaces are dense.** Feed cards and the reader toolbar should be tested with keyboard-only navigation and zoom.
5. **Motion and blur are user-controlled but not automatically reduced.** The system preference is respected, but users may still want a one-click "reduce effects" preset.
6. **No RTL locale.** Arabic, Hebrew, and other RTL languages are not supported yet.
7. **Touch targets.** Compact scale may produce targets below 44px in dense areas; spacious scale is the recommended touch configuration.

## Testing checklist

### Keyboard only

- [ ] Reach search, palette, settings, stages, Discover, and sound without a mouse.
- [ ] Open and close every modal with `Esc` (Welcome tour, Quick Capture, Sidekick, Focus Review, Library, Cove Mind, Studio Gallery, Tab Sessions, reader, settings).
- [ ] Move through the palette with arrows; run with `Enter`.
- [ ] Change a setting with the keyboard; toggle a Welcome tour network switch with Space.
- [ ] Start and stop a focus session; edit, confirm-delete, and repeat a Focus Review session; dismiss a sound suggestion.
- [ ] Reach the reader controls and return to the feed; search and filter Library by tag and open/export an item.

### Zoom and reflow

- [ ] 200% browser zoom at 1280px width.
- [ ] 400% zoom at 1280px width (320 CSS pixels).
- [ ] No horizontal scrolling for body content.
- [ ] Text does not overlap controls.

### Screen reader

- [ ] The page has a sensible title and landmark structure.
- [ ] Switch roles announce on/off.
- [ ] Decorative images are skipped.
- [ ] Live notifications are announced without stealing focus.
- [ ] The reader's progress and controls are understandable.

### Motion and audio

- [ ] Enable reduced motion; confirm transitions are removed.
- [ ] Start audio; confirm it is user-initiated and stoppable.
- [ ] Confirm the visualizer stops with audio.

## Contribution guide

If you fix an accessibility issue:

1. Describe the user impact.
2. Include the browser, assistive technology, and steps.
3. Add a test where the behaviour can be tested without a browser.
4. Update this page and the manual checklist.
5. Avoid "accessibility overlay" solutions. Fix the semantics.

## Related reading

- [Design system](design-system.md)
- [Keyboard shortcuts](keyboard-shortcuts.md)
- [Testing](testing.md)
- [Features](features.md)
