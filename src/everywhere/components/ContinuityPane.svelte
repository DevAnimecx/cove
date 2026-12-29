<script lang="ts">
  import { everywhere } from '../store.svelte';

  let fileInput: HTMLInputElement | undefined = $state();
  let eraseArmed = $state(false);

  function exportBackup(): void {
    const json = everywhere.exportJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `cove-everywhere-backup-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    everywhere.showToast('Exported Cove backup JSON.');
  }

  async function chooseFile(event: Event): Promise<void> {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const text = await file.text();
    everywhere.previewImport(text, file.name || 'backup');
    input.value = '';
  }

  async function confirmImport(): Promise<void> {
    await everywhere.confirmImport();
  }

  async function confirmErase(): Promise<void> {
    if (!eraseArmed) {
      eraseArmed = true;
      return;
    }
    eraseArmed = false;
    await everywhere.clearAll();
  }

  function cancelPending(): void {
    everywhere.cancelImport();
    if (fileInput) fileInput.value = '';
  }
</script>

<section class="ev-panel" aria-labelledby="ev-continuity-title">
  <div class="ev-panel-head">
    <div>
      <h2 id="ev-continuity-title" class="ev-panel-title">Continuity</h2>
      <p class="ev-panel-sub">
        Move reading, notes, and captures between the Cove browser extension and this companion
        with an explicit JSON backup file.
      </p>
    </div>
  </div>

  <div class="ev-stats">
    <div class="ev-card ev-stat">
      <span class="ev-stat-num">{everywhere.readLater.length}</span>
      <span class="ev-stat-label">Read Later items</span>
    </div>
    <div class="ev-card ev-stat">
      <span class="ev-stat-num">{everywhere.notes.length}</span>
      <span class="ev-stat-label">Notes</span>
    </div>
    <div class="ev-card ev-stat">
      <span class="ev-stat-num">{everywhere.captures.length}</span>
      <span class="ev-stat-label">Captures in inbox</span>
    </div>
  </div>

  <div class="ev-continuity-grid">
    <section class="ev-card ev-transfer-card" aria-labelledby="ev-export-title">
      <h3 id="ev-export-title" class="ev-sub-title">Export from Everywhere</h3>
      <p class="ev-card-text">
        Downloads one <code>CoveFullExport</code> JSON file with your Read Later items, notes,
        captures, and preferences. Import that file in the extension under Settings → Data to
        carry your work back.
      </p>
      <div class="ev-empty-actions">
        <button type="button" class="ev-btn ev-btn-primary" onclick={exportBackup}>
          Export Cove backup
        </button>
      </div>
    </section>

    <section class="ev-card ev-transfer-card" aria-labelledby="ev-import-title">
      <h3 id="ev-import-title" class="ev-sub-title">Import from the extension</h3>
      <p class="ev-card-text">
        In the extension, open Settings → Data → <strong>Export Full Backup (.json)</strong>.
        Choose that file here. You will see what it contains before anything is replaced.
      </p>
      <div class="ev-import-controls">
        <input
          bind:this={fileInput}
          id="ev-import-input"
          class="ev-file-input"
          type="file"
          accept=".json,application/json"
          aria-label="Choose Cove backup file"
          onchange={chooseFile}
        />
        <label for="ev-import-input" class="ev-btn">Choose backup file</label>
        <span class="ev-hint ev-hint-inline">JSON only · up to 25 MB</span>
      </div>

      {#if everywhere.importError}
        <p class="ev-error" role="alert">{everywhere.importError}</p>
      {/if}

      {#if everywhere.pendingImport}
        {@const pending = everywhere.pendingImport}
        <div class="ev-confirm" role="group" aria-label="Confirm import">
          <p class="ev-confirm-title">Replace local Everywhere data with this backup?</p>
          <p class="ev-confirm-text">
            <strong>{pending.sourceName}</strong> contains {pending.counts.readLater} read-later items,
            {pending.counts.notes} notes, {pending.counts.captures} captures, and
            {pending.counts.sessions} tab sessions. Your current Everywhere data will be replaced.
            API keys are never part of a backup.
          </p>
          <div class="ev-empty-actions">
            <button type="button" class="ev-btn ev-btn-primary" onclick={confirmImport}>
              Replace local data
            </button>
            <button type="button" class="ev-btn ev-btn-ghost" onclick={cancelPending}>
              Cancel
            </button>
          </div>
        </div>
      {/if}

      {#if everywhere.lastImportSummary}
        <p class="ev-success" role="status">{everywhere.lastImportSummary}</p>
      {/if}
    </section>
  </div>

  <section class="ev-card ev-privacy-card" aria-labelledby="ev-privacy-title">
    <h3 id="ev-privacy-title" class="ev-sub-title">What stays on this device</h3>
    <ul class="ev-privacy-list">
      <li>
        <strong>No account and no sync server.</strong> Everywhere stores reading, notes, captures, and
        settings in this browser's local storage and IndexedDB. Nothing is uploaded.
      </li>
      <li>
        <strong>No background network calls.</strong> The app shell, fonts, and icons are bundled
        and precached by a local service worker so it opens offline. The only network requests are
        the ones you start by opening an original article link.
      </li>
      <li>
        <strong>No analytics and no engagement tracking.</strong> There are no streaks, reminders, or
        push notifications, and storage can be erased below at any time.
      </li>
      <li>
        <strong>Separate browser storage.</strong> Everywhere cannot read the extension's storage
        directly; the JSON backup above is the deliberate bridge between them.
      </li>
    </ul>
    <div class="ev-erase">
      <div>
        <p class="ev-confirm-title">Erase local Everywhere data</p>
        <p class="ev-card-text">
          Removes Read Later items, offline copies, notes, captures, and Everywhere settings from
          this browser. This cannot be undone.
        </p>
      </div>
      <div class="ev-empty-actions">
        <button
          type="button"
          class="ev-btn ev-btn-danger"
          class:armed={eraseArmed}
          onclick={confirmErase}
        >
          {eraseArmed ? 'Confirm erase' : 'Erase local data'}
        </button>
        {#if eraseArmed}
          <button
            type="button"
            class="ev-btn ev-btn-ghost"
            onclick={() => (eraseArmed = false)}
          >
            Keep my data
          </button>
        {/if}
      </div>
    </div>
  </section>
</section>
