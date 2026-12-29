<script lang="ts">
  import { cove } from '../../lib/state.svelte';
  import Icon from './Icon.svelte';

  let { onrun }: { onrun: (action: () => void) => void } = $props();

  const openCaptureCount = $derived(cove.captures.filter((c) => !c.done).length);
  const unreadLibraryCount = $derived(cove.readLater.filter((item) => !item.read).length);
  const smartEngineVisible = $derived(
    cove.settings.smartEngine.enabled && !cove.settings.smartEngine.whisperMode
  );
  const modKey = $derived(
    typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/.test(navigator.platform)
      ? '⌘'
      : 'Ctrl'
  );

  function keyLabel(key: string): string {
    return modKey === '⌘' ? `⌘${key}` : `Ctrl ${key}`;
  }
</script>

<div class="dock-tools-panel" id="cove-tools-panel" role="region" aria-label="Cove tools">
  <p class="dock-panel-title">Tools</p>

  <button
    type="button"
    class="dock-tool"
    data-tip={openCaptureCount > 0
      ? `Quick Capture · ${openCaptureCount} in inbox (C)`
      : 'Quick Capture · C'}
    aria-label="Quick Capture"
    onclick={() => onrun(() => (cove.captureModalOpen = true))}
  >
    <span class="dock-tool-icon"><Icon name="note" size={16} /></span>
    <span class="dock-tool-label">Quick Capture</span>
    <span class="dock-tool-meta">
      {#if openCaptureCount > 0}
        <span class="dock-tool-chip">{openCaptureCount}</span>
      {/if}
      <kbd class="dock-tool-kbd">C</kbd>
    </span>
  </button>

  <button
    type="button"
    class="dock-tool"
    data-tip="Sidekick · S"
    aria-label="Sidekick"
    onclick={() => onrun(() => (cove.sidekickOpen = true))}
  >
    <span class="dock-tool-icon"><Icon name="sidekick" size={16} /></span>
    <span class="dock-tool-label">Sidekick</span>
    <span class="dock-tool-meta"><kbd class="dock-tool-kbd">S</kbd></span>
  </button>

  <button
    type="button"
    class="dock-tool"
    aria-label="Library"
    onclick={() => onrun(() => (cove.libraryOpen = true))}
  >
    <span class="dock-tool-icon"><Icon name="book" size={16} /></span>
    <span class="dock-tool-label">Library</span>
    <span class="dock-tool-meta">
      {#if unreadLibraryCount > 0}
        <span class="dock-tool-chip">{unreadLibraryCount}</span>
      {/if}
    </span>
  </button>

  <button
    type="button"
    class="dock-tool"
    class:playing={cove.audioPlaying}
    data-tip="Focus Sound · M"
    aria-label="Sound Sanctuary"
    onclick={() => onrun(() => (cove.soundMixerOpen = !cove.soundMixerOpen))}
  >
    <span class="dock-tool-icon"><Icon name="waves" size={16} /></span>
    <span class="dock-tool-label">Sound Sanctuary</span>
    <span class="dock-tool-meta">
      {#if cove.audioPlaying}
        <span class="dock-tool-tag">Playing</span>
      {/if}
      <kbd class="dock-tool-kbd">M</kbd>
    </span>
  </button>

  <div class="dock-panel-sep" aria-hidden="true"></div>

  <button
    type="button"
    class="dock-tool"
    aria-label="Command Palette"
    onclick={() =>
      onrun(() => {
        cove.commandInitialQuery = '';
        cove.commandPaletteOpen = true;
      })}
  >
    <span class="dock-tool-icon"><Icon name="command" size={16} /></span>
    <span class="dock-tool-label">Command Palette</span>
    <span class="dock-tool-meta"><kbd class="dock-tool-kbd">{keyLabel('K')}</kbd></span>
  </button>

  <button
    type="button"
    class="dock-tool"
    data-tip={cove.sessions.length > 0
      ? `Tab Sessions · ${cove.sessions.length} saved`
      : 'Tab Sessions'}
    aria-label="Tab Sessions"
    onclick={() => onrun(() => (cove.sessionsModalOpen = true))}
  >
    <span class="dock-tool-icon"><Icon name="layers" size={16} /></span>
    <span class="dock-tool-label">Tab Sessions</span>
    <span class="dock-tool-meta">
      {#if cove.sessions.length > 0}
        <span class="dock-tool-chip">{cove.sessions.length}</span>
      {/if}
    </span>
  </button>

  <button
    type="button"
    class="dock-tool"
    data-tip="Studio Gallery · Worlds & 4K"
    aria-label="Studio Gallery"
    onclick={() => onrun(() => (cove.wallpaperPickerOpen = true))}
  >
    <span class="dock-tool-icon"><Icon name="image" size={16} /></span>
    <span class="dock-tool-label">Studio Gallery</span>
  </button>

  <button
    type="button"
    class="dock-tool"
    data-tip={`Rooms · ${cove.activeRoom.name} (R cycles)`}
    aria-label="Rooms"
    onclick={() => onrun(() => cove.openSettings('rooms'))}
  >
    <span class="dock-tool-icon"><Icon name="room" size={16} /></span>
    <span class="dock-tool-label">Rooms</span>
    <span class="dock-tool-meta">
      <span class="dock-tool-tag">{cove.activeRoom.name}</span>
    </span>
  </button>

  <button
    type="button"
    class="dock-tool"
    class:playing={cove.editGridMode}
    data-tip="Edit Cards"
    aria-label="Customize Bento Cards"
    onclick={() =>
      onrun(() => {
        cove.setLayoutMode('dashboard');
        cove.editGridMode = !cove.editGridMode;
      })}
  >
    <span class="dock-tool-icon"><Icon name="edit" size={16} /></span>
    <span class="dock-tool-label">Edit Cards</span>
  </button>

  {#if smartEngineVisible}
    <button
      type="button"
      class="dock-tool"
      data-tip={`Smart Engine Inspector · ${keyLabel('J')}`}
      aria-label="Smart Engine Inspector"
      onclick={() => onrun(() => (cove.smartModalOpen = !cove.smartModalOpen))}
    >
      <span class="dock-tool-icon"><Icon name="sparkle" size={16} /></span>
      <span class="dock-tool-label">Smart Engine Inspector</span>
      <span class="dock-tool-meta"><kbd class="dock-tool-kbd">{keyLabel('J')}</kbd></span>
    </button>
  {/if}
</div>

<style>
  .dock-tools-panel {
    position: absolute;
    left: calc(100% + 10px);
    top: 50%;
    transform: translateY(-50%);
    width: 272px;
    max-height: min(560px, calc(100vh - 32px));
    overflow-y: auto;
    scrollbar-width: thin;
    padding: 6px;
    border-radius: 17px;
    background: var(--surface-overlay);
    backdrop-filter: var(--glass-blur-heavy);
    border: 1px solid var(--border-strong);
    box-shadow: var(--shadow-card);
    animation: dockPanelIn 150ms ease;
    z-index: 60;
  }

  @keyframes dockPanelIn {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }

  .dock-panel-title {
    margin: 4px 10px;
    font-family: var(--font-mono);
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.09em;
    text-transform: uppercase;
    color: var(--text-muted);
  }

  .dock-panel-sep {
    height: 1px;
    margin: 5px 8px;
    background: var(--border-subtle);
  }

  .dock-tool {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 10px;
    border-radius: 10px;
    text-align: left;
    color: var(--text-primary);
    transition: background var(--dur-fast) ease;
  }

  .dock-tool:hover,
  .dock-tool:focus-visible {
    background: var(--surface-hover);
  }

  .dock-tool-icon {
    display: grid;
    place-items: center;
    width: 20px;
    height: 20px;
    flex-shrink: 0;
    color: var(--text-secondary);
  }

  .dock-tool:hover .dock-tool-icon,
  .dock-tool.playing .dock-tool-icon {
    color: var(--accent-text);
  }

  .dock-tool-label {
    flex: 1;
    min-width: 0;
    font-size: 12.5px;
    font-weight: 560;
    letter-spacing: -0.005em;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .dock-tool-meta {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
    color: var(--text-muted);
  }

  .dock-tool-chip {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 18px;
    height: 18px;
    padding: 0 6px;
    border-radius: 99px;
    background: color-mix(in srgb, var(--accent) 18%, transparent);
    color: var(--accent-text);
    font-family: var(--font-mono);
    font-size: 10px;
    font-weight: 650;
    line-height: 1;
  }

  .dock-tool-tag {
    max-width: 96px;
    padding: 2px 7px;
    border-radius: 99px;
    background: var(--surface-hover);
    color: var(--text-secondary);
    font-size: 10.5px;
    font-weight: 560;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .dock-tool-kbd {
    font-family: var(--font-mono);
    font-size: 10px;
    color: var(--text-muted);
  }

  @media (max-width: 900px) {
    .dock-tools-panel {
      left: 50%;
      top: auto;
      bottom: calc(100% + 10px);
      transform: translateX(-50%);
      width: min(288px, calc(100vw - 24px));
      max-height: calc(100vh - 96px);
    }
  }
</style>
