<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { formatTimeAgo } from '../../lib/rss-parser';
  import { cove } from '../../lib/state.svelte';
  import {
    SESSION_LIST_LIMIT,
    countSessionGroups,
    snapshotTabsForSession,
    tabGroupColorFor,
    tabGroupColorHex,
    type SessionScope
  } from '../../lib/workspace';
  import BrandIcon from './BrandIcon.svelte';
  import Icon from './Icon.svelte';

  const FOCUSABLE_SELECTOR = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled])',
    'textarea:not([disabled])',
    'select:not([disabled])',
    '[tabindex]:not([tabindex="-1"])'
  ].join(', ');

  let sessionName = $state('');
  let saveScope = $state<SessionScope>('current');
  let showManualCreate = $state(false);
  let manualName = $state('');
  let manualUrls = $state('');
  let expandedId = $state<string | null>(null);
  let editingId = $state<string | null>(null);
  let editName = $state('');
  let confirmDeleteId = $state<string | null>(null);

  let dialogEl = $state<HTMLDivElement | null>(null);
  let renameInputEl = $state<HTMLInputElement | null>(null);
  let previousFocus: HTMLElement | null = null;

  const currentWindowCount = $derived(snapshotTabsForSession(cove.openTabs, 'current').length);
  const allWindowCount = $derived(snapshotTabsForSession(cove.openTabs, 'all').length);

  onMount(() => {
    previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialogEl?.focus();
    return () => {
      if (previousFocus?.isConnected) previousFocus.focus();
      previousFocus = null;
    };
  });

  async function handleSave(e: SubmitEvent) {
    e.preventDefault();
    const saved = await cove.saveCurrentSession(sessionName, saveScope);
    if (saved) sessionName = '';
  }

  async function handleManualCreate(e: SubmitEvent) {
    e.preventDefault();
    if (!manualUrls.trim()) return;
    const created = await cove.createSessionFromUrls(manualName, manualUrls);
    if (created) {
      manualName = '';
      manualUrls = '';
      showManualCreate = false;
    }
  }

  async function startRename(sess: { id: string; name: string }) {
    confirmDeleteId = null;
    editingId = sess.id;
    editName = sess.name;
    await tick();
    renameInputEl?.focus();
    renameInputEl?.select();
  }

  async function handleRename(e: SubmitEvent, sessionId: string) {
    e.preventDefault();
    const renamed = await cove.renameSession(sessionId, editName);
    if (renamed) {
      editingId = null;
      editName = '';
      await tick();
      dialogEl?.focus();
    } else {
      renameInputEl?.focus();
    }
  }

  async function cancelRename() {
    editingId = null;
    editName = '';
    await tick();
    dialogEl?.focus();
  }

  async function startDelete(sessionId: string) {
    editingId = null;
    editName = '';
    confirmDeleteId = sessionId;
    await tick();
    dialogEl?.querySelector<HTMLButtonElement>('[data-confirm-delete]')?.focus();
  }

  async function cancelDelete() {
    confirmDeleteId = null;
    await tick();
    dialogEl?.focus();
  }

  async function handleConfirmDelete(sessionId: string) {
    confirmDeleteId = null;
    if (expandedId === sessionId) expandedId = null;
    if (editingId === sessionId) editingId = null;
    await cove.deleteSession(sessionId);
    await tick();
    dialogEl?.focus();
  }

  async function handleRecapture(sessionId: string) {
    confirmDeleteId = null;
    if (editingId === sessionId) {
      editingId = null;
      editName = '';
    }
    await cove.recaptureSession(sessionId);
  }

  async function handleDialogKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      if (editingId) {
        e.preventDefault();
        e.stopPropagation();
        await cancelRename();
        return;
      }
      if (confirmDeleteId) {
        e.preventDefault();
        e.stopPropagation();
        await cancelDelete();
        return;
      }
      // Otherwise let the global Escape handler close the dialog.
      return;
    }

    if (e.key !== 'Tab') return;
    const root = dialogEl;
    if (!root) return;

    const focusables = [...root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)].filter(
      (el) => el.getAttribute('aria-hidden') !== 'true' && el.offsetParent !== null
    );
    if (focusables.length === 0) {
      e.preventDefault();
      root.focus();
      return;
    }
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

  function close() {
    cove.sessionsModalOpen = false;
  }
</script>

{#if cove.sessionsModalOpen}
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="modal-backdrop" onclick={close}>
    <div
      class="modal-card"
      bind:this={dialogEl}
      role="dialog"
      aria-modal="true"
      aria-labelledby="tab-sessions-title"
      tabindex="-1"
      onkeydown={handleDialogKeydown}
      onclick={(e) => e.stopPropagation()}
    >
      <div class="modal-head">
        <div>
          <h2 id="tab-sessions-title">Tab Sessions</h2>
          <p>
            Non-destructive snapshots — saving or restoring never wipes your open tabs. Saved
            locally ({cove.sessions.length}/{SESSION_LIST_LIMIT}).
          </p>
        </div>
        <button type="button" class="close-btn" onclick={close} aria-label="Close Tab Sessions">
          <Icon name="x" size={16} />
        </button>
      </div>

      <form class="save-bar" onsubmit={handleSave}>
        <input
          type="text"
          bind:value={sessionName}
          maxlength="120"
          aria-label="Session name"
          placeholder={`Snapshot tabs as… (e.g. Research)`}
        />
        <button type="submit" class="btn-primary">
          <Icon name="layers" size={14} />
          <span>Save snapshot</span>
        </button>
        <button
          type="button"
          class="btn-ghost"
          aria-expanded={showManualCreate}
          onclick={() => (showManualCreate = !showManualCreate)}
        >
          + Paste URLs
        </button>
      </form>

      <div class="scope-row">
        <span id="snapshot-scope-label" class="scope-label">Snapshot scope</span>
        <div class="scope-toggle" role="group" aria-labelledby="snapshot-scope-label">
          <button
            type="button"
            class="scope-btn"
            class:active={saveScope === 'current'}
            aria-pressed={saveScope === 'current'}
            onclick={() => (saveScope = 'current')}
          >
            This window ({currentWindowCount})
          </button>
          <button
            type="button"
            class="scope-btn"
            class:active={saveScope === 'all'}
            aria-pressed={saveScope === 'all'}
            onclick={() => (saveScope = 'all')}
          >
            All windows ({allWindowCount})
          </button>
        </div>
        <span class="scope-hint">
          {saveScope === 'current'
            ? 'Only http(s) tabs from the current window; group names and pins are kept.'
            : 'Every http(s) tab across open windows; group names and pins are kept.'}
        </span>
      </div>

      {#if showManualCreate}
        <form class="manual-box" onsubmit={handleManualCreate}>
          <input
            type="text"
            bind:value={manualName}
            maxlength="120"
            aria-label="Session name for pasted links"
            placeholder="Session name (e.g. Daily Standup)"
          />
          <textarea
            rows="3"
            bind:value={manualUrls}
            aria-label="Links to save, one URL per line"
            placeholder="Paste one http(s) URL per line (e.g. github.com, linear.app)…"
            required
          ></textarea>
          <button type="submit" class="btn-primary">Create Session</button>
        </form>
      {/if}

      <div class="session-list">
        {#if cove.sessions.length === 0}
          <div class="sess-empty">
            <p>
              No saved sessions yet. Snapshot your open window tabs above or click <strong>+ Paste URLs</strong> to create a reusable multi-tab bundle. Rename, recapture from the current window, restore, or remove sessions right here.
            </p>
          </div>
        {:else}
          {#each cove.sessions as sess (sess.id)}
            {@const groupCount = countSessionGroups(sess)}
            <div class="session-card">
              <div class="session-row">
                <div class="fav-stack" aria-hidden="true">
                  {#each sess.tabs.slice(0, 4) as st}
                    <span class="fav-chip">
                      <BrandIcon url={st.url} title={st.title} size={16} radius={4} />
                    </span>
                  {/each}
                </div>

                {#if editingId === sess.id}
                  <form class="rename-form" onsubmit={(e) => handleRename(e, sess.id)}>
                    <input
                      bind:this={renameInputEl}
                      type="text"
                      bind:value={editName}
                      maxlength="120"
                      aria-label={`New name for session ${sess.name}`}
                      placeholder="Session name"
                    />
                    <button type="submit" class="mini-btn accent">Save</button>
                    <button type="button" class="mini-btn" onclick={() => void cancelRename()}>
                      Cancel
                    </button>
                  </form>
                {:else}
                  <button
                    type="button"
                    class="session-expand"
                    aria-expanded={expandedId === sess.id}
                    onclick={() => (expandedId = expandedId === sess.id ? null : sess.id)}
                  >
                    <span class="sess-title">{sess.name}</span>
                    <span class="sess-meta">
                      {sess.tabs.length} tab{sess.tabs.length === 1 ? '' : 's'}{#if groupCount > 0} · {groupCount} group{groupCount === 1 ? '' : 's'}{/if}
                      · {formatTimeAgo(sess.createdAt)}
                      {#if sess.updatedAt}
                        · updated {formatTimeAgo(sess.updatedAt)}
                      {/if}
                      · {sess.context}
                    </span>
                  </button>
                {/if}

                <div class="sess-actions">
                  {#if confirmDeleteId === sess.id}
                    <span class="confirm-label">Remove?</span>
                    <button
                      type="button"
                      class="confirm-del"
                      data-confirm-delete
                      onclick={() => void handleConfirmDelete(sess.id)}
                      aria-label={`Confirm delete session ${sess.name}`}
                    >
                      Delete
                    </button>
                    <button type="button" class="mini-btn" onclick={() => void cancelDelete()}>
                      Cancel
                    </button>
                  {:else}
                    <button
                      type="button"
                      class="btn-ghost"
                      onclick={() => void cove.restoreSession(sess.id)}
                    >
                      Restore
                    </button>
                    <button
                      type="button"
                      class="icon-btn"
                      onclick={() => void startRename(sess)}
                      aria-label={`Rename session ${sess.name}`}
                      title="Rename session"
                    >
                      <Icon name="edit" size={13} />
                    </button>
                    <button
                      type="button"
                      class="icon-btn"
                      onclick={() => void handleRecapture(sess.id)}
                      aria-label={`Recapture session ${sess.name} from current window`}
                      title="Recapture from current window tabs"
                    >
                      <Icon name="refresh" size={13} />
                    </button>
                    <button
                      type="button"
                      class="icon-btn danger"
                      onclick={() => void startDelete(sess.id)}
                      aria-label={`Delete session ${sess.name}`}
                      title="Delete session"
                    >
                      <Icon name="x" size={14} />
                    </button>
                  {/if}
                </div>
              </div>

              {#if expandedId === sess.id}
                <ul class="sess-tabs">
                  {#each sess.tabs as st}
                    <li>
                      <a href={st.url} target="_blank" rel="noopener noreferrer">
                        <span class="st-left">
                          <BrandIcon url={st.url} title={st.title} size={14} radius={3} />
                          <span class="st-title">{st.title}</span>
                          {#if st.groupName}
                            <span
                              class="group-tag"
                              style={`--tg:${tabGroupColorHex(tabGroupColorFor(st.groupName))}`}
                            >
                              <i class="group-dot" aria-hidden="true"></i>
                              <span>{st.groupName}</span>
                            </span>
                          {/if}
                          {#if st.pinned}
                            <span class="pin-tag" title="Pinned tab">
                              <Icon name="pin" size={11} />
                              <span class="sr-only">Pinned</span>
                            </span>
                          {/if}
                        </span>
                        <span class="mono">{st.domain}</span>
                      </a>
                    </li>
                  {/each}
                </ul>
              {/if}
            </div>
          {/each}
        {/if}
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
    max-width: 600px;
    max-height: 82vh;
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

  .save-bar {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
  }
  .save-bar input {
    flex: 1;
    min-width: 180px;
    padding: 9px 13px;
    border-radius: var(--r-pill);
    border: 1px solid var(--border-subtle);
    background: var(--surface-input);
    font-size: 13px;
  }

  .scope-row {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    margin-top: -4px;
  }
  .scope-label {
    font-size: 11.5px;
    color: var(--text-muted);
  }
  .scope-toggle {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    padding: 2px;
    border-radius: var(--r-pill);
    background: var(--surface-row);
    border: 1px solid var(--border-subtle);
  }
  .scope-btn {
    padding: 5px 10px;
    border-radius: var(--r-pill);
    font-size: 11.5px;
    color: var(--text-secondary);
    white-space: nowrap;
  }
  .scope-btn:hover {
    color: var(--text-primary);
  }
  .scope-btn.active {
    background: var(--accent-soft);
    color: var(--accent-text);
    font-weight: 550;
  }
  .scope-hint {
    font-size: 11px;
    color: var(--text-muted);
    line-height: 1.35;
  }

  .manual-box {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 12px;
    border-radius: 16px;
    background: var(--surface-row);
    border: 1px solid var(--border-subtle);
  }
  .manual-box input,
  .manual-box textarea {
    padding: 8px 10px;
    border-radius: 10px;
    border: 1px solid var(--border-subtle);
    background: var(--surface-input);
    font-size: 12.5px;
  }

  .session-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
    overflow-y: auto;
  }

  .sess-empty {
    padding: 20px;
    border-radius: 16px;
    background: var(--surface-row);
    border: 1px dashed var(--border-subtle);
    font-size: 12.5px;
    color: var(--text-secondary);
    line-height: 1.5;
  }
  .sess-empty p {
    margin: 0;
  }

  .session-card {
    border-radius: 18px;
    background: var(--surface-row);
    border: 1px solid var(--border-subtle);
    padding: 11px 13px;
  }

  .session-row {
    display: flex;
    align-items: center;
    gap: 11px;
  }

  .fav-stack {
    display: inline-flex;
    align-items: center;
    flex-shrink: 0;
  }
  .fav-chip {
    width: 26px;
    height: 26px;
    border-radius: 8px;
    background: var(--surface-icon);
    border: 1.5px solid var(--surface-card-solid);
    display: grid;
    place-items: center;
    margin-left: -7px;
  }
  .fav-chip:first-child {
    margin-left: 0;
  }

  .session-expand {
    flex: 1;
    min-width: 0;
    text-align: left;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .sess-title {
    display: block;
    font-weight: 550;
    font-size: 13.5px;
    color: var(--text-primary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .sess-meta {
    font-size: 11.5px;
    color: var(--text-muted);
    line-height: 1.35;
  }

  .rename-form {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
  }
  .rename-form input {
    flex: 1;
    min-width: 120px;
    padding: 6px 10px;
    border-radius: 9px;
    border: 1px solid var(--border-strong);
    background: var(--surface-input);
    font-size: 12.5px;
  }

  .sess-actions {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 6px;
    flex-wrap: wrap;
    flex-shrink: 0;
  }

  .mini-btn {
    padding: 5px 10px;
    border-radius: var(--r-pill);
    font-size: 11.5px;
    background: var(--surface-row);
    border: 1px solid var(--border-subtle);
    color: var(--text-secondary);
  }
  .mini-btn:hover {
    background: var(--surface-hover);
    color: var(--text-primary);
  }
  .mini-btn.accent {
    background: var(--accent-soft);
    color: var(--accent-text);
    border-color: color-mix(in oklch, var(--accent) 42%, transparent);
    font-weight: 550;
  }

  .confirm-label {
    font-size: 11.5px;
    color: var(--text-secondary);
    white-space: nowrap;
  }
  .confirm-del {
    padding: 5px 10px;
    border-radius: var(--r-pill);
    font-size: 11.5px;
    font-weight: 550;
    background: var(--status-danger-soft);
    color: var(--status-danger);
    border: 1px solid color-mix(in oklch, var(--status-danger) 35%, transparent);
  }
  .confirm-del:hover {
    background: var(--status-danger);
    color: var(--surface-card-solid);
  }

  .icon-btn {
    width: 28px;
    height: 28px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    color: var(--text-muted);
  }
  .icon-btn:hover {
    background: var(--surface-hover);
    color: var(--text-primary);
  }
  .icon-btn.danger:hover {
    background: var(--status-danger-soft);
    color: var(--status-danger);
  }

  .sess-tabs {
    margin: 10px 0 0;
    padding: 8px 0 0;
    border-top: 1px solid var(--border-subtle);
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .sess-tabs a {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
    padding: 5px 8px;
    border-radius: 9px;
    font-size: 12px;
    color: var(--text-secondary);
  }
  .sess-tabs a:hover {
    background: var(--surface-hover);
    color: var(--text-primary);
  }
  .st-left {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    flex: 1;
  }
  .st-title {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    min-width: 0;
  }
  .group-tag {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 1px 6px;
    border-radius: var(--r-pill);
    background: var(--surface-subtle);
    font-size: 10.5px;
    color: var(--text-secondary);
    white-space: nowrap;
    flex-shrink: 0;
    max-width: 130px;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .group-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--tg, var(--text-muted));
    flex-shrink: 0;
  }
  .pin-tag {
    display: inline-flex;
    align-items: center;
    color: var(--text-muted);
    flex-shrink: 0;
  }
  .mono {
    font-family: var(--font-mono);
    color: var(--text-muted);
    font-size: 11px;
    flex-shrink: 0;
  }
</style>
