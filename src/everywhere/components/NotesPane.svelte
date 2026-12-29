<script lang="ts">
  import { formatLongDate } from '../format';
  import { everywhere } from '../store.svelte';

  let selectedId = $state('');
  let query = $state('');
  let removeArmed = $state(false);

  const sorted = $derived(
    [...everywhere.notes].sort(
      (a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt
    )
  );
  const filtered = $derived.by(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sorted;
    return sorted.filter((note) => `${note.title}\n${note.content}`.toLowerCase().includes(q));
  });
  const selected = $derived(
    filtered.find((note) => note.id === selectedId) ?? filtered[0] ?? null
  );

  function createNote(): void {
    query = '';
    removeArmed = false;
    selectedId = everywhere.addNote();
  }

  function selectNote(id: string): void {
    selectedId = id;
    removeArmed = false;
  }

  function removeNote(id: string): void {
    if (!removeArmed) {
      removeArmed = true;
      return;
    }
    removeArmed = false;
    everywhere.deleteNote(id);
  }

  function snippet(content: string): string {
    const clean = content
      .replace(/[#>*_`\-[\]]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!clean) return 'Empty note';
    return clean.length > 90 ? `${clean.slice(0, 89)}…` : clean;
  }
</script>

<section class="ev-panel" aria-labelledby="ev-notes-title">
  <div class="ev-panel-head">
    <div>
      <h2 id="ev-notes-title" class="ev-panel-title">Notes</h2>
      <p class="ev-panel-sub">Plain local notes for plans, checklists, and captured thoughts.</p>
    </div>
    {#if everywhere.notes.length > 0}
      <button type="button" class="ev-btn ev-btn-primary" onclick={createNote}>New note</button>
    {/if}
  </div>

  {#if everywhere.notes.length === 0}
    <div class="ev-card ev-empty">
      <p class="ev-empty-title">No notes yet</p>
      <p class="ev-empty-text">
        Write a note here, or convert a captured task or thought from Quick Capture into a note.
        Import a Cove backup to bring notes over from the extension.
      </p>
      <div class="ev-empty-actions">
        <button type="button" class="ev-btn ev-btn-primary" onclick={createNote}>New note</button>
      </div>
    </div>
  {:else}
    <div class="ev-notes-grid">
      <section class="ev-card ev-list-pane" aria-label="Notes list">
        <div class="ev-field">
          <label class="ev-field-label" for="ev-notes-search">Search notes</label>
          <input
            id="ev-notes-search"
            class="ev-input"
            type="search"
            placeholder="Filter by title or text…"
            bind:value={query}
          />
        </div>
        {#if filtered.length === 0}
          <p class="ev-empty-inline">No notes match that search.</p>
        {:else}
          <ul class="ev-note-list">
            {#each filtered as note (note.id)}
              <li>
                <button
                  type="button"
                  class="ev-note-row"
                  class:selected={selected?.id === note.id}
                  aria-current={selected?.id === note.id ? 'true' : undefined}
                  onclick={() => selectNote(note.id)}
                >
                  <span class="ev-rl-row-top">
                    <span class="ev-rl-row-title">{note.title}</span>
                    {#if note.pinned}
                      <span class="ev-pill ev-pill-offline">Pinned</span>
                    {/if}
                  </span>
                  <span class="ev-rl-row-meta">{snippet(note.content)}</span>
                  <span class="ev-rl-row-meta">{formatLongDate(note.updatedAt)}</span>
                </button>
              </li>
            {/each}
          </ul>
        {/if}
      </section>

      {#if selected}
        {#key selected.id}
          <section class="ev-card ev-note-editor" aria-label="Note editor">
            <div class="ev-note-editor-head">
              <div class="ev-field ev-field-grow">
                <label class="ev-field-label" for="ev-note-title">Note title</label>
                <input
                  id="ev-note-title"
                  class="ev-input ev-input-title"
                  maxlength="160"
                  value={selected.title}
                  oninput={(event) =>
                    everywhere.updateNote(selected.id, { title: event.currentTarget.value })}
                />
              </div>
              <button
                type="button"
                class="ev-btn ev-btn-sm"
                onclick={() => everywhere.toggleNotePin(selected.id)}
              >
                {selected.pinned ? 'Unpin' : 'Pin'}
              </button>
              <button
                type="button"
                class="ev-btn ev-btn-sm ev-btn-danger"
                class:armed={removeArmed}
                onclick={() => removeNote(selected.id)}
              >
                {removeArmed ? 'Confirm delete' : 'Delete'}
              </button>
              {#if removeArmed}
                <button
                  type="button"
                  class="ev-btn ev-btn-sm ev-btn-ghost"
                  onclick={() => (removeArmed = false)}
                >
                  Cancel
                </button>
              {/if}
            </div>
            <label class="ev-field-label" for="ev-note-content">Note content</label>
            <textarea
              id="ev-note-content"
              class="ev-textarea ev-note-textarea"
              maxlength="100000"
              placeholder="Write it down…"
              value={selected.content}
              oninput={(event) =>
                everywhere.updateNote(selected.id, { content: event.currentTarget.value })}
            ></textarea>
            <p class="ev-note-foot">
              Saved on this device · Updated {formatLongDate(selected.updatedAt)}
            </p>
          </section>
        {/key}
      {/if}
    </div>
  {/if}
</section>
