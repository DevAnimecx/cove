<script lang="ts">
  import { buildArticleExportHtml, type LibraryEntry } from '../../lib/library';
  import type { ReadLaterItem } from '../../lib/types';
  import SafeHtml from '../../newtab/components/SafeHtml.svelte';
  import { formatLongDate, safeSlug } from '../format';
  import { everywhere } from '../store.svelte';

  let { entry, item }: { entry: LibraryEntry; item: ReadLaterItem } = $props();

  let removeArmed = $state(false);
  let tagDraft = $state('');

  const reader = $derived(everywhere.settings.reader);

  function exportHtml(): void {
    const html = buildArticleExportHtml({
      title: entry.title,
      siteName: entry.domain,
      url: entry.url,
      contentHtml: entry.html
    });
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `cove-article-${safeSlug(entry.title, 'article')}.html`;
    anchor.click();
    URL.revokeObjectURL(url);
    everywhere.showToast('Exported article HTML.');
  }

  function removeItem(): void {
    if (!removeArmed) {
      removeArmed = true;
      return;
    }
    removeArmed = false;
    everywhere.removeReadLater(item.id);
  }

  function addTag(event: SubmitEvent): void {
    event.preventDefault();
    everywhere.addReadLaterTag(item.id, tagDraft);
    tagDraft = '';
  }
</script>

<article class="ev-card ev-reader" aria-label="Reader">
  <header class="ev-reader-head">
    <div class="ev-reader-top">
      <span class="ev-meta">
        {entry.domain}{#if entry.readingTimeMin}&nbsp;·&nbsp;{entry.readingTimeMin} min read{/if}&nbsp;·&nbsp;saved {formatLongDate(entry.addedAt)}
      </span>
      <div class="ev-badge-row">
        <span class="ev-pill" class:ev-pill-unread={!item.read}>{item.read ? 'Read' : 'Unread'}</span>
        {#if entry.hasOfflineCopy}
          <span class="ev-pill ev-pill-offline">Offline copy</span>
        {/if}
      </div>
    </div>
    <h3 class="ev-reader-title">{entry.title}</h3>
    <div class="ev-reader-actions">
      <button
        type="button"
        class="ev-btn ev-btn-primary"
        onclick={() => everywhere.toggleReadLaterRead(item.id)}
      >
        {item.read ? 'Mark unread' : 'Mark as read'}
      </button>
      <a class="ev-btn" href={entry.url} target="_blank" rel="noopener noreferrer">Open original ↗</a>
      <button type="button" class="ev-btn" onclick={exportHtml}>Export HTML</button>
      <button type="button" class="ev-btn" onclick={() => window.print()}>Print</button>
      <button
        type="button"
        class="ev-btn ev-btn-danger"
        class:armed={removeArmed}
        onclick={removeItem}
      >
        {removeArmed ? 'Confirm remove' : 'Remove'}
      </button>
      {#if removeArmed}
        <button type="button" class="ev-btn ev-btn-ghost" onclick={() => (removeArmed = false)}>
          Cancel
        </button>
      {/if}
    </div>
  </header>

  <div class="ev-type-bar" role="group" aria-label="Reader typography">
    <div class="ev-type-group" role="group" aria-label="Reader typeface">
      <span class="ev-type-label">Type</span>
      <button
        type="button"
        class="ev-seg"
        aria-pressed={reader.fontMode === 'serif'}
        onclick={() => everywhere.updateReaderSettings({ fontMode: 'serif' })}
      >
        Serif
      </button>
      <button
        type="button"
        class="ev-seg"
        aria-pressed={reader.fontMode === 'sans'}
        onclick={() => everywhere.updateReaderSettings({ fontMode: 'sans' })}
      >
        Sans
      </button>
    </div>
    <div class="ev-type-group" role="group" aria-label="Text size">
      <span class="ev-type-label">Size</span>
      <button
        type="button"
        class="ev-seg"
        aria-pressed={reader.fontScale === 'sm'}
        onclick={() => everywhere.updateReaderSettings({ fontScale: 'sm' })}
      >
        Small
      </button>
      <button
        type="button"
        class="ev-seg"
        aria-pressed={reader.fontScale === 'md'}
        onclick={() => everywhere.updateReaderSettings({ fontScale: 'md' })}
      >
        Medium
      </button>
      <button
        type="button"
        class="ev-seg"
        aria-pressed={reader.fontScale === 'lg'}
        onclick={() => everywhere.updateReaderSettings({ fontScale: 'lg' })}
      >
        Large
      </button>
    </div>
    <div class="ev-type-group" role="group" aria-label="Paper tone">
      <span class="ev-type-label">Tone</span>
      <button
        type="button"
        class="ev-seg"
        aria-pressed={reader.paperTone === 'glass'}
        onclick={() => everywhere.updateReaderSettings({ paperTone: 'glass' })}
      >
        Glass
      </button>
      <button
        type="button"
        class="ev-seg"
        aria-pressed={reader.paperTone === 'paper'}
        onclick={() => everywhere.updateReaderSettings({ paperTone: 'paper' })}
      >
        Paper
      </button>
      <button
        type="button"
        class="ev-seg"
        aria-pressed={reader.paperTone === 'night'}
        onclick={() => everywhere.updateReaderSettings({ paperTone: 'night' })}
      >
        Night
      </button>
    </div>
  </div>

  <div class="ev-reader-surface tone-{reader.paperTone} font-{reader.fontMode} size-{reader.fontScale}">
    {#if entry.hasOfflineCopy && entry.html}
      <SafeHtml html={entry.html} class="ev-reader-body" />
    {:else}
      <p class="ev-reader-body ev-reader-summary">
        {entry.text || 'No offline copy was stored for this item. Open the original to read it online.'}
      </p>
    {/if}
  </div>

  <div class="ev-reader-notes">
    <label class="ev-field-label" for="ev-rl-note">Personal note</label>
    <textarea
      id="ev-rl-note"
      class="ev-textarea"
      rows="2"
      maxlength="2000"
      placeholder="Why did you save this?"
      value={item.note || ''}
      oninput={(event) => everywhere.updateReadLaterNote(item.id, event.currentTarget.value)}
    ></textarea>

    <div class="ev-tag-editor">
      <span class="ev-field-label">Tags</span>
      <div class="ev-tag-list">
        {#each item.tags || [] as tag (tag)}
          <span class="ev-tag">
            {tag}
            <button
              type="button"
              aria-label={`Remove tag ${tag}`}
              onclick={() => everywhere.removeReadLaterTag(item.id, tag)}
            >
              ×
            </button>
          </span>
        {/each}
        {#if !(item.tags && item.tags.length)}
          <span class="ev-muted-small">No tags yet</span>
        {/if}
      </div>
      <form class="ev-tag-form" onsubmit={addTag}>
        <input
          class="ev-input ev-input-sm"
          aria-label="Add tag"
          placeholder="Add a tag…"
          maxlength="40"
          bind:value={tagDraft}
        />
        <button type="submit" class="ev-btn ev-btn-sm">Add tag</button>
      </form>
    </div>
  </div>
</article>
