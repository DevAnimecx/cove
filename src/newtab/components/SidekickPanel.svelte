<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { buildSidekickBrief } from '../../lib/sidekick';
  import { cove } from '../../lib/state.svelte';
  import Icon from './Icon.svelte';

  let dialogEl = $state<HTMLDivElement | null>(null);
  let previousFocus: HTMLElement | null = null;
  let skipRestore = false;

  const brief = $derived(
    buildSidekickBrief({
      roomName: cove.activeRoom.name,
      layoutMode: cove.settings.layoutMode,
      focusRunning: cove.focusRunning,
      focusPhase: cove.focusPhase,
      focusRemainingSec: cove.focusRemainingSec,
      focusIntention: cove.settings.focus.intention,
      completedSessionsToday: cove.settings.focus.completedSessionsToday,
      streakDays: cove.settings.focus.streakDays,
      captures: cove.captures,
      readLater: cove.readLater,
      notes: cove.notes,
      workspace: {
        totalTabs: cove.workspaceSummary.totalTabs,
        windows: cove.workspaceSummary.windowCount,
        groups: cove.workspaceSummary.groupCount,
        duplicateExtra: cove.triage.duplicateExtraCount,
        stale: cove.triage.staleTabs.length,
        updates: cove.triage.updateTabs.length,
        audio: cove.triage.audioTabs.length
      },
      sessionCount: cove.sessions.length
    })
  );

  onMount(() => {
    previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    void tick().then(() => dialogEl?.focus());
    return () => {
      if (!skipRestore && previousFocus?.isConnected) previousFocus.focus();
      previousFocus = null;
    };
  });

  function close() {
    cove.sidekickOpen = false;
  }

  function runAction(action: () => void) {
    skipRestore = true;
    cove.sidekickOpen = false;
    action();
  }

  function handleDialogKeydown(e: KeyboardEvent) {
    if (e.key !== 'Tab') return;
    const root = dialogEl;
    if (!root) return;
    const focusables = Array.from(
      root.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    ).filter((el) => el.offsetParent !== null);
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement;
    if (e.shiftKey) {
      if (active === first || active === root || !root.contains(active)) {
        e.preventDefault();
        last.focus();
      }
    } else if (active === last || !root.contains(active)) {
      e.preventDefault();
      first.focus();
    }
  }
</script>

{#if cove.sidekickOpen}
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="modal-backdrop" onclick={close}>
    <div
      class="modal-card sk-card"
      bind:this={dialogEl}
      role="dialog"
      aria-modal="true"
      aria-labelledby="sidekick-title"
      tabindex="-1"
      onkeydown={handleDialogKeydown}
      onclick={(e) => e.stopPropagation()}
    >
      <div class="modal-head">
        <div>
          <h2 id="sidekick-title">Sidekick</h2>
          <p>
            A quiet snapshot of what is already open on this device. No account, no model, no
            network.
          </p>
        </div>
        <button type="button" class="close-btn" onclick={close} aria-label="Close Sidekick">
          <Icon name="x" size={16} />
        </button>
      </div>

      <div class="sk-context" role="group" aria-label="Current context">
        <span class="sk-pill">{brief.roomName} · {brief.stageLabel}</span>
        <span class="sk-pill" class:hot={cove.focusRunning}>{brief.focusStatus}</span>
      </div>

      <div class="sk-grid">
        <section class="sk-block" aria-labelledby="sk-inbox-heading">
          <div class="sk-block-head">
            <h3 id="sk-inbox-heading">Quick Capture inbox</h3>
            <span class="sk-count">{brief.inboxOpenCount}</span>
          </div>
          {#if brief.inboxOpenCount === 0}
            <p class="sk-empty">Inbox is clear.</p>
          {:else}
            <p class="sk-lead">{brief.inboxOpenCount} open {brief.inboxOpenCount === 1 ? 'item' : 'items'}</p>
            <ul class="sk-list">
              {#each brief.inboxSamples as sample, index (index)}
                <li>{sample}</li>
              {/each}
            </ul>
          {/if}
          <button
            type="button"
            class="sk-action"
            onclick={() => runAction(() => (cove.captureModalOpen = true))}
          >
            Open Quick Capture
          </button>
        </section>

        <section class="sk-block" aria-labelledby="sk-focus-heading">
          <div class="sk-block-head">
            <h3 id="sk-focus-heading">Focus</h3>
            {#if cove.focusRunning}
              <span class="sk-count hot">{brief.focusStatus}</span>
            {/if}
          </div>
          {#if cove.focusRunning}
            {#if brief.focusIntention}
              <p class="sk-lead">“{brief.focusIntention}”</p>
            {/if}
          {:else}
            <p class="sk-empty">{brief.focusStatus}</p>
          {/if}
          <p class="sk-meta">{brief.focusMeta}</p>
          <button
            type="button"
            class="sk-action"
            onclick={() => runAction(() => cove.setLayoutMode('focus'))}
          >
            Open Focus
          </button>
        </section>

        <section class="sk-block" aria-labelledby="sk-read-heading">
          <div class="sk-block-head">
            <h3 id="sk-read-heading">Read Later</h3>
            <span class="sk-count">{brief.readLaterUnread} unread</span>
          </div>
          {#if brief.readLaterSamples.length === 0}
            <p class="sk-empty">Nothing queued right now.</p>
          {:else}
            <ul class="sk-list">
              {#each brief.readLaterSamples as title, index (index)}
                <li>{title}</li>
              {/each}
            </ul>
          {/if}
          <p class="sk-meta">{brief.readLaterTotal} saved in this browser</p>
        </section>

        <section class="sk-block" aria-labelledby="sk-notes-heading">
          <div class="sk-block-head">
            <h3 id="sk-notes-heading">Notes</h3>
            <span class="sk-count">{brief.notesCount}</span>
          </div>
          {#if brief.notesSamples.length === 0}
            <p class="sk-empty">No notes yet.</p>
          {:else}
            <ul class="sk-list">
              {#each brief.notesSamples as title, index (index)}
                <li>{title}</li>
              {/each}
            </ul>
          {/if}
          <p class="sk-meta">Local scratchpad and converted captures</p>
        </section>

        <section class="sk-block sk-wide" aria-labelledby="sk-workspace-heading">
          <div class="sk-block-head">
            <h3 id="sk-workspace-heading">Workspace</h3>
            <span class="sk-count">{brief.sessionCount} saved {brief.sessionCount === 1 ? 'session' : 'sessions'}</span>
          </div>
          <p class="sk-lead">{brief.workspaceLine}</p>
          {#if brief.workspaceAttention.length > 0}
            <ul class="sk-chips">
              {#each brief.workspaceAttention as item (item)}
                <li>{item}</li>
              {/each}
            </ul>
          {:else}
            <p class="sk-empty">Nothing flagged in the current workspace.</p>
          {/if}
          <button
            type="button"
            class="sk-action"
            onclick={() => runAction(() => (cove.sessionsModalOpen = true))}
          >
            Open Tab Sessions
          </button>
        </section>
      </div>

      <div class="modal-foot">
        <span>Computed from local state only</span>
        <span>Shortcut: S · Esc closes</span>
      </div>
    </div>
  </div>
{/if}

<style>
  .modal-backdrop {
    position: fixed;
    inset: 0;
    z-index: 130;
    background: var(--backdrop-scrim);
    backdrop-filter: blur(8px);
    display: grid;
    place-items: center;
    padding: 20px;
  }

  .modal-card {
    width: 100%;
    max-width: 640px;
    max-height: 84vh;
    overflow-y: auto;
    border-radius: var(--r-xl);
    background: var(--surface-overlay);
    backdrop-filter: var(--glass-blur-heavy);
    border: 1px solid var(--border-strong);
    box-shadow: var(--shadow-elevated);
    padding: 22px 24px;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  .modal-head {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 12px;
  }
  .modal-head h2 {
    margin: 0;
    font-size: 17px;
    font-weight: 600;
  }
  .modal-head p {
    margin: 3px 0 0;
    font-size: 12.5px;
    color: var(--text-secondary);
    line-height: 1.45;
  }

  .close-btn {
    width: 30px;
    height: 30px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    color: var(--text-muted);
    flex-shrink: 0;
  }
  .close-btn:hover {
    background: var(--surface-hover);
    color: var(--text-primary);
  }

  .sk-context {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .sk-pill {
    display: inline-flex;
    align-items: center;
    padding: 4px 10px;
    border-radius: var(--r-pill);
    background: var(--surface-row);
    border: 1px solid var(--border-subtle);
    font-size: 11.5px;
    color: var(--text-secondary);
  }
  .sk-pill.hot {
    background: var(--accent-soft);
    border-color: color-mix(in oklch, var(--accent) 42%, transparent);
    color: var(--accent-text);
    font-weight: 550;
  }

  .sk-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }
  .sk-block {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 12px 13px;
    border-radius: var(--r-md);
    background: var(--surface-row);
    border: 1px solid var(--border-subtle);
    min-width: 0;
  }
  .sk-wide {
    grid-column: 1 / -1;
  }
  .sk-block-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .sk-block h3 {
    margin: 0;
    font-size: 12px;
    font-weight: 600;
    color: var(--text-primary);
  }
  .sk-count {
    font-family: var(--font-mono);
    font-size: 10.5px;
    padding: 1px 6px;
    border-radius: var(--r-pill);
    background: var(--surface-input);
    border: 1px solid var(--border-subtle);
    color: var(--text-muted);
    white-space: nowrap;
  }
  .sk-count.hot {
    color: var(--accent-text);
    border-color: color-mix(in oklch, var(--accent) 42%, transparent);
  }
  .sk-lead {
    margin: 0;
    font-size: 12.5px;
    color: var(--text-primary);
    line-height: 1.45;
  }
  .sk-empty,
  .sk-meta {
    margin: 0;
    font-size: 11.5px;
    color: var(--text-muted);
    line-height: 1.45;
  }
  .sk-list {
    margin: 0;
    padding: 0;
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .sk-list li {
    font-size: 12px;
    color: var(--text-secondary);
    line-height: 1.4;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .sk-chips {
    margin: 0;
    padding: 0;
    list-style: none;
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
  }
  .sk-chips li {
    font-size: 11px;
    padding: 2px 8px;
    border-radius: var(--r-pill);
    background: var(--surface-input);
    border: 1px solid var(--border-subtle);
    color: var(--text-secondary);
  }
  .sk-action {
    align-self: flex-start;
    margin-top: 2px;
    padding: 6px 11px;
    border-radius: var(--r-pill);
    font-size: 11.5px;
    font-weight: 550;
    color: var(--accent-text);
    background: var(--accent-soft);
    border: 1px solid color-mix(in oklch, var(--accent) 32%, transparent);
    transition: background var(--dur-fast) var(--ease-calm);
  }
  .sk-action:hover {
    background: color-mix(in oklch, var(--accent) 22%, transparent);
  }

  .modal-foot {
    display: flex;
    justify-content: space-between;
    gap: 10px;
    flex-wrap: wrap;
    border-top: 1px solid var(--border-subtle);
    padding-top: 10px;
    font-size: 11px;
    color: var(--text-muted);
  }

  @media (max-width: 560px) {
    .sk-grid {
      grid-template-columns: 1fr;
    }
  }
</style>
