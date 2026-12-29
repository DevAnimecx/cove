<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { capturePreviousFocus, downloadTextFile, printHtmlDocument, trapDialogTab } from '../../lib/dialog';
  import {
    allLibraryTags,
    buildArticleExportHtml,
    buildLibraryEntries,
    normalizeLibraryTag,
    searchLibrary,
    type LibraryEntry
  } from '../../lib/library';
  import { listCachedArticles } from '../../lib/news-cache';
  import { cove } from '../../lib/state.svelte';
  import Icon from './Icon.svelte';

  let dialogEl = $state<HTMLDivElement | null>(null);
  let headingEl = $state<HTMLHeadingElement | null>(null);
  let query = $state('');
  let activeTag = $state<string | null>(null);
  let unreadOnly = $state(false);
  let cachedInputs = $state<Parameters<typeof buildLibraryEntries>[1]>([]);
  let cacheLoading = $state(true);
  let tagDraft = $state<Record<string, string>>({});
  let pendingRemoveId = $state<string | null>(null);

  const entries = $derived(buildLibraryEntries(cove.readLater, cachedInputs || []));
  const allTags = $derived(allLibraryTags(entries));
  const results = $derived(
    searchLibrary(entries, query, { tag: activeTag ?? undefined, unreadOnly })
  );
  const offlineCount = $derived(entries.filter((entry) => entry.hasOfflineCopy).length);

  onMount(() => {
    const restore = capturePreviousFocus();
    void tick().then(() => headingEl?.focus());
    void (async () => {
      try {
        const cached = await listCachedArticles();
        cachedInputs = cached
          .filter((article) => article.sourceUrl)
          .map((article) => ({
            url: article.sourceUrl,
            title: article.title,
            publisher: article.publisher,
            domain: article.domain,
            contentHtml: article.contentHtml,
            readingTimeMin: article.readingTimeMin
          }));
      } finally {
        cacheLoading = false;
      }
    })();
    return restore;
  });

  function close() {
    cove.libraryOpen = false;
  }

  function entryItem(entry: LibraryEntry) {
    return entry.readLaterId
      ? cove.readLater.find((item) => item.id === entry.readLaterId) || null
      : null;
  }

  function openEntry(entry: LibraryEntry) {
    const item = entryItem(entry);
    if (item) {
      void cove.openArticleInReader(item);
    } else {
      cove.openSavedInCoveNews({
        id: entry.id,
        url: entry.url,
        title: entry.title,
        domain: entry.domain,
        siteName: entry.domain,
        description: '',
        contentHtml: entry.html,
        readingTimeMin: entry.readingTimeMin,
        addedAt: entry.addedAt,
        read: false
      });
    }
    cove.libraryOpen = false;
  }

  function exportHtml(entry: LibraryEntry): string {
    return buildArticleExportHtml({
      title: entry.title,
      siteName: entry.domain,
      url: entry.url,
      publishedAt: entry.addedAt,
      contentHtml: entry.html || `<p>${entry.text || 'No offline article text was stored.'}</p>`
    });
  }

  function exportEntry(entry: LibraryEntry) {
    const slug =
      entry.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 48) || 'article';
    downloadTextFile(`cove-${slug}.html`, exportHtml(entry), 'text/html');
    cove.notify(`Exported "${entry.title.slice(0, 36)}" as a standalone HTML file.`);
  }

  function printEntry(entry: LibraryEntry) {
    printHtmlDocument(exportHtml(entry));
  }

  async function saveEntry(entry: LibraryEntry) {
    if (entry.readLaterId) return;
    await cove.addReadLater(entry.url, entry.title);
    cove.notify('Saved to Read Later — add tags on its card.');
  }

  async function removeEntry(entry: LibraryEntry) {
    if (!entry.readLaterId) return;
    await cove.removeReadLater(entry.readLaterId);
    pendingRemoveId = null;
    cove.notify('Removed from Read Later queue.');
  }

  async function toggleRead(entry: LibraryEntry) {
    if (entry.readLaterId) await cove.toggleReadLaterReadState(entry.readLaterId);
  }

  async function addTag(entry: LibraryEntry) {
    if (!entry.readLaterId) return;
    const raw = tagDraft[entry.id] || '';
    const tag = normalizeLibraryTag(raw);
    if (!tag) return;
    tagDraft[entry.id] = '';
    if (entry.tags.includes(tag)) return;
    await cove.updateReadLaterTags(entry.readLaterId, [...entry.tags, tag]);
  }

  async function removeTag(entry: LibraryEntry, tag: string) {
    if (!entry.readLaterId) return;
    await cove.updateReadLaterTags(
      entry.readLaterId,
      entry.tags.filter((item) => item !== tag)
    );
  }

  function fmtDate(ts: number): string {
    return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  }
</script>

{#if cove.libraryOpen}
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="modal-backdrop" onclick={close}>
    <div
      class="modal-card"
      bind:this={dialogEl}
      role="dialog"
      aria-modal="true"
      aria-labelledby="library-title"
      tabindex="-1"
      onkeydown={(e) => trapDialogTab(e, dialogEl)}
      onclick={(e) => e.stopPropagation()}
    >
      <div class="modal-head">
        <div>
          <h2 id="library-title" bind:this={headingEl} tabindex="-1">Library</h2>
          <p>
            Search your saved Read Later queue and every article Cove has cached locally. Tags,
            notes, and exports never leave this browser.
          </p>
        </div>
        <button type="button" class="close-btn" onclick={close} aria-label="Close Library">
          <Icon name="x" size={16} />
        </button>
      </div>

      <div class="search-row">
        <label class="search-box">
          <Icon name="search" size={15} />
          <input
            type="text"
            bind:value={query}
            placeholder="Search titles, domains, notes, tags, and stored article text…"
            aria-label="Search Library"
          />
          {#if query}
            <button type="button" class="clear-btn" onclick={() => (query = '')} aria-label="Clear search">
              ×
            </button>
          {/if}
        </label>
        <label class="unread-toggle">
          <input type="checkbox" bind:checked={unreadOnly} />
          <span>Unread only</span>
        </label>
      </div>

      <div class="filter-row" aria-label="Filter by tag">
        <button
          type="button"
          class="tag-chip"
          class:active={activeTag === null}
          aria-pressed={activeTag === null}
          onclick={() => (activeTag = null)}
        >
          All
        </button>
        {#each allTags as tag (tag)}
          <button
            type="button"
            class="tag-chip"
            class:active={activeTag === tag}
            aria-pressed={activeTag === tag}
            onclick={() => (activeTag = activeTag === tag ? null : tag)}
          >
            #{tag}
          </button>
        {/each}
        <span class="result-count">
          {results.length} of {entries.length} · {offlineCount} offline {cacheLoading ? '· scanning cache…' : ''}
        </span>
      </div>

      <div class="library-list">
        {#if results.length === 0}
          <p class="empty-note">
            {#if entries.length === 0}
              Nothing in your Library yet. Save an article to Read Later or open a story in Cove
              News, and it will appear here with its offline text.
            {:else}
              No local entries match this search and filter. Try a shorter word or clear the tag
              filter.
            {/if}
          </p>
        {:else}
          {#each results as { entry, snippet } (entry.id)}
            <article class="lib-card">
              <div class="lib-top">
                <div class="lib-title-wrap">
                  <div class="lib-meta">
                    <span class="source-pill">{entry.readLaterId ? 'Read Later' : 'Cached article'}</span>
                    <span>{entry.domain}</span>
                    <span>·</span>
                    <span>{fmtDate(entry.addedAt)}</span>
                    {#if entry.readingTimeMin}
                      <span>· {entry.readingTimeMin} min</span>
                    {/if}
                    {#if entry.hasOfflineCopy}
                      <span class="offline-pill">Offline copy</span>
                    {/if}
                    {#if entry.readLaterId}
                      <span>{entry.read ? 'Read' : 'Unread'}</span>
                    {/if}
                  </div>
                  <h3>{entry.title}</h3>
                </div>
                <div class="lib-actions">
                  <button type="button" class="mini-btn primary" onclick={() => openEntry(entry)}>
                    Open
                  </button>
                  {#if !entry.readLaterId}
                    <button type="button" class="mini-btn" onclick={() => void saveEntry(entry)}>
                      Save
                    </button>
                  {:else}
                    <button
                      type="button"
                      class="mini-btn"
                      onclick={() => void toggleRead(entry)}
                    >
                      {entry.read ? 'Mark unread' : 'Mark read'}
                    </button>
                  {/if}
                  <button
                    type="button"
                    class="mini-btn"
                    onclick={() => exportEntry(entry)}
                    title="Download a standalone, printable HTML file"
                  >
                    Export
                  </button>
                  <button
                    type="button"
                    class="mini-btn"
                    onclick={() => printEntry(entry)}
                    title="Print a clean copy of this article"
                    aria-label={`Print ${entry.title}`}
                  >
                    Print
                  </button>
                  {#if entry.readLaterId}
                    {#if pendingRemoveId === entry.id}
                      <button
                        type="button"
                        class="mini-btn danger"
                        onclick={() => void removeEntry(entry)}
                      >
                        Confirm remove
                      </button>
                      <button type="button" class="mini-btn" onclick={() => (pendingRemoveId = null)}>
                        Cancel
                      </button>
                    {:else}
                      <button
                        type="button"
                        class="mini-btn danger"
                        onclick={() => (pendingRemoveId = entry.id)}
                        aria-label={`Remove ${entry.title} from Read Later`}
                      >
                        Remove
                      </button>
                    {/if}
                  {/if}
                </div>
              </div>

              {#if snippet}
                <p class="lib-snippet">{snippet}</p>
              {/if}

              {#if entry.readLaterId}
                <div class="tag-row">
                  {#each entry.tags as tag (tag)}
                    <span class="tag-pill">
                      #{tag}
                      <button
                        type="button"
                        onclick={() => void removeTag(entry, tag)}
                        aria-label={`Remove tag ${tag} from ${entry.title}`}
                      >
                        ×
                      </button>
                    </span>
                  {/each}
                  <form
                    class="tag-form"
                    onsubmit={(e) => {
                      e.preventDefault();
                      void addTag(entry);
                    }}
                  >
                    <input
                      type="text"
                      maxlength="40"
                      placeholder="Add tag…"
                      aria-label={`Add tag to ${entry.title}`}
                      value={tagDraft[entry.id] || ''}
                      oninput={(e) => (tagDraft[entry.id] = e.currentTarget.value)}
                    />
                    <button type="submit" class="mini-btn">Tag</button>
                  </form>
                </div>
              {:else}
                <p class="cache-hint">Cached from Cove News — save it to Read Later to add tags and keep it in your queue.</p>
              {/if}
            </article>
          {/each}
        {/if}
      </div>

      <div class="modal-foot">
        <span>Read Later lives in IndexedDB; cached article text never syncs</span>
        <span>Search and export run entirely on this device</span>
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
    max-width: 820px;
    max-height: 88vh;
    border-radius: var(--r-xl);
    background: var(--surface-overlay);
    backdrop-filter: var(--glass-blur-heavy);
    border: 1px solid var(--border-strong);
    box-shadow: var(--shadow-elevated);
    padding: 22px 24px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-height: 0;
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

  .search-row {
    display: flex;
    gap: 10px;
    align-items: center;
  }
  .search-box {
    flex: 1;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 12px;
    border-radius: var(--r-pill);
    background: var(--surface-input);
    border: 1px solid var(--border-subtle);
    color: var(--text-muted);
  }
  .search-box:focus-within {
    border-color: var(--accent);
  }
  .search-box input {
    flex: 1;
    min-width: 0;
    background: transparent;
    border: 0;
    outline: none;
    color: var(--text-primary);
    font-size: 13px;
  }
  .clear-btn {
    font-size: 15px;
    color: var(--text-muted);
    padding: 0 4px;
  }
  .unread-toggle {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    color: var(--text-secondary);
    white-space: nowrap;
  }

  .filter-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }
  .tag-chip {
    padding: 3px 10px;
    border-radius: var(--r-pill);
    font-size: 11px;
    border: 1px solid var(--border-subtle);
    background: var(--surface-row);
    color: var(--text-secondary);
  }
  .tag-chip.active {
    background: var(--accent-soft);
    color: var(--accent-text);
    border-color: color-mix(in oklch, var(--accent) 42%, transparent);
  }
  .result-count {
    margin-left: auto;
    font-size: 11px;
    color: var(--text-muted);
  }

  .library-list {
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 9px;
    min-height: 0;
    padding-right: 2px;
  }
  .empty-note {
    margin: 0;
    padding: 16px;
    border-radius: var(--r-md);
    border: 1px dashed var(--border-strong);
    font-size: 12.5px;
    color: var(--text-secondary);
    line-height: 1.5;
  }
  .lib-card {
    padding: 11px 12px;
    border-radius: var(--r-md);
    background: var(--surface-row);
    border: 1px solid var(--border-subtle);
    display: flex;
    flex-direction: column;
    gap: 7px;
  }
  .lib-top {
    display: flex;
    justify-content: space-between;
    gap: 10px;
    flex-wrap: wrap;
    align-items: flex-start;
  }
  .lib-title-wrap {
    min-width: 200px;
    flex: 1;
  }
  .lib-meta {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 5px;
    font-size: 10.5px;
    color: var(--text-muted);
  }
  .source-pill,
  .offline-pill {
    padding: 1px 7px;
    border-radius: var(--r-pill);
    background: var(--surface-input);
    border: 1px solid var(--border-subtle);
    font-weight: 560;
  }
  .offline-pill {
    color: var(--status-ok, #7fe0b0);
  }
  h3 {
    margin: 4px 0 0;
    font-size: 14px;
    font-weight: 600;
    color: var(--text-primary);
    line-height: 1.3;
  }
  .lib-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
    justify-content: flex-end;
  }
  .mini-btn {
    padding: 4px 9px;
    border-radius: var(--r-pill);
    border: 1px solid var(--border-subtle);
    background: var(--surface-input);
    font-size: 11px;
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
  .mini-btn.danger {
    color: var(--status-danger, #ff8b8b);
  }
  .lib-snippet {
    margin: 0;
    font-size: 12px;
    line-height: 1.5;
    color: var(--text-secondary);
  }
  .tag-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 5px;
  }
  .tag-pill {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    padding: 2px 4px 2px 8px;
    border-radius: var(--r-pill);
    background: var(--accent-soft);
    color: var(--accent-text);
    font-size: 10.5px;
  }
  .tag-pill button {
    font-size: 12px;
    line-height: 1;
    padding: 0 2px;
    color: inherit;
  }
  .tag-form {
    display: inline-flex;
    gap: 4px;
    align-items: center;
  }
  .tag-form input {
    width: 92px;
    padding: 3px 8px;
    border-radius: var(--r-pill);
    border: 1px solid var(--border-subtle);
    background: var(--surface-input);
    color: var(--text-primary);
    font-size: 11px;
  }
  .cache-hint {
    margin: 0;
    font-size: 11px;
    color: var(--text-muted);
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
    .search-row {
      flex-direction: column;
      align-items: stretch;
    }
    .result-count {
      margin-left: 0;
      width: 100%;
    }
  }
</style>
