<script lang="ts">
  import type { CaptureKind } from '../../lib/types';
  import { formatShortDate } from '../format';
  import { everywhere } from '../store.svelte';

  type KindChoice = 'auto' | CaptureKind;

  const KIND_OPTIONS: { id: KindChoice; label: string }[] = [
    { id: 'auto', label: 'Auto' },
    { id: 'task', label: 'Task' },
    { id: 'note', label: 'Note' },
    { id: 'link', label: 'Link' }
  ];

  const KIND_LABELS: Record<CaptureKind, string> = {
    task: 'Task',
    note: 'Note',
    link: 'Link'
  };

  let raw = $state('');
  let kind = $state<KindChoice>('auto');

  const doneCount = $derived(
    everywhere.captures.filter((item) => item.kind === 'task' && item.done).length
  );

  function submit(event: SubmitEvent): void {
    event.preventDefault();
    const ok = everywhere.addCapture(raw, kind === 'auto' ? undefined : kind);
    if (ok) raw = '';
  }
</script>

<section class="ev-panel" aria-labelledby="ev-capture-title">
  <div class="ev-panel-head">
    <div>
      <h2 id="ev-capture-title" class="ev-panel-title">Quick Capture</h2>
      <p class="ev-panel-sub">
        Catch a task, a thought, or a link before it slips away. Everything stays in this inbox
        until you move it.
      </p>
    </div>
    {#if everywhere.captures.length > 0}
      <span class="ev-count-chip">{everywhere.captures.length} in inbox</span>
    {/if}
  </div>

  <form class="ev-card ev-capture-form" onsubmit={submit}>
    <div class="ev-capture-kinds" role="group" aria-label="Capture kind">
      {#each KIND_OPTIONS as option (option.id)}
        <button
          type="button"
          class="ev-seg"
          aria-pressed={kind === option.id}
          onclick={() => (kind = option.id)}
        >
          {option.label}
        </button>
      {/each}
    </div>
    <div class="ev-capture-row">
      <div class="ev-field ev-field-grow">
        <label class="ev-field-label" for="ev-capture-input">Capture something</label>
        <input
          id="ev-capture-input"
          class="ev-input"
          autocomplete="off"
          placeholder="task: Review tide notes · note: An idea · https://example.com/story"
          bind:value={raw}
          oninput={() => (everywhere.captureError = '')}
        />
      </div>
      <button type="submit" class="ev-btn ev-btn-primary">Capture</button>
    </div>
    {#if everywhere.captureError}
      <p class="ev-error" role="alert">{everywhere.captureError}</p>
    {/if}
    <p class="ev-hint">
      Use <code>task:</code>, <code>note:</code>, or <code>link:</code> prefixes, or let Cove
      detect links. Bare host names like <code>example.com/post</code> become safe https links.
    </p>
  </form>

  <div class="ev-capture-inbox">
    <div class="ev-inbox-head">
      <h3 class="ev-sub-title">Inbox</h3>
      {#if doneCount > 0}
        <button
          type="button"
          class="ev-btn ev-btn-sm ev-btn-ghost"
          onclick={() => everywhere.clearDoneCaptures()}
        >
          Clear {doneCount} done
        </button>
      {/if}
    </div>

    {#if everywhere.captures.length === 0}
      <div class="ev-card ev-empty ev-empty-compact">
        <p class="ev-empty-title">Inbox zero</p>
        <p class="ev-empty-text">
          Nothing waiting. Capture a task, note, or link above — it lands here instantly and
          persists offline.
        </p>
      </div>
    {:else}
      <ul class="ev-cap-list">
        {#each everywhere.captures as item (item.id)}
          <li class="ev-card ev-cap-row" class:done={item.kind === 'task' && item.done}>
            {#if item.kind === 'task'}
              <input
                type="checkbox"
                class="ev-check"
                checked={Boolean(item.done)}
                aria-label={`Mark task done: ${item.text}`}
                onchange={() => everywhere.toggleCaptureDone(item.id)}
              />
            {:else}
              <span class="ev-cap-kind" aria-hidden="true">{item.kind === 'link' ? '↗' : '✎'}</span>
            {/if}
            <div class="ev-cap-main">
              {#if item.kind === 'link' && item.url}
                <a class="ev-cap-link" href={item.url} target="_blank" rel="noopener noreferrer"
                  >{item.text}</a
                >
                <span class="ev-cap-url">{item.url}</span>
              {:else}
                <span class="ev-cap-text">{item.text}</span>
              {/if}
              <span class="ev-rl-row-meta">
                <span class="ev-cap-kind-label">{KIND_LABELS[item.kind]}</span>
                · {formatShortDate(item.createdAt)}
              </span>
            </div>
            <div class="ev-cap-actions">
              {#if item.kind === 'link'}
                <button
                  type="button"
                  class="ev-btn ev-btn-sm"
                  onclick={() => everywhere.sendCaptureToReadLater(item.id)}
                >
                  Read Later
                </button>
              {:else}
                <button
                  type="button"
                  class="ev-btn ev-btn-sm"
                  onclick={() => everywhere.convertCaptureToNote(item.id)}
                >
                  To note
                </button>
              {/if}
              <button
                type="button"
                class="ev-btn ev-btn-sm ev-btn-ghost"
                aria-label={`Delete capture: ${item.text}`}
                onclick={() => everywhere.removeCapture(item.id)}
              >
                Delete
              </button>
            </div>
          </li>
        {/each}
      </ul>
    {/if}
  </div>
</section>
