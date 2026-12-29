<script lang="ts">
  import { allLibraryTags, buildLibraryEntries, searchLibrary } from '../../lib/library';
  import { formatShortDate } from '../format';
  import { everywhere } from '../store.svelte';
  import ReadLaterReader from './ReadLaterReader.svelte';

  let {
    onOpenCapture,
    onOpenContinuity
  }: { onOpenCapture: () => void; onOpenContinuity: () => void } = $props();

  let query = $state('');
  let activeTag = $state('');
  let unreadOnly = $state(false);
  let selectedId = $state('');

  const entries = $derived(buildLibraryEntries(everywhere.readLater, []));
  const tags = $derived(allLibraryTags(entries));
  const results = $derived(
    searchLibrary(entries, query, { tag: activeTag || undefined, unreadOnly })
  );
  const selectedEntry = $derived(
    results.find((row) => row.entry.id === selectedId)?.entry ?? results[0]?.entry ?? null
  );
  const selectedItem = $derived(
    selectedEntry?.readLaterId
      ? everywhere.readLater.find((item) => item.id === selectedEntry.readLaterId) ?? null
      : null
  );
  const unreadCount = $derived(everywhere.readLater.filter((item) => !item.read).length);
</script>

<section class="ev-panel" aria-labelledby="ev-read-title">
  <div class="ev-panel-head">
    <div>
      <h2 id="ev-read-title" class="ev-panel-title">Read Later</h2>
      <p class="ev-panel-sub">
        Saved reading, offline copies, tags, and notes — kept on this device.
      </p>
    </div>
    {#if entries.length > 0}
      <span class="ev-count-chip">{entries.length} saved · {unreadCount} unread</span>
    {/if}
  </div>

  {#if entries.length === 0}
    <div class="ev-card ev-empty">
      <p class="ev-empty-title">Nothing saved yet</p>
      <p class="ev-empty-text">
        Paste a link into Quick Capture and send it here, or import a Cove backup from the
        browser extension to bring your Read Later list along.
      </p>
      <div class="ev-empty-actions">
        <button type="button" class="ev-btn ev-btn-primary" onclick={onOpenCapture}>
          Open Quick Capture
        </button>
        <button type="button" class="ev-btn" onclick={onOpenContinuity}>
          Import a backup
        </button>
      </div>
    </div>
  {:else}
    <div class="ev-toolbar">
      <div class="ev-field ev-field-grow">
        <label class="ev-field-label" for="ev-read-search">Search saved reading</label>
        <input
          id="ev-read-search"
          class="ev-input"
          type="search"
          placeholder="Title, domain, tag, note, or saved text…"
          bind:value={query}
        />
      </div>
      <button
        type="button"
        class="ev-filter-toggle"
        aria-pressed={unreadOnly}
        onclick={() => (unreadOnly = !unreadOnly)}
      >
        Unread only
      </button>
    </div>

    {#if tags.length > 0}
      <div class="ev-chip-row" role="group" aria-label="Filter by tag">
        <button
          type="button"
          class="ev-chip"
          aria-pressed={activeTag === ''}
          onclick={() => (activeTag = '')}
        >
          All tags
        </button>
        {#each tags as tag (tag)}
          <button
            type="button"
            class="ev-chip"
            aria-pressed={activeTag === tag}
            onclick={() => (activeTag = activeTag === tag ? '' : tag)}
          >
            #{tag}
          </button>
        {/each}
      </div>
    {/if}

    <div class="ev-read-grid">
      <section class="ev-card ev-list-pane" aria-label="Saved reading list">
        <p class="ev-list-count">
          Showing {results.length} of {entries.length}
        </p>
        {#if results.length === 0}
          <p class="ev-empty-inline">
            No saved reading matches these filters. Try a different search or clear a tag.
          </p>
        {:else}
          <ul class="ev-rl-list">
            {#each results as row (row.entry.id)}
              {@const entry = row.entry}
              <li>
                <button
                  type="button"
                  class="ev-rl-row"
                  class:selected={selectedEntry?.id === entry.id}
                  aria-current={selectedEntry?.id === entry.id ? 'true' : undefined}
                  onclick={() => (selectedId = entry.id)}
                >
                  <span class="ev-rl-row-top">
                    <span class="ev-rl-row-title">{entry.title}</span>
                    {#if !entry.read}
                      <span class="ev-dot ev-dot-accent" aria-hidden="true"></span>
                      <span class="ev-sr-only">Unread</span>
                    {/if}
                  </span>
                  <span class="ev-rl-row-meta">
                    {entry.domain}{#if entry.readingTimeMin}&nbsp;·&nbsp;{entry.readingTimeMin} min{/if}&nbsp;·&nbsp;{formatShortDate(entry.addedAt)}{#if entry.hasOfflineCopy}&nbsp;·&nbsp;Offline{/if}
                  </span>
                  {#if entry.tags.length > 0}
                    <span class="ev-rl-row-tags">
                      {#each entry.tags as tag (tag)}
                        <span class="ev-mini-tag">{tag}</span>
                      {/each}
                    </span>
                  {/if}
                </button>
              </li>
            {/each}
          </ul>
        {/if}
      </section>

      {#if selectedEntry && selectedItem}
        {#key selectedEntry.id}
          <ReadLaterReader entry={selectedEntry} item={selectedItem} />
        {/key}
      {/if}
    </div>
  {/if}
</section>
