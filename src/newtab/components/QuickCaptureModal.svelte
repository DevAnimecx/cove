<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { formatTimeAgo } from '../../lib/rss-parser';
  import { cove } from '../../lib/state.svelte';
  import type { CaptureItem, CaptureKind } from '../../lib/types';
  import Icon from './Icon.svelte';

  const KIND_OPTIONS: { id: CaptureKind; label: string; hint: string }[] = [
    { id: 'task', label: 'Task', hint: 'Adds a checklist line: "- [ ] …"' },
    { id: 'note', label: 'Note', hint: 'Keeps a plain local note' },
    { id: 'link', label: 'Link', hint: 'Resolves an http(s) URL' }
  ];

  let kind = $state<CaptureKind>('task');
  let draft = $state('');
  let formEl = $state<HTMLFormElement | null>(null);
  let inputEl = $state<HTMLTextAreaElement | null>(null);
  let dialogEl = $state<HTMLDivElement | null>(null);
  let previousFocus: HTMLElement | null = null;

  const openCaptures = $derived(cove.captures.filter((c) => !c.done));
  const doneCaptures = $derived(cove.captures.filter((c) => c.done));
  const activeKind = $derived(KIND_OPTIONS.find((k) => k.id === kind) ?? KIND_OPTIONS[0]);

  onMount(() => {
    previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    void tick().then(() => inputEl?.focus());
    return () => {
      if (previousFocus?.isConnected) previousFocus.focus();
      previousFocus = null;
    };
  });

  function close() {
    cove.captureModalOpen = false;
  }

  async function handleSubmit(e: SubmitEvent) {
    e.preventDefault();
    if (!draft.trim()) {
      inputEl?.focus();
      return;
    }
    const item = await cove.addCapture(draft, kind);
    if (item) {
      draft = '';
      await tick();
      inputEl?.focus();
    }
  }

  function handleInputKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      formEl?.requestSubmit();
    }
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

  function hostFor(item: CaptureItem): string {
    if (!item.url) return '';
    try {
      return new URL(item.url).hostname.replace(/^www\./, '');
    } catch {
      return item.url;
    }
  }
</script>

{#if cove.captureModalOpen}
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="modal-backdrop" onclick={close}>
    <div
      class="modal-card"
      bind:this={dialogEl}
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-capture-title"
      tabindex="-1"
      onkeydown={handleDialogKeydown}
      onclick={(e) => e.stopPropagation()}
    >
      <div class="modal-head">
        <div>
          <h2 id="quick-capture-title">Quick Capture</h2>
          <p>
            Jot a task, note, or link without leaving the new tab. Everything stays in this browser
            until you move it to Notes or Read Later.
          </p>
        </div>
        <button type="button" class="close-btn" onclick={close} aria-label="Close Quick Capture">
          <Icon name="x" size={16} />
        </button>
      </div>

      <form class="capture-bar" bind:this={formEl} onsubmit={handleSubmit}>
        <div class="kind-row" role="group" aria-label="Capture kind">
          {#each KIND_OPTIONS as opt (opt.id)}
            <button
              type="button"
              class="kind-btn"
              class:active={kind === opt.id}
              aria-pressed={kind === opt.id}
              title={opt.hint}
              onclick={() => {
                kind = opt.id;
                inputEl?.focus();
              }}
            >
              {opt.label}
            </button>
          {/each}
          <span class="kind-hint">{activeKind.hint}</span>
        </div>

        <div class="composer">
          <textarea
            bind:this={inputEl}
            bind:value={draft}
            rows="2"
            maxlength="2000"
            aria-label={`Capture ${kind}`}
            placeholder={kind === 'link'
              ? 'Paste an http(s) link… (or type link: …)'
              : kind === 'note'
                ? 'Write a quick note… (Shift+Enter for a new line)'
                : 'What needs doing? (Shift+Enter for a new line)'}
            onkeydown={handleInputKeydown}
          ></textarea>
          <button type="submit" class="btn-primary capture-submit" disabled={!draft.trim()}>
            <Icon name="plus" size={14} />
            <span>Capture</span>
          </button>
        </div>
        <p class="shortcut-hint">
          Tip: from the command bar, type <code>todo: …</code>, <code>note: …</code>, or
          <code>link: …</code> to capture without opening this sheet.
        </p>
      </form>

      <div class="inbox-head">
        <span class="inbox-title">
          Inbox
          <span class="count-pill">{openCaptures.length}</span>
        </span>
        {#if doneCaptures.length > 0}
          <button type="button" class="mini-btn" onclick={() => void cove.clearDoneCaptures()}>
            Clear done ({doneCaptures.length})
          </button>
        {/if}
      </div>

      <div class="capture-list">
        {#if openCaptures.length === 0 && doneCaptures.length === 0}
          <div class="cap-empty">
            <p>
              Nothing captured yet. Drop a task, note, or link above — or use the right-click menu
              <strong>Capture to Cove</strong> on any page.
            </p>
          </div>
        {/if}

        {#each openCaptures as item (item.id)}
          <div class="cap-row">
            {#if item.kind === 'task'}
              <input
                type="checkbox"
                class="cap-check"
                checked={false}
                aria-label={`Mark task done: ${item.text}`}
                onchange={() => void cove.toggleCaptureDone(item.id)}
              />
            {:else}
              <span class="cap-kind-icon" aria-hidden="true">
                <Icon name={item.kind === 'link' ? 'globe' : 'note'} size={14} />
              </span>
            {/if}

            <div class="cap-body">
              {#if item.kind === 'link' && item.url}
                <a
                  class="cap-link"
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={item.url}
                >
                  {item.text}
                </a>
                <span class="cap-meta">
                  Link · {hostFor(item)} · {formatTimeAgo(item.createdAt)}
                </span>
              {:else}
                <span class="cap-text">{item.text}</span>
                <span class="cap-meta">
                  {item.kind === 'task' ? 'Task' : 'Note'} · {formatTimeAgo(item.createdAt)}
                </span>
              {/if}
            </div>

            <div class="cap-actions">
              {#if item.kind === 'link'}
                <button
                  type="button"
                  class="mini-btn accent"
                  onclick={() => void cove.sendCaptureToReadLater(item.id)}
                  aria-label={`Send link to Read Later: ${item.text}`}
                >
                  Read Later
                </button>
              {:else}
                <button
                  type="button"
                  class="mini-btn accent"
                  onclick={() => void cove.convertCaptureToNote(item.id)}
                  aria-label={item.kind === 'task'
                    ? `Add task to Notes: ${item.text}`
                    : `Save as note: ${item.text}`}
                >
                  {item.kind === 'task' ? 'To Notes' : 'Save Note'}
                </button>
              {/if}
              <button
                type="button"
                class="icon-btn danger"
                onclick={() => void cove.removeCapture(item.id)}
                aria-label={`Delete capture: ${item.text}`}
                title="Delete capture"
              >
                <Icon name="x" size={14} />
              </button>
            </div>
          </div>
        {/each}

        {#if doneCaptures.length > 0}
          <div class="done-head">Done</div>
          {#each doneCaptures as item (item.id)}
            <div class="cap-row done">
              <input
                type="checkbox"
                class="cap-check"
                checked={true}
                aria-label={`Mark task not done: ${item.text}`}
                onchange={() => void cove.toggleCaptureDone(item.id)}
              />
              <div class="cap-body">
                <span class="cap-text">{item.text}</span>
                <span class="cap-meta">Done · {formatTimeAgo(item.createdAt)}</span>
              </div>
              <div class="cap-actions">
                <button
                  type="button"
                  class="icon-btn danger"
                  onclick={() => void cove.removeCapture(item.id)}
                  aria-label={`Delete capture: ${item.text}`}
                  title="Delete capture"
                >
                  <Icon name="x" size={14} />
                </button>
              </div>
            </div>
          {/each}
        {/if}
      </div>

      <div class="modal-foot">
        <span>{cove.captures.length} saved locally in this browser</span>
        <span>No account · No sync · No network on capture</span>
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

  .capture-bar {
    display: flex;
    flex-direction: column;
    gap: 9px;
  }

  .kind-row {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
  }
  .kind-btn {
    padding: 5px 12px;
    border-radius: var(--r-pill);
    font-size: 11.5px;
    color: var(--text-secondary);
    background: var(--surface-row);
    border: 1px solid var(--border-subtle);
    transition: background var(--dur-fast) var(--ease-calm), color var(--dur-fast) var(--ease-calm);
  }
  .kind-btn:hover {
    color: var(--text-primary);
    background: var(--surface-hover);
  }
  .kind-btn.active {
    background: var(--accent-soft);
    color: var(--accent-text);
    border-color: color-mix(in oklch, var(--accent) 42%, transparent);
    font-weight: 550;
  }
  .kind-hint {
    margin-left: auto;
    font-size: 11px;
    color: var(--text-muted);
    line-height: 1.3;
    text-align: right;
  }

  .composer {
    display: flex;
    align-items: flex-end;
    gap: 8px;
    padding: 8px;
    border-radius: var(--r-md);
    background: var(--surface-input);
    border: 1px solid var(--border-subtle);
    transition: border-color var(--dur-fast) var(--ease-calm);
  }
  .composer:focus-within {
    border-color: color-mix(in oklch, var(--accent) 55%, var(--border-subtle));
  }
  .composer textarea {
    flex: 1;
    min-width: 0;
    resize: vertical;
    min-height: 46px;
    max-height: 180px;
    padding: 4px 6px;
    border: 0;
    outline: none;
    background: transparent;
    color: var(--text-primary);
    font: inherit;
    font-size: 13px;
    line-height: 1.5;
  }
  .composer textarea::placeholder {
    color: var(--text-muted);
  }
  .capture-submit {
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 8px 14px;
    border-radius: var(--r-pill);
    font-size: 12.5px;
    font-weight: 550;
    background: var(--accent);
    color: var(--accent-ink);
  }
  .capture-submit:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  .shortcut-hint {
    margin: 0;
    font-size: 11px;
    color: var(--text-muted);
    line-height: 1.45;
  }
  .shortcut-hint code {
    font-family: var(--font-mono);
    font-size: 10.5px;
    padding: 1px 4px;
    border-radius: 5px;
    background: var(--surface-row);
    border: 1px solid var(--border-subtle);
  }

  .inbox-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    border-top: 1px solid var(--border-subtle);
    padding-top: 12px;
  }
  .inbox-title {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    font-weight: 600;
    color: var(--text-secondary);
    letter-spacing: 0.02em;
  }
  .count-pill {
    font-family: var(--font-mono);
    font-size: 10.5px;
    padding: 1px 6px;
    border-radius: var(--r-pill);
    background: var(--surface-row);
    border: 1px solid var(--border-subtle);
    color: var(--text-muted);
  }

  .capture-list {
    display: flex;
    flex-direction: column;
    gap: 7px;
    overflow-y: auto;
    min-height: 60px;
  }

  .cap-empty {
    padding: 18px;
    border-radius: var(--r-md);
    background: var(--surface-row);
    border: 1px dashed var(--border-subtle);
    font-size: 12.5px;
    color: var(--text-secondary);
    line-height: 1.5;
  }
  .cap-empty p {
    margin: 0;
  }

  .cap-row {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    padding: 10px 12px;
    border-radius: var(--r-md);
    background: var(--surface-row);
    border: 1px solid var(--border-subtle);
  }
  .cap-row.done {
    opacity: 0.72;
  }
  .cap-row.done .cap-text {
    text-decoration: line-through;
    text-decoration-color: var(--text-muted);
  }

  .cap-check {
    margin: 2px 0 0;
    width: 16px;
    height: 16px;
    flex-shrink: 0;
    accent-color: var(--accent);
    cursor: pointer;
  }
  .cap-kind-icon {
    width: 18px;
    height: 18px;
    margin-top: 1px;
    display: grid;
    place-items: center;
    color: var(--text-muted);
    flex-shrink: 0;
  }

  .cap-body {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .cap-text,
  .cap-link {
    font-size: 13px;
    line-height: 1.4;
    color: var(--text-primary);
    overflow-wrap: anywhere;
    white-space: pre-wrap;
  }
  .cap-link {
    color: var(--accent-text);
    text-decoration: none;
    font-weight: 550;
  }
  .cap-link:hover {
    text-decoration: underline;
  }
  .cap-meta {
    font-size: 11px;
    color: var(--text-muted);
    line-height: 1.35;
  }

  .cap-actions {
    display: flex;
    align-items: center;
    gap: 4px;
    flex-shrink: 0;
  }

  .mini-btn {
    padding: 5px 10px;
    border-radius: var(--r-pill);
    font-size: 11.5px;
    background: var(--surface-row);
    border: 1px solid var(--border-subtle);
    color: var(--text-secondary);
    white-space: nowrap;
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

  .icon-btn {
    width: 28px;
    height: 28px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    color: var(--text-muted);
    flex-shrink: 0;
  }
  .icon-btn:hover {
    background: var(--surface-hover);
    color: var(--text-primary);
  }
  .icon-btn.danger:hover {
    background: var(--status-danger-soft);
    color: var(--status-danger);
  }

  .done-head {
    margin-top: 4px;
    font-size: 11px;
    font-weight: 600;
    color: var(--text-muted);
    letter-spacing: 0.04em;
    text-transform: uppercase;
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

  @media (max-width: 640px) {
    .modal-card {
      padding: 18px 16px;
    }
    .cap-row {
      flex-wrap: wrap;
    }
    .cap-actions {
      width: 100%;
      justify-content: flex-end;
      padding-left: 26px;
    }
    .kind-hint {
      display: none;
    }
  }
</style>
