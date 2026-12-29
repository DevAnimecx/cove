<script lang="ts">
  import { t } from '../../lib/i18n';
  import { cove } from '../../lib/state.svelte';
  import type { GridDensity, WidgetConfig, WidgetType } from '../../lib/types';
  import Clock from './Clock.svelte';
  import Countdown from './Countdown.svelte';
  import CustomIframe from './CustomIframe.svelte';
  import FocusTimer from './FocusTimer.svelte';
  import Icon from './Icon.svelte';
  import Notes from './Notes.svelte';
  import QuickLinks from './QuickLinks.svelte';
  import ReadLater from './ReadLater.svelte';
  import RSS from './RSS.svelte';
  import TabTriage from './TabTriage.svelte';
  import Weather from './Weather.svelte';

  let draggedWidgetId = $state<string | null>(null);
  let dragOverWidgetId = $state<string | null>(null);

  const visibleWidgets = $derived(
    [...cove.settings.widgets].filter((w) => w.visible).sort((a, b) => a.order - b.order)
  );

  const DENSITY_VARS: Record<GridDensity, string> = {
    airy: '--card-pad: 24px 26px; --card-gap: 16px; --card-title: 1.08rem;',
    balanced: '--card-pad: 18px 20px; --card-gap: 12px; --card-title: 1.02rem;',
    compact: '--card-pad: 13px 15px; --card-gap: 8px; --card-title: 0.95rem;'
  };

  /** Layout 2.0: explicit colSpan wins; legacy `size` remains the fallback. */
  function colSpanFor(w: WidgetConfig): number {
    const raw = w.colSpan ?? (w.size === 'L' ? 3 : w.size === 'M' ? 2 : 1);
    return Math.max(1, Math.min(raw, cove.settings.gridCols));
  }

  function rowSpanFor(w: WidgetConfig): number {
    return Math.max(1, Math.min(3, w.rowSpan ?? 1));
  }

  function cardStyle(w: WidgetConfig): string {
    const density = w.density ?? cove.settings.layoutDensity;
    return `--span: ${colSpanFor(w)}; --row-span: ${rowSpanFor(w)}; ${DENSITY_VARS[density]}`;
  }

  function widgetTitle(w: WidgetConfig): string {
    const lang = cove.settings.language;
    const map: Record<WidgetType, string> = {
      quicklinks: 'Quick Access',
      triage: 'Open Tabs',
      focus: 'Focus & Sound',
      weather: t(lang, 'weather'),
      notes: 'Tasks & Notes',
      readlater: t(lang, 'readLater'),
      rss: 'Calm Feed',
      clock: t(lang, 'clock'),
      countdown: t(lang, 'countdown'),
      iframe: w.iframeTitle || t(lang, 'customFrame')
    };
    return w.title || map[w.type];
  }
</script>

<section
  class="bento-grid"
  class:density-airy={cove.settings.layoutDensity === 'airy'}
  class:density-balanced={cove.settings.layoutDensity === 'balanced'}
  class:density-compact={cove.settings.layoutDensity === 'compact'}
  class:editing={cove.editGridMode}
  style="--cols: {cove.settings.gridCols};"
  aria-label="Bento dashboard"
>
  {#each visibleWidgets as w (w.id)}
    {@const cols = colSpanFor(w)}
    {@const rows = rowSpanFor(w)}
    {@const title = widgetTitle(w)}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <article
      class="bento-card"
      class:scenic-flush={w.type === 'focus' && !cove.editGridMode}
      class:drag-over={dragOverWidgetId === w.id && draggedWidgetId !== w.id}
      style={cardStyle(w)}
      draggable={cove.editGridMode}
      ondragstart={(e) => {
        if (!cove.editGridMode) {
          e.preventDefault();
          return;
        }
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'BUTTON' || tag === 'SELECT') {
          e.preventDefault();
          return;
        }
        draggedWidgetId = w.id;
      }}
      ondragover={(e) => {
        if (!cove.editGridMode) return;
        e.preventDefault();
        dragOverWidgetId = w.id;
      }}
      ondragleave={() => {
        if (dragOverWidgetId === w.id) dragOverWidgetId = null;
      }}
      ondrop={(e) => {
        e.preventDefault();
        if (cove.editGridMode && draggedWidgetId) cove.reorderWidgets(draggedWidgetId, w.id);
        draggedWidgetId = null;
        dragOverWidgetId = null;
      }}
      ondragend={() => {
        draggedWidgetId = null;
        dragOverWidgetId = null;
      }}
    >
      {#if w.type !== 'focus' || cove.editGridMode}
        <header class="bento-head">
          <h2 class="bento-title">{title}</h2>

          <div class="bento-tools" class:visible={cove.editGridMode}>
            {#if cove.editGridMode}
              <div class="edit-tools" role="group" aria-label={`${title} layout controls`}>
                <button
                  type="button"
                  class="tool-pill"
                  class:pinned={w.pinned}
                  aria-pressed={Boolean(w.pinned)}
                  onclick={() => cove.toggleWidgetPin(w.id)}
                  title={w.pinned ? 'Pinned position (click to unpin)' : 'Pin card position against autonomous reorder'}
                >
                  {w.pinned ? 'Pinned' : 'Pin'}
                </button>
                <button
                  type="button"
                  class="tool-icon"
                  aria-label={`Move ${title} earlier`}
                  title="Move earlier"
                  onclick={() => cove.moveWidgetOrder(w.id, -1)}
                >
                  ←
                </button>
                <button
                  type="button"
                  class="tool-icon"
                  aria-label={`Move ${title} later`}
                  title="Move later"
                  onclick={() => cove.moveWidgetOrder(w.id, 1)}
                >
                  →
                </button>
                <div
                  class="span-stepper"
                  role="group"
                  aria-label={`${title} size: ${cols} column${cols === 1 ? '' : 's'} wide, ${rows} row${rows === 1 ? '' : 's'} tall`}
                >
                  <button
                    type="button"
                    class="tool-icon"
                    aria-label={`Narrow ${title}`}
                    title="Narrow"
                    disabled={cols <= 1}
                    onclick={() => cove.setWidgetColSpan(w.id, cols - 1)}
                  >
                    −
                  </button>
                  <span class="span-readout" aria-hidden="true">{cols}×{rows}</span>
                  <button
                    type="button"
                    class="tool-icon"
                    aria-label={`Widen ${title}`}
                    title="Widen"
                    disabled={cols >= cove.settings.gridCols}
                    onclick={() => cove.setWidgetColSpan(w.id, cols + 1)}
                  >
                    +
                  </button>
                  <button
                    type="button"
                    class="tool-icon"
                    aria-label={`${title} height: ${rows} row${rows === 1 ? '' : 's'}`}
                    title="Cycle height"
                    onclick={() => cove.setWidgetRowSpan(w.id, rows >= 3 ? 1 : rows + 1)}
                  >
                    ↕
                  </button>
                </div>
                <button
                  type="button"
                  class="tool-close"
                  onclick={() => cove.toggleWidgetVisibility(w.type)}
                  title={`Hide ${title}`}
                  aria-label={`Hide ${title}`}
                >
                  <Icon name="x" size={12} />
                </button>
              </div>
            {:else}
              <button
                type="button"
                class="tool-pill"
                class:pinned={w.pinned}
                aria-pressed={Boolean(w.pinned)}
                onclick={() => cove.toggleWidgetPin(w.id)}
                title={w.pinned ? 'Pinned position (click to unpin)' : 'Pin card position against autonomous reorder'}
              >
                {w.pinned ? 'Pinned' : 'Pin'}
              </button>
              <button
                type="button"
                class="tool-pill"
                onclick={() => cove.cycleWidgetSize(w.id)}
                title={`Quick size: ${w.size} (click to cycle S / M / L)`}
                aria-label={`Change ${title} size`}
              >
                {w.size}
              </button>
              <button
                type="button"
                class="tool-close"
                onclick={() => cove.toggleWidgetVisibility(w.type)}
                title="Hide card"
                aria-label={`Hide ${title}`}
              >
                <Icon name="x" size={12} />
              </button>
            {/if}
          </div>
        </header>
      {/if}

      <div class="bento-body">
        {#if w.type === 'quicklinks'}
          <QuickLinks />
        {:else if w.type === 'triage'}
          <TabTriage />
        {:else if w.type === 'focus'}
          <FocusTimer />
        {:else if w.type === 'weather'}
          <Weather />
        {:else if w.type === 'notes'}
          <Notes />
        {:else if w.type === 'readlater'}
          <ReadLater />
        {:else if w.type === 'rss'}
          <RSS />
        {:else if w.type === 'clock'}
          <Clock />
        {:else if w.type === 'countdown'}
          <Countdown />
        {:else if w.type === 'iframe'}
          <CustomIframe widget={w} />
        {/if}
      </div>
    </article>
  {/each}
</section>

<style>
  .bento-grid {
    display: grid;
    grid-template-columns: repeat(var(--cols, 4), minmax(0, 1fr));
    grid-auto-flow: dense;
    grid-auto-rows: minmax(var(--row-min, 96px), auto);
    gap: var(--grid-gap, 16px);
    width: 100%;
    max-width: 1320px;
    margin: 0 auto;
    padding: 0 var(--stage-pad-right) 20px var(--stage-pad-left);
  }

  /* Layout 2.0 density presets: breathing room scales gaps, padding and row floor. */
  .bento-grid.density-airy {
    --grid-gap: 22px;
    --row-min: 112px;
  }
  .bento-grid.density-balanced {
    --grid-gap: 16px;
    --row-min: 96px;
  }
  .bento-grid.density-compact {
    --grid-gap: 10px;
    --row-min: 76px;
  }

  .bento-card {
    grid-column: span var(--span, 1);
    grid-row: span var(--row-span, 1);
    border-radius: var(--r-card);
    background: var(--surface-card);
    backdrop-filter: var(--glass-blur);
    border: 1px solid var(--border-subtle);
    box-shadow: var(--shadow-card);
    padding: var(--card-pad, 18px 20px);
    display: flex;
    flex-direction: column;
    gap: var(--card-gap, 12px);
    min-width: 0;
    transition:
      transform 220ms cubic-bezier(0.22, 1, 0.36, 1),
      border-color 200ms var(--ease-calm),
      box-shadow 220ms var(--ease-calm);
  }

  .bento-card:hover {
    border-color: var(--border-strong);
    transform: translateY(-2px);
  }

  .bento-card.scenic-flush {
    padding: 6px;
  }

  .bento-grid.editing .bento-card {
    border-style: dashed;
    border-color: var(--accent);
  }

  .bento-grid.editing .bento-card:hover {
    transform: none;
  }

  .bento-card.drag-over {
    border-color: var(--accent);
    box-shadow: 0 0 0 3px var(--accent-soft);
  }

  .bento-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    cursor: grab;
  }
  .bento-grid:not(.editing) .bento-head {
    cursor: default;
  }
  .bento-head:active {
    cursor: grabbing;
  }
  .bento-grid.editing .bento-head {
    flex-wrap: wrap;
    align-items: flex-start;
  }

  .bento-head h2 {
    margin: 0;
    font-family: var(--font-display);
    font-size: var(--card-title, 1.02rem);
    font-weight: 610;
    letter-spacing: var(--tracking-heading, -0.018em);
    color: var(--text-primary);
  }

  .bento-tools {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    opacity: 0;
    transition: opacity var(--dur-fast) var(--ease-calm);
  }
  .bento-card:hover .bento-tools,
  .bento-card:focus-within .bento-tools,
  .bento-tools.visible {
    opacity: 1;
  }

  .edit-tools {
    display: inline-flex;
    align-items: center;
    justify-content: flex-end;
    flex-wrap: wrap;
    gap: 4px;
  }

  .span-stepper {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    padding: 2px;
    border-radius: 10px;
    background: var(--surface-subtle);
    border: 1px solid var(--border-subtle);
  }

  .span-readout {
    min-width: 26px;
    text-align: center;
    font-family: var(--font-mono);
    font-size: 10px;
    font-weight: 650;
    color: var(--text-primary);
  }

  .tool-pill {
    padding: 2px 8px;
    border-radius: var(--r-pill);
    font-family: var(--font-mono);
    font-size: 10.5px;
    background: var(--surface-row);
    color: var(--text-secondary);
  }
  .edit-tools .tool-pill {
    padding: 3px 6px;
    font-size: 10px;
  }
  .tool-pill.pinned {
    background: var(--accent-soft);
    color: var(--accent-text);
  }
  .tool-pill:hover {
    color: var(--text-primary);
  }

  .tool-icon {
    width: 22px;
    height: 22px;
    border-radius: 7px;
    display: grid;
    place-items: center;
    font-family: var(--font-mono);
    font-size: 12px;
    line-height: 1;
    background: var(--surface-row);
    color: var(--text-secondary);
    transition: background var(--dur-fast) var(--ease-calm), color var(--dur-fast) var(--ease-calm);
  }
  .tool-icon:hover:not(:disabled) {
    background: var(--surface-hover);
    color: var(--text-primary);
  }
  .tool-icon:disabled {
    opacity: 0.4;
    cursor: default;
  }

  .tool-close {
    width: 22px;
    height: 22px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    background: var(--surface-row);
    color: var(--text-muted);
  }
  .tool-close:hover {
    color: var(--status-danger);
    background: var(--status-danger-soft);
  }

  .bento-body {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }

  @media (max-width: 1240px) {
    .bento-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .bento-card {
      grid-column: span min(var(--span, 1), 2);
    }
  }

  @media (max-width: 720px) {
    .bento-grid {
      grid-template-columns: 1fr;
    }
    .bento-card {
      grid-column: span 1 !important;
      grid-row: span 1 !important;
      padding: var(--card-pad, 15px 16px);
    }
    .bento-tools {
      opacity: 1;
    }
  }
</style>
