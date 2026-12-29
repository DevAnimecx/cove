# Keyboard shortcuts

Cove is designed to be usable without reaching for the mouse. Shortcuts are ignored while you are typing in an input, textarea, select, or contenteditable element.

## Global shortcuts

| Shortcut | Action | Notes |
| :--- | :--- | :--- |
| `/` | Focus search, or open the command palette | Focuses the search field on Bento, Ambient, and Stillwater; opens the palette on other stages |
| `Cmd/Ctrl+K` | Open or close the command palette | Works even when a field is focused |
| `Cmd/Ctrl+J` | Open or close the Smart Engine studio | Inspect local signals, chains, and autopilot log |
| `Cmd/Ctrl+,` | Open or close Settings Studio | Toggles the full-viewport settings surface |
| `Cmd/Ctrl+Shift+S` | Save the current window as a session | Non-destructive; tabs stay open |
| `Cmd/Ctrl+Shift+L` | Save the active tab to Read Later | Opens the palette prefilled with `read later:` in the new tab |
| `Esc` | Close the topmost surface | Onboarding first, then Sidekick, Focus Review, Library, Cove Mind, Quick Capture, reader, story, smart engine, settings, sound mixer, weather, edit mode, Studio Gallery, Tab Sessions. In Tab Sessions, `Esc` first cancels an inline rename or delete confirmation without closing the dialog |
| `C` | Open Quick Capture inbox | Only outside editable fields; `Enter` captures and `Shift+Enter` adds a line inside the sheet |
| `S` | Open Sidekick | Only outside editable fields; a read-only local briefing of Room, stage, focus, captures, reading, notes, and workspace |
| `,` | Open Settings Studio | Only outside editable fields |
| `M` | Toggle the Sound Sanctuary | Only outside editable fields |
| `D` | Toggle Discover and the previous stage | Only outside editable fields |
| `R` | Cycle to the next Room | Only outside editable fields, and when more than one Room exists |
| `1` | Bento Dashboard | |
| `2` | Ambient Home | |
| `3` | Focus Sanctuary | |
| `4` | Pure 4K Stillness | |
| `5` | Stillwater | Reduced-chrome calm home with Room switcher rail |

On macOS, use `Command` wherever `Ctrl` is listed. Browser-level shortcuts can be reassigned at `chrome://extensions/shortcuts` (or the Firefox equivalent).

## Search syntax

| Input | Result |
| :--- | :--- |
| `quiet productivity` | Web search with the active engine |
| `!g quiet productivity` | Google |
| `!ddg quiet productivity` | DuckDuckGo |
| `!gh svelte` | GitHub search |
| `!yt ambient mix` | YouTube search |
| `!w kyoto` | Wikipedia |
| `!mdn fetch` | MDN search |
| `!sp svelte` | Startpage, when enabled |
| `12 * (8 + 4)` | Instant arithmetic |
| `18% of 240` | Instant percentage |
| `100 usd to eur` | Instant conversion where supported |
| `72 f to c` | Temperature conversion |
| `5 km to mi` | Distance conversion |
| `2 gb to mb` | Data conversion |
| `3 pm tokyo` | World clock answer |
| `#2563eb` | Hex colour preview |
| `focus 45` | Start a 45-minute focus session |

Bangs are configurable in **Settings > Search & !Bangs**. Custom engines can define their own bang token.

## Command palette

`Cmd/Ctrl+K` opens a fuzzy index of:

- Smart Engine actions,
- tab operations (sweep, dedupe, suspend, mute, per-window group by domain),
- sessions (save current window, save all windows when more than one is open, restore saved sessions with group counts/names, recapture the latest session from this window, browse and restore),
- Quick Capture (open the inbox, plus inline `todo:`, `task:`, `capture:`, and `link:` capture),
- Sidekick (**Open Sidekick**),
- Library (**Open Library** — search, tags, cached articles, export, print),
- Focus Review (**Open Focus Review** — rolling seven-day summary),
- optional Cove Mind (**Open Cove Mind (optional AI)**),
- quick links,
- notes,
- read-later items,
- focus and Focus Sound modes (including **Deep Brown Noise** in the soundscape mixer),
- Rooms (switch),
- Worlds (apply) and the Studio Gallery (open),
- stage and theme changes,
- settings sections, data tools, and **Replay welcome tour & network defaults**.

Type a few characters; matching is case-insensitive and word-boundary aware. `Enter` runs the selected item. `Esc` closes the palette.

### Inline commands

| Prefix | Example | Result |
| :--- | :--- | :--- |
| `note:` | `note: call the dentist` | Append to the pinned Notes scratchpad |
| `todo:` / `task:` / `capture:` | `todo: Water the plants` | Capture a task in the local Quick Capture inbox |
| `link:` | `link: Quiet article https://example.com/quiet` | Capture a labelled http(s) link in the inbox |
| `weather:` | `weather: Kyoto` | Set the weather location by name |
| `new session:` | `new session: research` | Save current-window tabs as a named session |
| `read later:` | `read later: https://example.com` | Extract and save an article |
| `open` or `go to` | `open example.com` | Navigate directly |

## Mouse and touch

- Click a Discover card for the story brief; use the reader action for the full article.
- Hover a story to prefetch its article where caching is available.
- The side dock keeps stage navigation on one rail. **Tools** opens the **Cove tools** panel: focus moves to the first tool on open, `ArrowDown`/`ArrowUp`/`Home`/`End` move between tools, and `Esc` closes the panel and returns focus to the Tools button. Clicking outside, tabbing away, or switching stages also closes the panel.
- Side-dock tool surfaces (Quick Capture, Sidekick, Library, Sound Sanctuary, Tab Sessions, Studio Gallery, and the Smart Engine Inspector) return focus to the Tools button when they close.
- Drag cards in edit mode to reorder; the edit dock and Layout controls change column/row spans and density.
- Tab Sessions traps Tab focus, focuses the dialog on open, and returns focus to the opener on close; its two-step delete button moves focus to the confirmation.
- Quick Capture traps Tab focus inside its dialog, focuses the composer on open, closes with `Esc`, and returns focus to the opener.
- Sidekick, Focus Review, Library, Cove Mind, and the Welcome tour all trap Tab/Shift+Tab, focus their heading or primary control on open, close with `Esc`, and restore focus to the opener. Cove Mind writes to Notes only after you press **Confirm write**.
- In the Sound Sanctuary, a suggested Focus Sound mode shows its reason and includes a dismiss control; dismissing it hides that suggestion until the basis changes.
- Long-press is not required for any action.

## Shortcut design rules

1. Single-letter shortcuts never fire inside an editable field.
2. Destructive actions require confirmation or provide an undo path.
3. A shortcut is an accelerator, not the only way to reach a feature.
4. Browser-reserved combinations are avoided in page code; the two extension commands are registered in the manifest so users can rebind them.
5. New shortcuts must be documented here and added to the command palette.

## Related reading

- [Features](features.md)
- [Accessibility](accessibility.md)
- [Design system](design-system.md)
