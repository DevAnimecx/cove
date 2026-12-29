<script lang="ts">
  import { tick, type Component } from 'svelte';
  import { cove } from '../../lib/state.svelte';
  import type { LayoutMode } from '../../lib/types';
  import Icon from './Icon.svelte';

  let toolsOpen = $state(false);
  let navEl = $state<HTMLElement | null>(null);
  let toolsBtnEl = $state<HTMLButtonElement | null>(null);
  let ToolsPanel = $state<Component<{ onrun: (action: () => void) => void }> | null>(null);

  const tabAttentionCount = $derived(
    cove.triage.duplicateExtraCount +
      cove.triage.audioTabs.length +
      cove.triage.staleTabs.length +
      cove.triage.updateTabs.length
  );
  const openCaptureCount = $derived(cove.captures.filter((c) => !c.done).length);
  const unreadLibraryCount = $derived(cove.readLater.filter((item) => !item.read).length);
  const toolsAttention = $derived(
    openCaptureCount > 0 || unreadLibraryCount > 0 || tabAttentionCount > 0
  );

  function goToStage(mode: LayoutMode) {
    closeTools();
    cove.setLayoutMode(mode);
  }

  async function toggleTools() {
    if (toolsOpen) {
      closeTools();
      return;
    }
    toolsOpen = true;
    if (!ToolsPanel) {
      // The panel is a lazy surface so the rail stays inside the initial budget.
      const { default: Panel } = await import('./DockToolsPanel.svelte');
      if (!toolsOpen) return;
      ToolsPanel = Panel;
    }
    await tick();
    if (!toolsOpen) return;
    navEl?.querySelector<HTMLButtonElement>('.dock-tool')?.focus();
  }

  function closeTools(returnFocus = false) {
    if (!toolsOpen) return;
    toolsOpen = false;
    if (returnFocus) toolsBtnEl?.focus();
  }

  async function runTool(action: () => void) {
    closeTools();
    await tick();
    // Focus the trigger before a dialog opens so closing that dialog returns
    // focus to the dock instead of to a removed menu item.
    toolsBtnEl?.focus();
    action();
  }

  function openSettingsFromDock() {
    closeTools();
    cove.openSettings('general');
  }

  function handleWindowPointerDown(event: PointerEvent) {
    if (!toolsOpen) return;
    const target = event.target;
    if (target instanceof Node && navEl?.contains(target)) return;
    closeTools();
  }

  function handleWindowFocusIn(event: FocusEvent) {
    if (!toolsOpen) return;
    const target = event.target;
    if (target instanceof Node && navEl?.contains(target)) return;
    closeTools();
  }

  function handleToolsKeydown(event: KeyboardEvent) {
    if (!toolsOpen) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      closeTools(true);
      return;
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp' && event.key !== 'Home' && event.key !== 'End') {
      return;
    }
    const items = Array.from(navEl?.querySelectorAll<HTMLButtonElement>('.dock-tool') ?? []);
    if (items.length === 0) return;
    const current = items.indexOf(document.activeElement as HTMLButtonElement);
    if (current === -1) return;
    event.preventDefault();
    let next = current;
    if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = items.length - 1;
    else if (event.key === 'ArrowDown') next = (current + 1) % items.length;
    else next = (current - 1 + items.length) % items.length;
    items[next].focus();
  }
</script>

<svelte:window
  onkeydowncapture={handleToolsKeydown}
  onpointerdown={handleWindowPointerDown}
  onfocusin={handleWindowFocusIn}
/>

<nav
  class="side-dock"
  class:whisper={cove.settings.layoutMode === 'blank'}
  bind:this={navEl}
  aria-label="Cove workspaces and stages"
>
  <!-- Stages -->
  <button
    type="button"
    class="dock-btn"
    class:active={cove.settings.layoutMode === 'dashboard'}
    data-tip="Dashboard · 1"
    aria-label="Bento Dashboard"
    aria-current={cove.settings.layoutMode === 'dashboard' ? 'page' : undefined}
    onclick={() => goToStage('dashboard')}
  >
    <Icon name="grid" size={17} />
  </button>

  <button
    type="button"
    class="dock-btn"
    class:active={cove.settings.layoutMode === 'stillwater'}
    data-tip="Stillwater · 5"
    aria-label="Stillwater Home"
    aria-current={cove.settings.layoutMode === 'stillwater' ? 'page' : undefined}
    onclick={() => goToStage('stillwater')}
  >
    <Icon name="droplet" size={17} />
  </button>

  <button
    type="button"
    class="dock-btn"
    class:active={cove.settings.layoutMode === 'discover'}
    data-tip={cove.discoverStories.length > 0
      ? `Discover · ${cove.discoverStories.length} Stories (D)`
      : 'Cove Discover · D'}
    aria-label="Cove Discover"
    aria-current={cove.settings.layoutMode === 'discover' ? 'page' : undefined}
    onclick={() => goToStage('discover')}
  >
    <Icon name="compass" size={17} />
    {#if cove.discoverStories.length > 0 && cove.settings.layoutMode !== 'discover'}
      <span class="live-dot accent"></span>
    {/if}
  </button>

  <button
    type="button"
    class="dock-btn"
    class:active={cove.settings.layoutMode === 'ambient'}
    data-tip="Ambient Clock · 2"
    aria-label="Ambient Home Stage"
    aria-current={cove.settings.layoutMode === 'ambient' ? 'page' : undefined}
    onclick={() => goToStage('ambient')}
  >
    <Icon name="home" size={17} />
  </button>

  <button
    type="button"
    class="dock-btn"
    class:active={cove.settings.layoutMode === 'focus'}
    data-tip="Focus Sanctuary · 3"
    aria-label="Focus Sanctuary"
    aria-current={cove.settings.layoutMode === 'focus' ? 'page' : undefined}
    onclick={() => goToStage('focus')}
  >
    <Icon name="target" size={17} />
    {#if cove.focusRunning}
      <span class="live-dot accent"></span>
    {/if}
  </button>

  <div class="dock-sep" aria-hidden="true"></div>

  <!-- Tools disclosure -->
  <button
    bind:this={toolsBtnEl}
    type="button"
    class="dock-btn"
    class:active={toolsOpen}
    data-tip="Tools"
    aria-label="Tools"
    aria-expanded={toolsOpen}
    aria-controls={toolsOpen ? 'cove-tools-panel' : undefined}
    onclick={toggleTools}
  >
    <Icon name="dots" size={18} />
    {#if toolsAttention}
      <span class="live-dot accent"></span>
    {/if}
  </button>

  <button
    type="button"
    class="dock-btn"
    class:active={cove.settingsOpen}
    data-tip="Settings · ,"
    aria-label="Settings Studio"
    onclick={openSettingsFromDock}
  >
    <Icon name="sliders" size={17} />
  </button>

  {#if toolsOpen && ToolsPanel}
    <ToolsPanel onrun={runTool} />
  {/if}
</nav>

<style>
  .side-dock {
    position: fixed;
    left: 10px;
    top: 50%;
    transform: translateY(-50%);
    z-index: 45;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 3px;
    padding: 6px;
    border-radius: 19px;
    background: var(--surface-dock);
    backdrop-filter: var(--glass-blur);
    border: 1px solid var(--border-subtle);
    box-shadow: var(--shadow-card);
    transition: opacity var(--dur-calm) var(--ease-calm), border-color var(--dur-fast) var(--ease-calm);
  }

  .side-dock:hover {
    border-color: var(--border-strong);
  }

  .side-dock.whisper {
    opacity: 0.22;
  }
  .side-dock.whisper:hover,
  .side-dock.whisper:focus-within {
    opacity: 1;
  }

  .dock-btn {
    position: relative;
    width: 36px;
    height: 36px;
    border-radius: 11px;
    display: grid;
    place-items: center;
    color: var(--text-secondary);
    transition: background var(--dur-fast) ease, color var(--dur-fast) ease, box-shadow var(--dur-fast) ease;
  }

  .dock-btn:hover {
    background: var(--surface-hover);
    color: var(--text-primary);
  }

  .dock-btn.active {
    background: color-mix(in srgb, var(--accent) 18%, transparent);
    color: var(--accent-text);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--accent) 26%, transparent);
  }

  .dock-btn.active::before {
    content: '';
    position: absolute;
    left: 2px;
    top: 50%;
    width: 2px;
    height: 12px;
    transform: translateY(-50%);
    border-radius: 99px;
    background: var(--accent);
  }

  /* Quiet glass tooltip */
  .dock-btn[data-tip]::after {
    content: attr(data-tip);
    position: absolute;
    left: calc(100% + 12px);
    top: 50%;
    transform: translateY(-50%) translateX(-4px);
    padding: 4px 9px;
    border-radius: 8px;
    background: var(--surface-overlay);
    backdrop-filter: var(--glass-blur-heavy);
    border: 1px solid var(--border-strong);
    box-shadow: var(--shadow-card);
    color: var(--text-primary);
    font-family: var(--font-sans);
    font-size: 11px;
    font-weight: 560;
    white-space: nowrap;
    pointer-events: none;
    opacity: 0;
    transition: opacity 140ms ease, transform 140ms ease;
    z-index: 70;
  }

  .dock-btn[data-tip]:hover::after,
  .dock-btn[data-tip]:focus-visible::after {
    opacity: 1;
    transform: translateY(-50%) translateX(0);
  }

  .dock-btn[aria-expanded='true'][data-tip]::after {
    display: none;
  }

  .dock-sep {
    width: 22px;
    height: 1px;
    margin: 3px 0;
    background: var(--border-subtle);
    flex-shrink: 0;
  }

  .live-dot {
    position: absolute;
    top: 7px;
    right: 7px;
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: var(--status-warn);
    pointer-events: none;
  }
  .live-dot.accent {
    background: var(--accent);
    box-shadow: 0 0 5px var(--accent);
  }

  @media (max-width: 900px) {
    .side-dock {
      left: 50%;
      top: auto;
      bottom: 10px;
      transform: translateX(-50%);
      flex-direction: row;
      gap: 3px;
      padding: 5px 6px;
      border-radius: 20px;
      max-width: calc(100vw - 16px);
    }
    .dock-sep {
      width: 1px;
      height: 18px;
      margin: 0 3px;
    }
    .dock-btn {
      flex-shrink: 0;
    }
    .dock-btn.active::before {
      left: 50%;
      top: auto;
      bottom: 2px;
      width: 12px;
      height: 2px;
      transform: translateX(-50%);
    }
    .dock-btn[data-tip]::after {
      display: none;
    }
  }
</style>
