import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

/**
 * Split bundle budgets for Cove 1.0 "Horizon".
 *
 * The old single 170 KB cap let one eager entry hide behind the total. We now
 * measure the first new-tab paint separately from lazy surfaces, while keeping
 * an honest cap on all emitted runtime JS + CSS.
 */
export const BUDGETS_KB = {
  initialNewTab: 140,
  lazySurface: 45,
  everywhereEntry: 45,
  totalRuntime: 320,
  background: 10
};

function gzipKb(file) {
  return gzipSync(readFileSync(file)).byteLength / 1024;
}

function collectClosure(manifest, key, files) {
  const entry = manifest[key];
  if (!entry) return;
  if (entry.file) files.add(entry.file);
  for (const css of entry.css || []) files.add(css);
  for (const imported of entry.imports || []) {
    if (!files.has(imported)) collectClosure(manifest, imported, files);
  }
}

function sumKb(rows) {
  return rows.reduce((sum, row) => sum + row.kb, 0);
}

function walkRuntimeFiles(dir, prefix = '') {
  if (!existsSync(dir)) return [];
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      // The Vite manifest itself is metadata, not runtime code.
      if (entry.name === '.vite') continue;
      out.push(...walkRuntimeFiles(join(dir, entry.name), relative));
    } else if (/\.(js|css)$/.test(entry.name)) {
      out.push(relative);
    }
  }
  return out;
}

/**
 * @param {string} distDir absolute path to dist/
 * @param {string} [everywhereDir] optional absolute path to dist-everywhere/
 */
export function analyzeBundle(distDir, everywhereDir) {
  const manifestPath = join(distDir, '.vite', 'manifest.json');
  if (!existsSync(manifestPath)) {
    throw new Error('dist/.vite/manifest.json is missing. Run `npm run build:app` first.');
  }
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  if (!manifest['index.html']) throw new Error('index.html is missing from the Vite manifest.');

  const initialFiles = new Set();
  collectClosure(manifest, 'index.html', initialFiles);
  const initialRows = [...initialFiles]
    .filter((file) => /\.(js|css)$/.test(file))
    .map((file) => ({ file, kb: gzipKb(join(distDir, file)) }));
  const initial = sumKb(initialRows);

  const lazySurfaces = [];
  for (const [key, entry] of Object.entries(manifest)) {
    if (!entry.isDynamicEntry) continue;
    const files = new Set();
    collectClosure(manifest, key, files);
    for (const file of initialFiles) files.delete(file);
    const rows = [...files]
      .filter((file) => /\.(js|css)$/.test(file))
      .map((file) => ({ file, kb: gzipKb(join(distDir, file)) }));
    lazySurfaces.push({
      name: entry.name || key,
      key,
      kb: sumKb(rows),
      files: rows
    });
  }
  lazySurfaces.sort((a, b) => b.kb - a.kb);

  // Every emitted JS/CSS file is runtime, whether or not Vite linked it to an
  // entry (for example, the background worker and the triage worker).
  const allRows = walkRuntimeFiles(distDir)
    .map((file) => ({
      file,
      kb: gzipKb(join(distDir, file)),
      group: initialFiles.has(file) ? 'initial' : file === 'background.js' ? 'background' : 'lazy'
    }))
    .sort((a, b) => b.kb - a.kb);
  let total = sumKb(allRows);

  const backgroundFile = join(distDir, 'background.js');
  const backgroundKb = existsSync(backgroundFile) ? gzipKb(backgroundFile) : 0;

  // Everywhere PWA companion (optional): its entry closure gets the 45 KB
  // per-surface cap and its runtime JS+CSS counts toward the shared total.
  let everywhereEntryKb = 0;
  let everywhereRows = [];
  let everywhereEntryRows = [];
  if (everywhereDir) {
    const ewManifestPath = join(everywhereDir, '.vite', 'manifest.json');
    if (!existsSync(ewManifestPath)) {
      throw new Error(
        'dist-everywhere/.vite/manifest.json is missing. Run `npm run build:everywhere` first.'
      );
    }
    const ewManifest = JSON.parse(readFileSync(ewManifestPath, 'utf8'));
    if (!ewManifest['index.html']) {
      throw new Error('index.html is missing from the Everywhere Vite manifest.');
    }
    const ewEntryFiles = new Set();
    collectClosure(ewManifest, 'index.html', ewEntryFiles);
    everywhereEntryRows = [...ewEntryFiles]
      .filter((file) => /\.(js|css)$/.test(file))
      .map((file) => ({ file, kb: gzipKb(join(everywhereDir, file)) }))
      .sort((a, b) => b.kb - a.kb);
    everywhereEntryKb = sumKb(everywhereEntryRows);
    everywhereRows = walkRuntimeFiles(everywhereDir)
      .map((file) => ({ file, kb: gzipKb(join(everywhereDir, file)), group: 'everywhere' }))
      .sort((a, b) => b.kb - a.kb);
    total += sumKb(everywhereRows);
  }

  const failures = [];
  if (initial > BUDGETS_KB.initialNewTab) {
    failures.push(
      `Initial new-tab path is ${initial.toFixed(1)} KB (limit ${BUDGETS_KB.initialNewTab} KB)`
    );
  }
  for (const surface of lazySurfaces) {
    if (surface.kb > BUDGETS_KB.lazySurface) {
      failures.push(
        `Lazy surface ${surface.name} is ${surface.kb.toFixed(1)} KB (limit ${BUDGETS_KB.lazySurface} KB)`
      );
    }
  }
  if (everywhereDir && everywhereEntryKb > BUDGETS_KB.everywhereEntry) {
    failures.push(
      `Everywhere entry is ${everywhereEntryKb.toFixed(1)} KB (limit ${BUDGETS_KB.everywhereEntry} KB)`
    );
  }
  if (total > BUDGETS_KB.totalRuntime) {
    failures.push(
      `Total runtime JS+CSS is ${total.toFixed(1)} KB (limit ${BUDGETS_KB.totalRuntime} KB)`
    );
  }
  if (backgroundKb > BUDGETS_KB.background) {
    failures.push(
      `background.js is ${backgroundKb.toFixed(1)} KB (limit ${BUDGETS_KB.background} KB)`
    );
  }

  return {
    initialRows: [...initialRows].sort((a, b) => b.kb - a.kb),
    initialKb: initial,
    lazySurfaces,
    everywhereEntryRows,
    everywhereEntryKb,
    everywhereRows,
    everywhereTotalKb: sumKb(everywhereRows),
    totalKb: total,
    backgroundKb,
    allRows,
    budgets: BUDGETS_KB,
    failures,
    ok: failures.length === 0
  };
}
