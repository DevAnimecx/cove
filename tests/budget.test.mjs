import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';
import { analyzeBundle } from '../scripts/budget-lib.mjs';

function makeFixture(manifest, files) {
  const dir = mkdtempSync(join(tmpdir(), 'cove-budget-'));
  mkdirSync(join(dir, '.vite'), { recursive: true });
  mkdirSync(join(dir, 'assets'), { recursive: true });
  writeFileSync(join(dir, '.vite', 'manifest.json'), JSON.stringify(manifest));
  for (const [name, body] of Object.entries(files)) {
    const target = join(dir, name);
    mkdirSync(join(target, '..'), { recursive: true });
    writeFileSync(target, body);
  }
  return dir;
}

test('budget analysis separates initial closure, lazy surfaces, and total runtime', () => {
  const dir = makeFixture(
    {
      'index.html': {
        file: 'assets/entry.js',
        isEntry: true,
        imports: ['_shared.js'],
        css: ['assets/entry.css']
      },
      '_shared.js': { file: 'assets/shared.js' },
      'src/settings.svelte': {
        file: 'assets/settings.js',
        name: 'settings',
        isDynamicEntry: true,
        imports: ['_shared.js'],
        css: ['assets/settings.css']
      },
      'src/background/index.ts': {
        file: 'background.js',
        isEntry: true,
        imports: ['_shared.js']
      }
    },
    {
      'assets/entry.js': Buffer.from('export const entry = 1;'),
      'assets/entry.css': Buffer.from('.entry { color: red; }'),
      'assets/shared.js': Buffer.from('export const shared = 1;'),
      'assets/settings.js': Buffer.from('export const settings = 1;'),
      'assets/settings.css': Buffer.from('.settings { color: blue; }'),
      'background.js': Buffer.from('console.log("worker");'),
      'assets/unlinked.js': Buffer.from('export const unlinked = 1;')
    }
  );
  try {
    const report = analyzeBundle(dir);
    assert.equal(report.ok, true);
    assert.deepEqual(
      report.initialRows.map((row) => row.file).sort(),
      ['assets/entry.css', 'assets/entry.js', 'assets/shared.js']
    );
    assert.equal(report.lazySurfaces.length, 1);
    assert.equal(report.lazySurfaces[0].name, 'settings');
    assert.deepEqual(
      report.lazySurfaces[0].files.map((row) => row.file).sort(),
      ['assets/settings.css', 'assets/settings.js']
    );
    // Total counts shared/entry/assets once, plus background and unlinked chunk.
    assert.deepEqual(
      report.allRows.map((row) => row.file).sort(),
      [
        'assets/entry.css',
        'assets/entry.js',
        'assets/settings.css',
        'assets/settings.js',
        'assets/shared.js',
        'assets/unlinked.js',
        'background.js'
      ]
    );
    const independentTotal = report.allRows.reduce((sum, row) => sum + row.kb * 1024, 0);
    assert.ok(Math.abs(report.totalKb * 1024 - independentTotal) < 0.01);
    assert.ok(report.totalKb > report.initialKb);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('budget analysis fails when the initial path or a lazy surface exceeds its cap', () => {
  const big = randomBytes(145 * 1024);
  const lazyBig = randomBytes(50 * 1024);
  const dir = makeFixture(
    {
      'index.html': { file: 'assets/entry.js', isEntry: true },
      'src/huge.svelte': { file: 'assets/huge.js', isDynamicEntry: true, name: 'HugeStudio' },
      'src/background/index.ts': { file: 'background.js', isEntry: true }
    },
    {
      'assets/entry.js': big,
      'assets/huge.js': lazyBig,
      'background.js': Buffer.from('console.log("worker");')
    }
  );
  try {
    const report = analyzeBundle(dir);
    assert.equal(report.ok, false);
    assert.ok(report.failures.some((line) => line.includes('Initial new-tab path')));
    assert.ok(report.failures.some((line) => line.includes('Lazy surface HugeStudio')));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('budget analysis rejects a missing manifest', () => {
  assert.throws(() => analyzeBundle(join(tmpdir(), 'cove-budget-does-not-exist')), /manifest\.json is missing/);
});

test('budget analysis accounts for the Everywhere companion entry and total runtime', () => {
  const dir = makeFixture(
    {
      'index.html': { file: 'assets/entry.js', isEntry: true, css: ['assets/entry.css'] },
      'src/background/index.ts': { file: 'background.js', isEntry: true }
    },
    {
      'assets/entry.js': Buffer.from('export const entry = 1;'),
      'assets/entry.css': Buffer.from('.entry { color: red; }'),
      'background.js': Buffer.from('console.log("worker");')
    }
  );
  const everywhereDir = makeFixture(
    {
      'index.html': { file: 'assets/ew.js', isEntry: true, css: ['assets/ew.css'] }
    },
    {
      'assets/ew.js': Buffer.from('export const everywhere = 1;'),
      'assets/ew.css': Buffer.from('.everywhere { color: teal; }'),
      'sw.js': Buffer.from('self.addEventListener("fetch", () => {});')
    }
  );
  try {
    const extensionOnly = analyzeBundle(dir);
    assert.equal(extensionOnly.ok, true);
    assert.equal(extensionOnly.everywhereEntryKb, 0);
    assert.equal(extensionOnly.everywhereTotalKb, 0);

    const report = analyzeBundle(dir, everywhereDir);
    assert.equal(report.ok, true);
    assert.deepEqual(
      report.everywhereEntryRows.map((row) => row.file).sort(),
      ['assets/ew.css', 'assets/ew.js']
    );
    assert.ok(report.everywhereEntryKb > 0);
    // The service worker is runtime code too, so it counts toward the total.
    assert.deepEqual(
      report.everywhereRows.map((row) => row.file).sort(),
      ['assets/ew.css', 'assets/ew.js', 'sw.js']
    );
    assert.ok(report.everywhereTotalKb > report.everywhereEntryKb);
    assert.ok(
      Math.abs(report.totalKb - (extensionOnly.totalKb + report.everywhereTotalKb)) < 0.001
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
    rmSync(everywhereDir, { recursive: true, force: true });
  }
});

test('budget analysis fails when the Everywhere entry exceeds its 45 KB cap', () => {
  const dir = makeFixture(
    {
      'index.html': { file: 'assets/entry.js', isEntry: true },
      'src/background/index.ts': { file: 'background.js', isEntry: true }
    },
    {
      'assets/entry.js': Buffer.from('export const entry = 1;'),
      'background.js': Buffer.from('console.log("worker");')
    }
  );
  const everywhereDir = makeFixture(
    { 'index.html': { file: 'assets/ew.js', isEntry: true } },
    { 'assets/ew.js': randomBytes(50 * 1024) }
  );
  try {
    const report = analyzeBundle(dir, everywhereDir);
    assert.equal(report.ok, false);
    assert.ok(report.failures.some((line) => line.includes('Everywhere entry')));
  } finally {
    rmSync(dir, { recursive: true, force: true });
    rmSync(everywhereDir, { recursive: true, force: true });
  }
});

test('budget analysis rejects a missing Everywhere manifest when a directory is provided', () => {
  const dir = makeFixture(
    {
      'index.html': { file: 'assets/entry.js', isEntry: true }
    },
    { 'assets/entry.js': Buffer.from('export const entry = 1;') }
  );
  try {
    assert.throws(
      () => analyzeBundle(dir, join(tmpdir(), 'cove-budget-nowhere-everywhere')),
      /dist-everywhere\/\.vite\/manifest\.json is missing/
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
