<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { capturePreviousFocus, trapDialogTab } from '../../lib/dialog';
  import { stripHtmlToText } from '../../lib/library';
  import {
    checklistItemsFromMindOutput,
    COVE_MIND_TASKS,
    normalizeMindEndpoint,
    type CoveMindTaskId
  } from '../../lib/mind';
  import { cove } from '../../lib/state.svelte';
  import Icon from './Icon.svelte';

  type SourceKind = 'reader' | 'saved' | 'note' | 'paste';

  interface MindSourceDraft {
    kind: SourceKind | 'empty';
    title: string;
    url?: string;
    text: string;
  }

  let dialogEl = $state<HTMLDivElement | null>(null);
  let headingEl = $state<HTMLHeadingElement | null>(null);

  const readerDraft = $derived.by((): MindSourceDraft | null => {
    const article = cove.coveNewsArticle;
    const story = cove.activeDiscoverStory;
    if (!article && !story) return null;
    const text = article
      ? [article.leadSummary || '', stripHtmlToText(article.contentHtml || '')]
          .filter(Boolean)
          .join(' ')
      : story?.summary || '';
    if (!text.trim()) return null;
    return {
      kind: 'reader',
      title: article?.title || story?.title || 'Current article',
      url: story?.url,
      text
    };
  });

  const savedDrafts = $derived(
    cove.readLater
      .filter((item) => item.contentHtml && stripHtmlToText(item.contentHtml).length > 80)
      .map((item) => ({
        id: item.id,
        title: item.title,
        url: item.url,
        text: [item.description || '', stripHtmlToText(item.contentHtml || '')]
          .filter(Boolean)
          .join(' ')
      }))
  );

  const initialKind = (): SourceKind => {
    if (readerDraft) return 'reader';
    if (savedDrafts.length > 0) return 'saved';
    if (cove.notes.length > 0) return 'note';
    return 'paste';
  };

  let sourceKind = $state<SourceKind>(initialKind());
  let savedId = $state('');
  let noteId = $state(cove.notes.find((n) => n.pinned)?.id || cove.notes[0]?.id || '');
  let pasteTitle = $state('');
  let pasteText = $state('');
  let taskId = $state<CoveMindTaskId>('summarize');
  let running = $state(false);
  let error = $state('');
  let result = $state<{
    text: string;
    endpoint: string;
    truncated: boolean;
    sourceTitle: string;
    taskId: CoveMindTaskId;
  } | null>(null);
  let pendingWrite = $state<{ kind: 'new' } | { kind: 'append'; noteId: string } | null>(null);
  let appendTargetId = $state(cove.notes.find((n) => n.pinned)?.id || cove.notes[0]?.id || '');

  const configured = $derived(
    Boolean(
      cove.settings.mind.enabled &&
        normalizeMindEndpoint(cove.settings.mind.endpoint) &&
        cove.settings.mind.model.trim()
    )
  );

  const selectedSource = $derived.by((): MindSourceDraft => {
    if (sourceKind === 'reader') {
      return readerDraft ?? { kind: 'empty', title: '', text: '' };
    }
    if (sourceKind === 'saved') {
      const hit = savedDrafts.find((item) => item.id === savedId) || savedDrafts[0];
      return hit
        ? { kind: 'saved', title: hit.title, url: hit.url, text: hit.text }
        : { kind: 'empty', title: '', text: '' };
    }
    if (sourceKind === 'note') {
      const note = cove.notes.find((item) => item.id === noteId) || cove.notes[0];
      return note
        ? {
            kind: 'note',
            title: note.title,
            text: note.content.replace(/^- \[[ xX]\]\s*/gm, '').trim()
          }
        : { kind: 'empty', title: '', text: '' };
    }
    const clean = pasteText.trim();
    return clean
      ? { kind: 'paste', title: pasteTitle.trim() || 'Pasted text', text: clean }
      : { kind: 'empty', title: '', text: '' };
  });

  const sourceTextPreview = $derived(selectedSource.text.replace(/\s+/g, ' ').trim());
  const activeTask = $derived(COVE_MIND_TASKS.find((task) => task.id === taskId) || COVE_MIND_TASKS[0]);
  const endpointHost = $derived.by(() => {
    if (!result?.endpoint) return '';
    try {
      return new URL(result.endpoint).host;
    } catch {
      return result.endpoint;
    }
  });

  onMount(() => {
    const restore = capturePreviousFocus();
    void tick().then(() => headingEl?.focus());
    return restore;
  });

  function close() {
    cove.mindModalOpen = false;
  }

  function openSetup() {
    cove.mindModalOpen = false;
    cove.openSettings('mind');
  }

  function noteTitleFor(sourceTitle: string): string {
    return `Mind: ${sourceTitle}`.slice(0, 80);
  }

  function replyAsNoteText(): string {
    if (!result) return '';
    if (result.taskId === 'checklist') {
      const items = checklistItemsFromMindOutput(result.text);
      if (items.length > 0) return items.map((item) => `- [ ] ${item}`).join('\n');
    }
    return result.text;
  }

  async function ask() {
    if (running) return;
    error = '';
    pendingWrite = null;
    if (!configured) {
      error = 'Finish Cove Mind setup in Settings first.';
      return;
    }
    if (selectedSource.kind === 'empty' || !selectedSource.text.trim()) {
      error = 'Choose a source that contains text (or paste some text) first.';
      return;
    }
    running = true;
    result = null;
    const chosenTask = taskId;
    const source = selectedSource;
    const response = await cove.runCoveMind(chosenTask, {
      title: source.title,
      url: source.url,
      text: source.text
    });
    running = false;
    if (response.ok) {
      result = {
        text: response.text,
        endpoint: response.endpoint,
        truncated: response.truncated,
        sourceTitle: source.title,
        taskId: chosenTask
      };
    } else {
      error = response.error;
    }
  }

  function requestWrite() {
    if (!result) return;
    pendingWrite = { kind: 'new' };
  }

  function requestAppend() {
    if (!result) return;
    const fallback = cove.notes.find((n) => n.id === appendTargetId) || cove.notes[0];
    if (!fallback) {
      error = 'Create a local note first, or use "Add as new note".';
      return;
    }
    pendingWrite = { kind: 'append', noteId: fallback.id };
  }

  function confirmWrite() {
    if (!result || !pendingWrite) return;
    const text = replyAsNoteText();
    if (pendingWrite.kind === 'new') {
      cove.createNote(noteTitleFor(result.sourceTitle), text);
      cove.notify('Cove Mind reply saved as a new local note.');
    } else if (cove.appendToNote(pendingWrite.noteId, text)) {
      cove.notify('Cove Mind reply appended to your local note.');
    } else {
      error = 'That note no longer exists.';
    }
    pendingWrite = null;
  }

  function dismissResult() {
    result = null;
    error = '';
    pendingWrite = null;
  }
</script>

{#if cove.mindModalOpen}
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="modal-backdrop" onclick={close}>
    <div
      class="modal-card"
      bind:this={dialogEl}
      role="dialog"
      aria-modal="true"
      aria-labelledby="mind-title"
      tabindex="-1"
      onkeydown={(e) => trapDialogTab(e, dialogEl)}
      onclick={(e) => e.stopPropagation()}
    >
      <div class="modal-head">
        <div>
          <h2 id="mind-title" bind:this={headingEl} tabindex="-1">Cove Mind</h2>
          <p>
            Optional assistant bridge · off by default. Cove sends nothing until you press Ask,
            and only to the provider endpoint you configured.
          </p>
        </div>
        <button type="button" class="close-btn" onclick={close} aria-label="Close Cove Mind">
          <Icon name="x" size={16} />
        </button>
      </div>

      {#if !configured}
        <div class="setup-card">
          <h3>Connect a provider you choose</h3>
          <p>
            Cove ships with no model, no key, and no AI server. To use Cove Mind, enable it in
            Settings and enter an OpenAI-compatible chat-completions endpoint and model. Your API
            key is kept for this browser session only and is never written to settings, exports,
            or backups.
          </p>
          <ul>
            <li>Requests go directly from this page to your endpoint.</li>
            <li>Selected text is wrapped as untrusted source data.</li>
            <li>Nothing is inserted into your notes until you confirm.</li>
          </ul>
          <button type="button" class="primary-btn" onclick={openSetup}>
            Open Cove Mind settings
          </button>
        </div>
      {:else}
        <div class="configured-row">
          <span class="pill on">Enabled</span>
          <span class="config-text">
            Model <strong>{cove.settings.mind.model.trim()}</strong> · endpoint host
            <strong>{cove.settings.mind.endpoint.replace(/^https?:\/\//, '').split('/')[0]}</strong>
          </span>
          <button type="button" class="link-btn" onclick={openSetup}>Settings</button>
        </div>

        <fieldset class="block">
          <legend>1 · Source</legend>
          <div class="kind-row" role="group" aria-label="Source type">
            <button
              type="button"
              class="kind-btn"
              class:active={sourceKind === 'reader'}
              aria-pressed={sourceKind === 'reader'}
              disabled={!readerDraft}
              onclick={() => {
                sourceKind = 'reader';
                dismissResult();
              }}
            >
              Current article
            </button>
            <button
              type="button"
              class="kind-btn"
              class:active={sourceKind === 'saved'}
              aria-pressed={sourceKind === 'saved'}
              disabled={savedDrafts.length === 0}
              onclick={() => {
                sourceKind = 'saved';
                dismissResult();
              }}
            >
              Saved article ({savedDrafts.length})
            </button>
            <button
              type="button"
              class="kind-btn"
              class:active={sourceKind === 'note'}
              aria-pressed={sourceKind === 'note'}
              disabled={cove.notes.length === 0}
              onclick={() => {
                sourceKind = 'note';
                dismissResult();
              }}
            >
              Note ({cove.notes.length})
            </button>
            <button
              type="button"
              class="kind-btn"
              class:active={sourceKind === 'paste'}
              aria-pressed={sourceKind === 'paste'}
              onclick={() => {
                sourceKind = 'paste';
                dismissResult();
              }}
            >
              Paste text
            </button>
          </div>

          {#if sourceKind === 'reader'}
            {#if readerDraft}
              <p class="picked-source">{readerDraft.title}</p>
            {:else}
              <p class="hint">Open an article in Cove News first, or choose another source.</p>
            {/if}
          {:else if sourceKind === 'saved'}
            <label class="field">
              <span>Saved article with offline text</span>
              <select bind:value={savedId} onchange={dismissResult}>
                {#each savedDrafts as item (item.id)}
                  <option value={item.id}>{item.title}</option>
                {/each}
              </select>
            </label>
          {:else if sourceKind === 'note'}
            <label class="field">
              <span>Local note</span>
              <select bind:value={noteId} onchange={dismissResult}>
                {#each cove.notes as note (note.id)}
                  <option value={note.id}>{note.title}</option>
                {/each}
              </select>
            </label>
          {:else}
            <div class="paste-grid">
              <label class="field">
                <span>Title (optional)</span>
                <input
                  type="text"
                  bind:value={pasteTitle}
                  maxlength="120"
                  placeholder="Pasted notes"
                  oninput={dismissResult}
                />
              </label>
              <label class="field">
                <span>Text to send</span>
                <textarea
                  rows="4"
                  bind:value={pasteText}
                  maxlength="20000"
                  placeholder="Paste text here…"
                  oninput={dismissResult}
                ></textarea>
              </label>
            </div>
          {/if}

          {#if selectedSource.kind !== 'empty' && sourceTextPreview}
            <p class="source-preview">
              <strong>{sourceTextPreview.length.toLocaleString()}</strong> characters selected ·
              <span>{sourceTextPreview.slice(0, 180)}{sourceTextPreview.length > 180 ? '…' : ''}</span>
            </p>
          {/if}
        </fieldset>

        <fieldset class="block">
          <legend>2 · Task</legend>
          <div class="task-grid" role="group" aria-label="Cove Mind task">
            {#each COVE_MIND_TASKS as task (task.id)}
              <button
                type="button"
                class="task-btn"
                class:active={taskId === task.id}
                aria-pressed={taskId === task.id}
                onclick={() => {
                  taskId = task.id;
                  dismissResult();
                }}
              >
                <strong>{task.label}</strong>
                <span>{task.description}</span>
              </button>
            {/each}
          </div>
        </fieldset>

        <div class="key-row">
          <label class="field">
            <span>Provider API key (optional · this tab session only)</span>
            <input
              type="password"
              autocomplete="off"
              spellcheck="false"
              placeholder="Not stored in settings or backups"
              value={cove.mindApiKey}
              oninput={(e) => cove.setMindApiKey(e.currentTarget.value)}
            />
          </label>
          <button
            type="button"
            class="primary-btn ask-btn"
            onclick={() => void ask()}
            disabled={running || selectedSource.kind === 'empty'}
          >
            {running ? 'Waiting for provider…' : `Ask Cove Mind · ${activeTask.label}`}
          </button>
        </div>

        {#if error}
          <p class="error-box" role="alert">{error}</p>
        {/if}

        {#if result}
          <section class="result-card" aria-label="Cove Mind reply">
            <div class="result-head">
              <strong>{result.taskId === 'summarize' ? 'Summary' : result.taskId === 'checklist' ? 'Action checklist' : 'Follow-up questions'}</strong>
              <span>from {endpointHost}{result.truncated ? ' · source truncated to 12,000 characters' : ''}</span>
            </div>
            <div class="result-body">{result.text}</div>
            <p class="result-note">
              AI output can be wrong or incomplete — check it against the source before saving.
              Nothing has been added to your notes yet.
            </p>

            {#if pendingWrite}
              <div class="confirm-box" role="group" aria-label="Confirm note write">
                <p>
                  {#if pendingWrite.kind === 'new'}
                    Add a new local note titled “{noteTitleFor(result.sourceTitle)}” with the reply
                    above?
                  {:else}
                    Append the reply above to your existing local note?
                  {/if}
                </p>
                <div class="confirm-actions">
                  <button type="button" class="primary-btn" onclick={confirmWrite}>Confirm write</button>
                  <button type="button" class="mini-btn" onclick={() => (pendingWrite = null)}>Cancel</button>
                </div>
              </div>
            {:else}
              <div class="result-actions">
                <button type="button" class="mini-btn primary" onclick={requestWrite}>
                  Add as new note
                </button>
                {#if cove.notes.length > 0}
                  <div class="append-group">
                    <select bind:value={appendTargetId} aria-label="Note to append to">
                      {#each cove.notes as note (note.id)}
                        <option value={note.id}>{note.title}</option>
                      {/each}
                    </select>
                    <button type="button" class="mini-btn" onclick={requestAppend}>
                      Append to note
                    </button>
                  </div>
                {/if}
              </div>
            {/if}
          </section>
        {/if}
      {/if}

      <div class="modal-foot">
        <span>No built-in provider · explicit requests only · key kept in memory/sessionStorage</span>
        <span>Sent {cove.networkLedger.mind} request{cove.networkLedger.mind === 1 ? '' : 's'} this session</span>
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
    max-width: 720px;
    max-height: 88vh;
    overflow-y: auto;
    border-radius: var(--r-xl);
    background: var(--surface-overlay);
    backdrop-filter: var(--glass-blur-heavy);
    border: 1px solid var(--border-strong);
    box-shadow: var(--shadow-elevated);
    padding: 22px 24px;
    display: flex;
    flex-direction: column;
    gap: 12px;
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
    outline: none;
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

  .setup-card {
    padding: 14px 16px;
    border-radius: var(--r-md);
    background: var(--surface-row);
    border: 1px solid var(--border-subtle);
    display: flex;
    flex-direction: column;
    gap: 8px;
    align-items: flex-start;
  }
  .setup-card h3 {
    margin: 0;
    font-size: 14px;
    font-weight: 600;
  }
  .setup-card p,
  .setup-card ul {
    margin: 0;
    font-size: 12.5px;
    color: var(--text-secondary);
    line-height: 1.5;
  }
  .setup-card ul {
    padding-left: 18px;
  }

  .configured-row {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    font-size: 11.5px;
    color: var(--text-secondary);
  }
  .pill {
    padding: 2px 8px;
    border-radius: var(--r-pill);
    font-size: 10.5px;
    font-weight: 600;
  }
  .pill.on {
    background: var(--accent-soft);
    color: var(--accent-text);
  }
  .config-text {
    flex: 1;
    min-width: 180px;
  }
  .link-btn {
    font-size: 11.5px;
    color: var(--accent-text);
    padding: 3px 8px;
    border-radius: var(--r-pill);
  }
  .link-btn:hover {
    background: var(--surface-hover);
  }

  .block {
    border: 0;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  legend {
    padding: 0;
    margin-bottom: 6px;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--text-muted);
  }
  .kind-row {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
  }
  .kind-btn {
    padding: 5px 11px;
    border-radius: var(--r-pill);
    font-size: 11.5px;
    color: var(--text-secondary);
    background: var(--surface-row);
    border: 1px solid var(--border-subtle);
  }
  .kind-btn:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
  .kind-btn.active {
    background: var(--accent-soft);
    color: var(--accent-text);
    border-color: color-mix(in oklch, var(--accent) 42%, transparent);
    font-weight: 560;
  }
  .picked-source {
    margin: 0;
    font-size: 12.5px;
    color: var(--text-primary);
  }
  .hint {
    margin: 0;
    font-size: 12px;
    color: var(--text-muted);
  }

  .field {
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-size: 11px;
    color: var(--text-muted);
    flex: 1;
  }
  .field input,
  .field select,
  .field textarea {
    width: 100%;
    padding: 7px 9px;
    border-radius: var(--r-sm);
    border: 1px solid var(--border-subtle);
    background: var(--surface-input);
    color: var(--text-primary);
    font-size: 12.5px;
    font-family: inherit;
    resize: vertical;
  }
  .field input:focus,
  .field select:focus,
  .field textarea:focus {
    outline: 2px solid var(--accent);
    outline-offset: 1px;
  }
  .paste-grid {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .source-preview {
    margin: 0;
    font-size: 11.5px;
    color: var(--text-muted);
    line-height: 1.45;
  }
  .source-preview span {
    color: var(--text-secondary);
  }

  .task-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 6px;
  }
  .task-btn {
    text-align: left;
    padding: 8px 10px;
    border-radius: var(--r-md);
    border: 1px solid var(--border-subtle);
    background: var(--surface-row);
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .task-btn strong {
    font-size: 12px;
    font-weight: 600;
    color: var(--text-primary);
  }
  .task-btn span {
    font-size: 10.5px;
    color: var(--text-muted);
    line-height: 1.35;
  }
  .task-btn.active {
    border-color: var(--accent);
    background: var(--accent-soft);
  }

  .key-row {
    display: flex;
    gap: 10px;
    align-items: flex-end;
  }
  .primary-btn {
    padding: 8px 15px;
    border-radius: var(--r-pill);
    background: color-mix(in srgb, var(--accent) 68%, #0b1226);
    color: var(--accent-ink);
    font-size: 12.5px;
    font-weight: 600;
    white-space: nowrap;
  }
  .primary-btn:hover {
    filter: brightness(1.06);
  }
  .primary-btn:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }
  .ask-btn {
    min-height: 34px;
  }

  .error-box {
    margin: 0;
    padding: 9px 12px;
    border-radius: var(--r-md);
    background: color-mix(in oklch, var(--status-danger, #ff7b7b) 14%, transparent);
    border: 1px solid color-mix(in oklch, var(--status-danger, #ff7b7b) 38%, transparent);
    color: var(--text-primary);
    font-size: 12px;
    line-height: 1.45;
  }

  .result-card {
    padding: 12px 14px;
    border-radius: var(--r-md);
    background: var(--surface-row);
    border: 1px solid var(--border-subtle);
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .result-head {
    display: flex;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
    font-size: 11.5px;
    color: var(--text-muted);
  }
  .result-head strong {
    color: var(--text-primary);
    font-size: 12.5px;
  }
  .result-body {
    white-space: pre-wrap;
    font-size: 13px;
    line-height: 1.55;
    color: var(--text-primary);
    max-height: 220px;
    overflow-y: auto;
  }
  .result-note {
    margin: 0;
    font-size: 11px;
    color: var(--text-muted);
    line-height: 1.45;
  }
  .result-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
    border-top: 1px solid var(--border-subtle);
    padding-top: 8px;
  }
  .append-group {
    display: inline-flex;
    gap: 5px;
    align-items: center;
  }
  .append-group select {
    padding: 4px 7px;
    border-radius: var(--r-pill);
    border: 1px solid var(--border-subtle);
    background: var(--surface-input);
    color: var(--text-primary);
    font-size: 11px;
    max-width: 150px;
  }
  .mini-btn {
    padding: 5px 10px;
    border-radius: var(--r-pill);
    border: 1px solid var(--border-subtle);
    background: var(--surface-input);
    font-size: 11.5px;
    color: var(--text-secondary);
  }
  .mini-btn:hover {
    color: var(--text-primary);
    background: var(--surface-hover);
  }
  .mini-btn.primary {
    background: var(--accent-soft);
    color: var(--accent-text);
    border-color: color-mix(in oklch, var(--accent) 42%, transparent);
  }
  .confirm-box {
    padding: 10px 12px;
    border-radius: var(--r-md);
    background: var(--surface-input);
    border: 1px solid var(--border-strong);
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .confirm-box p {
    margin: 0;
    font-size: 12px;
    color: var(--text-primary);
    line-height: 1.45;
  }
  .confirm-actions {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
  }

  .modal-foot {
    display: flex;
    justify-content: space-between;
    gap: 10px;
    flex-wrap: wrap;
    font-size: 11px;
    color: var(--text-muted);
    border-top: 1px solid var(--border-subtle);
    padding-top: 10px;
  }

  @media (max-width: 640px) {
    .task-grid {
      grid-template-columns: 1fr;
    }
    .key-row {
      flex-direction: column;
      align-items: stretch;
    }
  }
</style>
