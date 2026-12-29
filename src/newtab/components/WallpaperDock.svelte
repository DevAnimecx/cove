<script lang="ts">
  import { CURATED_WALLPAPERS } from '../../lib/defaults';
  import { t } from '../../lib/i18n';
  import { cove } from '../../lib/state.svelte';
  import Icon from './Icon.svelte';

  const activeScene = $derived(
    CURATED_WALLPAPERS[cove.settings.background.curatedIndex % CURATED_WALLPAPERS.length] ||
      CURATED_WALLPAPERS[0]
  );
</script>

<!-- Bottom Micro-Docks -->
<footer class="bottom-micro-bar" class:whisper={cove.settings.layoutMode === 'blank'}>
  <div class="micro-pill">
    <button
      type="button"
      class="mp-btn"
      class:playing={cove.audioPlaying}
      onclick={() => (cove.soundMixerOpen = true)}
      title="Open Sound Sanctuary (M)"
    >
      {#if cove.audioPlaying}
        <span class="eq-bars" aria-hidden="true"><i></i><i></i><i></i></span>
      {:else}
        <Icon name="waves" size={13} />
      {/if}
      <span>{cove.audioPlaying ? cove.activeAudioLabel : 'Sound Sanctuary'}</span>
    </button>
    {#if cove.audioPlaying}
      <button
        type="button"
        class="mp-stop"
        onclick={() => cove.stopAllSounds()}
        title="Silence focus soundscape"
      >
        <Icon name="x" size={12} />
      </button>
    {/if}
  </div>

  <button
    type="button"
    class="whisper-center-pill"
    onclick={() => {
      cove.commandInitialQuery = '';
      cove.commandPaletteOpen = true;
    }}
  >
    <Icon name="sparkle" size={13} />
    <span>{t(cove.settings.language, 'tagline')}</span>
  </button>

  <div class="micro-pill">
    <button
      type="button"
      class="mp-btn"
      onclick={() => (cove.wallpaperPickerOpen = !cove.wallpaperPickerOpen)}
      title="Open Studio Gallery (Worlds & 4K Scenes)"
    >
      <span class="dot-swatch" style="background: {cove.atmosphere.accentHex}"></span>
      <span>{activeScene.label}</span>
    </button>
    <span class="mp-sep"></span>
    <button
      type="button"
      class="mp-icon"
      onclick={() => cove.cycleWallpaper()}
      title="Next 4K wallpaper"
      aria-label="Next wallpaper"
    >
      <Icon name="refresh" size={13} />
    </button>
    <button
      type="button"
      class="mp-icon"
      onclick={() =>
        cove.setLayoutMode(cove.settings.layoutMode === 'blank' ? 'dashboard' : 'blank')}
      title={cove.settings.layoutMode === 'blank' ? 'Show Bento Dashboard' : 'Pure 4K Stillness Mode'}
      aria-label="Toggle stillness mode"
    >
      <Icon name="maximize" size={13} />
    </button>
  </div>
</footer>

<style>
  .bottom-micro-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 8px var(--stage-pad-right) 18px var(--stage-pad-left);
    width: 100%;
    max-width: 1520px;
    margin: auto auto 0;
    position: relative;
    z-index: 25;
    transition: opacity var(--dur-calm) var(--ease-calm);
  }

  .bottom-micro-bar.whisper .micro-pill {
    background: transparent;
    border-color: transparent;
    box-shadow: none;
    backdrop-filter: none;
  }

  .micro-pill {
    display: inline-flex;
    align-items: center;
    height: 34px;
    padding: 0 6px;
    border-radius: var(--r-pill);
    background: var(--surface-card);
    backdrop-filter: var(--glass-blur);
    border: 1px solid var(--border-subtle);
    box-shadow: var(--shadow-card);
  }

  .mp-btn {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 4px 10px;
    border-radius: var(--r-pill);
    font-size: 12px;
    color: var(--text-secondary);
    transition: color var(--dur-fast) var(--ease-calm);
  }
  .mp-btn:hover {
    color: var(--text-primary);
  }
  .mp-btn.playing {
    color: var(--accent-text);
    font-weight: 500;
  }

  .eq-bars {
    display: inline-flex;
    align-items: flex-end;
    gap: 2px;
    height: 11px;
  }
  .eq-bars i {
    width: 2.5px;
    height: 100%;
    border-radius: 2px;
    background: var(--accent);
    transform-origin: bottom;
    animation: coveEqBar 0.9s ease-in-out infinite;
  }
  .eq-bars i:nth-child(2) {
    animation-delay: 0.2s;
  }
  .eq-bars i:nth-child(3) {
    animation-delay: 0.4s;
  }

  .dot-swatch {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    border: 1px solid rgba(255, 255, 255, 0.5);
    display: inline-block;
    flex-shrink: 0;
  }

  .mp-stop,
  .mp-icon {
    width: 26px;
    height: 26px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    color: var(--text-secondary);
  }
  .mp-stop:hover,
  .mp-icon:hover {
    background: var(--surface-hover);
    color: var(--text-primary);
  }

  .mp-sep {
    width: 1px;
    height: 13px;
    background: var(--border-subtle);
    margin: 0 2px;
  }

  .whisper-center-pill {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    height: 34px;
    padding: 0 16px;
    border-radius: var(--r-pill);
    background: var(--surface-card);
    backdrop-filter: var(--glass-blur);
    border: 1px solid var(--border-subtle);
    box-shadow: var(--shadow-card);
    font-size: 12px;
    color: var(--text-secondary);
    transition: all var(--dur-fast) var(--ease-calm);
  }
  .whisper-center-pill:hover {
    color: var(--text-primary);
    background: var(--surface-hover);
  }

  @media (max-width: 900px) {
    .bottom-micro-bar {
      padding: 8px var(--stage-pad-right) 74px var(--stage-pad-left);
      justify-content: center;
      flex-wrap: wrap;
    }
    .whisper-center-pill {
      display: none;
    }
  }
</style>
