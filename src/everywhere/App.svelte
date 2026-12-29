<script lang="ts">
  import CapturePane from './components/CapturePane.svelte';
  import ContinuityPane from './components/ContinuityPane.svelte';
  import NotesPane from './components/NotesPane.svelte';
  import ReadLaterPane from './components/ReadLaterPane.svelte';
  import { everywhere } from './store.svelte';

  type Tab = 'read' | 'notes' | 'capture' | 'continuity';

  let tab = $state<Tab>('read');

  const tabs = $derived([
    { id: 'read' as const, label: 'Read Later', count: everywhere.readLater.length },
    { id: 'notes' as const, label: 'Notes', count: everywhere.notes.length },
    { id: 'capture' as const, label: 'Quick Capture', count: everywhere.captures.length },
    { id: 'continuity' as const, label: 'Continuity', count: 0 }
  ]);

  const version = __COVE_VERSION__;

  function select(next: Tab): void {
    tab = next;
    if (typeof window !== 'undefined') window.scrollTo(0, 0);
  }
</script>

<div class="ev-app">
  <div class="ev-shell">
    <header class="ev-header">
      <div class="ev-brand">
        <img class="ev-brand-mark" src="/icons/icon192.png" alt="" width="48" height="48" />
        <div>
          <h1 class="ev-brand-title">Cove <em>Everywhere</em></h1>
          <p class="ev-brand-sub">A local-first companion for reading, notes, and capture</p>
        </div>
      </div>
      <span class="ev-ondevice">
        <span class="ev-dot" aria-hidden="true"></span>
        On this device · no account
      </span>
    </header>

    <nav class="ev-nav" aria-label="Everywhere sections">
      {#each tabs as item (item.id)}
        <button
          type="button"
          class="ev-nav-btn"
          class:active={tab === item.id}
          aria-current={tab === item.id ? 'page' : undefined}
          onclick={() => select(item.id)}
        >
          <span>{item.label}</span>
          {#if item.count > 0}
            <span class="ev-nav-count">{item.count}</span>
          {/if}
        </button>
      {/each}
    </nav>

    <main class="ev-main">
      {#if !everywhere.loaded}
        <p class="ev-loading">Loading your local library…</p>
      {:else if tab === 'read'}
        <ReadLaterPane
          onOpenCapture={() => select('capture')}
          onOpenContinuity={() => select('continuity')}
        />
      {:else if tab === 'notes'}
        <NotesPane />
      {:else if tab === 'capture'}
        <CapturePane />
      {:else}
        <ContinuityPane />
      {/if}
    </main>

    <footer class="ev-footer">
      <span>Cove Everywhere · v{version} · Works offline, keeps data in this browser.</span>
      <span>No sync server, no analytics, no trackers.</span>
    </footer>
  </div>

  <div class="ev-toast" role="status" aria-live="polite">{everywhere.toast}</div>
</div>
