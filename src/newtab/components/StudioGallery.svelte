<script lang="ts">
  import { onMount } from 'svelte';
  import { CURATED_WALLPAPERS, MAX_CUSTOM_WORLDS } from '../../lib/defaults';
  import { cove } from '../../lib/state.svelte';
  import {
    countCustomWorlds,
    worldMatchesLive,
    worldSceneLabel,
    worldSwatch
  } from '../../lib/worlds';
  import Icon from './Icon.svelte';

  let newWorldName = $state('');
  let sheetEl = $state<HTMLDivElement | null>(null);

  const activeScene = $derived(
    CURATED_WALLPAPERS[cove.settings.background.curatedIndex % CURATED_WALLPAPERS.length] ||
      CURATED_WALLPAPERS[0]
  );
  const customWorldCount = $derived(countCustomWorlds(cove.settings.worlds));

  onMount(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    sheetEl?.focus();
    return () => previous?.focus?.();
  });

  async function handleSaveWorld(e: SubmitEvent) {
    e.preventDefault();
    if (!newWorldName.trim()) return;
    const id = await cove.saveCurrentAsWorld(newWorldName);
    if (id) newWorldName = '';
  }
</script>

<!-- Studio Gallery: lazy-loaded sheet for Worlds, 4K scenes & optical calibration -->
{#if cove.wallpaperPickerOpen}
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="gallery-scrim" onclick={() => (cove.wallpaperPickerOpen = false)}>
    <div
      class="gallery-sheet"
      role="dialog"
      aria-modal="true"
      aria-label="4K Atmospheric Scenes and Gallery"
      tabindex="-1"
      bind:this={sheetEl}
      onclick={(e) => e.stopPropagation()}
    >
      <div class="gallery-head">
        <div>
          <span class="gallery-eyebrow">Studio Gallery</span>
          <h3>4K Atmospheric Scenes &amp; Luminance Engine</h3>
          <p>
            Bundled locally for offline load. Cove dynamically samples scene brightness &amp; palette
            to calibrate glass contrast.
          </p>
        </div>
        <div class="gallery-head-actions">
          <button
            type="button"
            class="btn-ghost"
            onclick={() => {
              cove.wallpaperPickerOpen = false;
              cove.openSettings('appearance');
            }}
          >
            <Icon name="sliders" size={12} />
            <span>Full Studio</span>
          </button>
          <button
            type="button"
            class="close-mini"
            onclick={() => (cove.wallpaperPickerOpen = false)}
            aria-label="Close wallpaper gallery"
          >
            <Icon name="x" size={15} />
          </button>
        </div>
      </div>

      <section class="gallery-worlds" aria-labelledby="gallery-worlds-title">
        <div class="gallery-block-head">
          <div>
            <h4 id="gallery-worlds-title">Worlds</h4>
            <p>Named local scene + optics presets applied to the active Room.</p>
          </div>
          <span class="gallery-count">{customWorldCount} / {MAX_CUSTOM_WORLDS} custom</span>
        </div>

        <div class="world-chip-row" role="group" aria-label="Apply World">
          {#each cove.settings.worlds as world (world.id)}
            {@const live = worldMatchesLive(world, cove.settings.background, cove.settings.preset)}
            <button
              type="button"
              class="world-chip"
              class:live
              aria-pressed={live}
              onclick={() => cove.applyWorld(world.id)}
            >
              <span class="sr-only">Apply World: </span>
              <span
                class="world-chip-swatch"
                style="background: {worldSwatch(world)}"
                aria-hidden="true"
              ></span>
              <span class="world-chip-copy">
                <strong>{world.name}</strong>
                <span>{worldSceneLabel(world)} · {world.preset}</span>
              </span>
            </button>
          {/each}
        </div>

        <form class="world-save-inline" onsubmit={handleSaveWorld}>
          <label class="sr-only" for="gallery-world-name">
            Name this World from the current look
          </label>
          <input
            id="gallery-world-name"
            class="world-input"
            type="text"
            maxlength="40"
            autocomplete="off"
            placeholder="Save current look as a World…"
            bind:value={newWorldName}
          />
          <button
            type="submit"
            class="btn-ghost"
            disabled={!newWorldName.trim() || customWorldCount >= MAX_CUSTOM_WORLDS}
          >
            <Icon name="plus" size={12} />
            <span>Save World</span>
          </button>
        </form>
      </section>

      <div class="gallery-scene-head">
        <h4>4K Scenes</h4>
        <span>{activeScene.label} · {Math.round(activeScene.luminance * 100)}% luminance</span>
      </div>

      <div class="gallery-grid">
        {#each CURATED_WALLPAPERS as sc, idx (sc.id)}
          {@const selected =
            cove.settings.background.curatedIndex === idx &&
            cove.settings.background.type === 'wallpaper'}
          <button
            type="button"
            class="scene-card"
            class:selected
            aria-pressed={selected}
            onclick={() => cove.selectWallpaper(idx)}
          >
            <img src={sc.localUrl} alt={sc.label} loading="lazy" />
            <span class="scene-lum-badge">
              <i style="background: {sc.accentHex}"></i>
              {Math.round(sc.luminance * 100)}%
            </span>
            <div class="scene-caption">
              <span class="sc-name">{sc.label}</span>
              <span class="sc-sub">{sc.subtitle}</span>
            </div>
          </button>
        {/each}
      </div>

      <div class="atmo-sliders">
        <label class="sl-item">
          <span>
            Brightness <strong>{Math.round(cove.settings.background.brightness * 100)}%</strong>
          </span>
          <input
            type="range"
            min="0.68"
            max="1.32"
            step="0.02"
            bind:value={cove.settings.background.brightness}
            oninput={() => cove.saveSettings()}
          />
        </label>

        <label class="sl-item">
          <span>Scrim Dim <strong>{Math.round(cove.effectiveScrim * 100)}%</strong></span>
          <input
            type="range"
            min="0"
            max="0.65"
            step="0.03"
            bind:value={cove.settings.background.dim}
            oninput={() => cove.saveSettings()}
          />
        </label>

        <label class="sl-item">
          <span>Backdrop Blur <strong>{cove.settings.background.blur}px</strong></span>
          <input
            type="range"
            min="0"
            max="16"
            step="1"
            bind:value={cove.settings.background.blur}
            oninput={() => cove.saveSettings()}
          />
        </label>
      </div>

      <div class="gallery-foot">
        <div class="atmo-pills">
          <button
            type="button"
            class="chip-toggle"
            class:on={cove.settings.background.autoBrightness}
            aria-pressed={cove.settings.background.autoBrightness}
            onclick={() => {
              cove.settings.background.autoBrightness = !cove.settings.background.autoBrightness;
              cove.saveSettings();
            }}
          >
            <Icon name="sparkle" size={12} />
            <span>Auto-Brightness Adapt</span>
          </button>

          <button
            type="button"
            class="chip-toggle"
            class:on={cove.settings.background.chameleonAccent}
            aria-pressed={cove.settings.background.chameleonAccent}
            onclick={() => {
              cove.settings.background.chameleonAccent = !cove.settings.background.chameleonAccent;
              cove.saveSettings();
            }}
          >
            <span class="dot-swatch" style="background: {cove.atmosphere.accentHex}"></span>
            <span>Chameleon Accent</span>
          </button>
        </div>

        <div class="pair-btns">
          <button
            type="button"
            class="btn-ghost"
            onclick={() => {
              cove.settings.theme = 'light';
              cove.saveSettings();
            }}
          >
            Frosted Light
          </button>
          <button
            type="button"
            class="btn-ghost"
            onclick={() => {
              cove.settings.theme = 'dark';
              cove.saveSettings();
            }}
          >
            Smoked Dark
          </button>
        </div>
      </div>
    </div>
  </div>
{/if}

<style>
  .gallery-scrim {
    position: fixed;
    inset: 0;
    z-index: 135;
    background: var(--backdrop-scrim);
    backdrop-filter: blur(8px);
    display: grid;
    place-items: center;
    padding: 20px;
  }

  .gallery-sheet {
    width: 100%;
    max-width: 860px;
    max-height: calc(100vh - 32px);
    overflow-y: auto;
    padding: 22px 24px;
    border-radius: var(--r-xl);
    background: var(--surface-overlay);
    backdrop-filter: var(--glass-blur-heavy);
    border: 1px solid var(--border-strong);
    box-shadow: var(--shadow-elevated);
    display: flex;
    flex-direction: column;
    gap: 14px;
    outline: none;
  }

  .gallery-head {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 12px;
  }
  .gallery-eyebrow {
    display: block;
    margin-bottom: 2px;
    font-family: var(--font-mono);
    font-size: 10px;
    font-weight: 650;
    letter-spacing: var(--tracking-caps, 0.075em);
    text-transform: uppercase;
    color: var(--accent-text);
  }
  .gallery-head h3 {
    margin: 0;
    font-size: 16px;
    font-weight: 600;
  }
  .gallery-head p {
    margin: 3px 0 0;
    font-size: 12px;
    color: var(--text-muted);
  }
  .gallery-head-actions {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
  }
  .gallery-head-actions .btn-ghost {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 6px 10px;
    font-size: 12px;
  }
  .close-mini {
    width: 30px;
    height: 30px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    color: var(--text-muted);
  }
  .close-mini:hover {
    background: var(--surface-hover);
    color: var(--text-primary);
  }

  .gallery-worlds {
    display: flex;
    flex-direction: column;
    gap: 9px;
    padding: 12px 14px;
    border-radius: 16px;
    background: var(--surface-row);
    border: 1px solid var(--border-subtle);
  }
  .gallery-block-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
  }
  .gallery-block-head h4,
  .gallery-scene-head h4 {
    margin: 0;
    font-size: 13px;
    font-weight: 640;
    color: var(--text-primary);
  }
  .gallery-block-head p {
    margin: 2px 0 0;
    font-size: 11.5px;
    color: var(--text-muted);
  }
  .gallery-count {
    padding: 3px 9px;
    border-radius: var(--r-pill);
    background: var(--accent-soft);
    color: var(--accent-text);
    font-family: var(--font-mono);
    font-size: 10px;
    font-weight: 650;
    white-space: nowrap;
  }
  .world-chip-row {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .world-chip {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 5px 10px 5px 6px;
    border-radius: 12px;
    border: 1px solid var(--border-subtle);
    background: var(--surface-subtle);
    text-align: left;
    transition: border-color var(--dur-fast) var(--ease-calm),
      background var(--dur-fast) var(--ease-calm), transform var(--dur-fast) var(--ease-calm);
  }
  .world-chip:hover {
    border-color: var(--border-strong);
    transform: translateY(-1px);
  }
  .world-chip.live {
    border-color: var(--accent);
    background: var(--accent-soft);
    box-shadow: 0 0 0 2px var(--accent-soft);
  }
  .world-chip-swatch {
    width: 28px;
    height: 28px;
    border-radius: 9px;
    flex-shrink: 0;
    background-size: cover;
    background-position: center;
    border: 1px solid rgba(255, 255, 255, 0.2);
  }
  .world-chip-copy {
    display: flex;
    flex-direction: column;
    gap: 1px;
    min-width: 0;
  }
  .world-chip-copy strong {
    font-size: 11.5px;
    font-weight: 620;
    color: var(--text-primary);
  }
  .world-chip-copy span {
    font-size: 10px;
    color: var(--text-muted);
  }
  .world-save-inline {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
  }
  .world-input {
    flex: 1;
    min-width: 190px;
    padding: 7px 10px;
    border-radius: 10px;
    border: 1px solid var(--border-subtle);
    background: var(--surface-input);
    font-size: 12px;
    color: var(--text-primary);
    outline: none;
  }
  .world-input:focus {
    border-color: var(--accent);
  }
  .world-save-inline .btn-ghost {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 6px 10px;
    font-size: 11.5px;
  }
  .world-save-inline .btn-ghost:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .gallery-scene-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 10px;
    flex-wrap: wrap;
  }
  .gallery-scene-head span {
    font-family: var(--font-mono);
    font-size: 10.5px;
    color: var(--text-muted);
  }

  .gallery-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 12px;
  }

  .scene-card {
    position: relative;
    border-radius: 16px;
    overflow: hidden;
    aspect-ratio: 16 / 10;
    border: 2px solid transparent;
    padding: 0;
    text-align: left;
    transition: transform var(--dur-fast) var(--ease-calm),
      border-color var(--dur-fast) var(--ease-calm);
  }
  .scene-card:hover {
    transform: translateY(-2px);
  }
  .scene-card.selected {
    border-color: var(--accent);
    box-shadow: 0 0 0 3px var(--accent-soft);
  }

  .scene-card img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  .scene-lum-badge {
    position: absolute;
    top: 7px;
    right: 7px;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 2px 7px;
    border-radius: var(--r-pill);
    background: rgba(10, 14, 24, 0.65);
    backdrop-filter: blur(8px);
    font-family: var(--font-mono);
    font-size: 10px;
    color: #fff;
  }
  .scene-lum-badge i {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    display: inline-block;
  }

  .scene-caption {
    position: absolute;
    inset: auto 0 0 0;
    padding: 18px 10px 8px;
    background: linear-gradient(transparent, rgba(8, 10, 18, 0.86));
    display: flex;
    flex-direction: column;
  }
  .sc-name {
    font-size: 12px;
    font-weight: 600;
    color: #fff;
  }
  .sc-sub {
    font-size: 10px;
    color: rgba(255, 255, 255, 0.75);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .atmo-sliders {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 12px;
    padding: 11px 14px;
    border-radius: 14px;
    background: var(--surface-row);
    border: 1px solid var(--border-subtle);
  }
  .sl-item {
    display: flex;
    flex-direction: column;
    gap: 5px;
    font-size: 11.5px;
    color: var(--text-secondary);
  }
  .sl-item span {
    display: flex;
    justify-content: space-between;
  }
  .sl-item strong {
    font-family: var(--font-mono);
    color: var(--text-primary);
  }
  .sl-item input {
    accent-color: var(--accent);
  }

  .gallery-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
    padding-top: 4px;
  }
  .atmo-pills,
  .pair-btns {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
  }

  .chip-toggle {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 6px 12px;
    border-radius: var(--r-pill);
    background: var(--surface-row);
    border: 1px solid var(--border-subtle);
    font-size: 12px;
    color: var(--text-secondary);
    transition: all var(--dur-fast) var(--ease-calm);
  }
  .chip-toggle.on {
    background: var(--accent-soft);
    border-color: color-mix(in oklch, var(--accent) 45%, transparent);
    color: var(--accent-text);
    font-weight: 500;
  }

  .dot-swatch {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    border: 1px solid rgba(255, 255, 255, 0.5);
    display: inline-block;
    flex-shrink: 0;
  }

  @media (max-width: 900px) {
    .gallery-sheet {
      padding: 16px;
    }
    .gallery-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .atmo-sliders {
      grid-template-columns: 1fr;
    }
  }

  @media (max-width: 540px) {
    .gallery-grid {
      grid-template-columns: 1fr;
    }
  }
</style>
