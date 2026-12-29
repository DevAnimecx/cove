<script lang="ts">
  import { cove } from '../../lib/state.svelte';
  import type { GridDensity, WidgetType } from '../../lib/types';
  import Icon from './Icon.svelte';

  const WIDGET_META: { type: WidgetType; label: string; icon: string }[] = [
    { type: 'quicklinks', label: 'Quick Access', icon: 'external' },
    { type: 'triage', label: 'Open Tabs', icon: 'layers' },
    { type: 'focus', label: 'Focus', icon: 'target' },
    { type: 'notes', label: 'Notes', icon: 'note' },
    { type: 'readlater', label: 'Reader', icon: 'bookmark' },
    { type: 'rss', label: 'Calm Feed', icon: 'rss' },
    { type: 'weather', label: 'Weather', icon: 'sun' },
    { type: 'clock', label: 'Clocks', icon: 'clock' },
    { type: 'countdown', label: 'Countdowns', icon: 'calendar' },
    { type: 'iframe', label: 'Embed', icon: 'globe' }
  ];

  const DENSITIES: { id: GridDensity; label: string; title: string }[] = [
    { id: 'airy', label: 'Airy', title: 'Airy density: more breathing room between cards' },
    { id: 'balanced', label: 'Balanced', title: 'Balanced density: comfortable default spacing' },
    { id: 'compact', label: 'Compact', title: 'Compact density: fit more cards on screen' }
  ];
</script>

{#if cove.editGridMode && cove.settings.layoutMode === 'dashboard'}
  <section class="edit-dock-landmark" aria-label="Customize Bento Grid">
    <div class="edit-dock" role="toolbar" aria-label="Grid customization controls">
      <div class="dock-section">
        <span class="dock-label">Cards</span>
        <div class="widget-pills">
          {#each WIDGET_META as wm (wm.type)}
            {@const w = cove.settings.widgets.find((item) => item.type === wm.type)}
            <button
              type="button"
              class="dock-chip"
              class:active={w?.visible}
              aria-pressed={Boolean(w?.visible)}
              onclick={() => cove.toggleWidgetVisibility(wm.type)}
              title={`${w?.visible ? 'Hide' : 'Show'} ${wm.label} card`}
            >
              <Icon name={wm.icon} size={12} />
              <span>{wm.label}</span>
            </button>
          {/each}
        </div>
      </div>

      <div class="dock-divider"></div>

      <div class="dock-section">
        <span class="dock-label">Cols</span>
        <div class="cols-seg" role="group" aria-label="Grid columns">
          {#each [2, 3, 4] as cols}
            <button
              type="button"
              class:active={cove.settings.gridCols === cols}
              aria-pressed={cove.settings.gridCols === cols}
              onclick={() => {
                cove.settings.gridCols = cols;
                cove.saveSettings();
              }}
              title={`Use ${cols} Bento columns`}
            >
              {cols}
            </button>
          {/each}
        </div>

        <span class="dock-label">Density</span>
        <div class="cols-seg" role="group" aria-label="Grid density">
          {#each DENSITIES as density (density.id)}
            <button
              type="button"
              class:active={cove.settings.layoutDensity === density.id}
              aria-pressed={cove.settings.layoutDensity === density.id}
              onclick={() => cove.setGridDensity(density.id)}
              title={density.title}
            >
              {density.label}
            </button>
          {/each}
        </div>

        <button
          type="button"
          class="btn-primary"
          onclick={() => (cove.editGridMode = false)}
        >
          <Icon name="check" size={12} />
          <span>Done</span>
        </button>
      </div>
    </div>
  </section>
{/if}

<style>
  .edit-dock-landmark {
    position: fixed;
    bottom: 64px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 95;
    width: max-content;
    max-width: calc(100vw - 32px);
  }

  .edit-dock {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 10px 14px;
    border-radius: 22px;
    background: var(--surface-overlay);
    backdrop-filter: var(--glass-blur-heavy);
    border: 1px solid var(--border-strong);
    box-shadow: var(--shadow-elevated);
    flex-wrap: wrap;
    justify-content: center;
    max-height: calc(100vh - 96px);
    overflow-y: auto;
  }

  .dock-section {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    justify-content: center;
  }

  .dock-label {
    font-size: 10.5px;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--text-secondary);
    font-weight: 650;
  }

  .widget-pills {
    display: flex;
    align-items: center;
    gap: 5px;
    flex-wrap: wrap;
    justify-content: center;
  }

  .dock-chip {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 5px 10px;
    border-radius: var(--r-pill);
    font-size: 11.5px;
    font-weight: 550;
    color: var(--text-secondary);
    background: var(--surface-row);
    border: 1px solid var(--border-subtle);
    transition: all 130ms ease;
  }

  .dock-chip:hover {
    color: var(--text-primary);
    border-color: var(--border-strong);
  }

  .dock-chip.active {
    background: var(--accent-soft);
    color: var(--accent-text);
    border-color: var(--accent);
  }

  .dock-divider {
    width: 1px;
    height: 22px;
    background: var(--border-subtle);
  }

  .cols-seg {
    display: inline-flex;
    padding: 2px;
    border-radius: var(--r-pill);
    background: var(--surface-row);
    border: 1px solid var(--border-subtle);
  }

  .cols-seg button {
    padding: 3px 9px;
    border-radius: var(--r-pill);
    font-size: 11.5px;
    font-weight: 600;
    color: var(--text-secondary);
  }

  .cols-seg button:hover {
    color: var(--text-primary);
  }

  .cols-seg button.active {
    background: var(--surface-card-solid);
    color: var(--text-primary);
  }
</style>
