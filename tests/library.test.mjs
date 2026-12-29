import test from 'node:test';
import assert from 'node:assert/strict';
import {
  allLibraryTags,
  buildArticleExportHtml,
  buildLibraryEntries,
  extractLibrarySnippet,
  libraryUrlKey,
  normalizeLibraryTag,
  sanitizeLibraryTags,
  sanitizeStandaloneHtml,
  searchLibrary,
  stripHtmlToText,
  toggleLibraryTag
} from '../src/lib/library.ts';

const readLater = [
  {
    id: 'rl-1',
    url: 'https://example.test/story/tide-pools/?utm=1#top',
    title: 'The quiet return of the tide pools',
    domain: 'example.test',
    siteName: 'Harbor Review',
    description: 'A coast breathing again.',
    contentHtml: '<p>Volunteers logged <strong>4,200</strong> hours &amp; native kelp doubled.</p><script>alert(1)</script>',
    readingTimeMin: 4,
    addedAt: 1774000000000,
    read: false,
    tags: ['Coast', '  long-read ', 'coast']
  },
  {
    id: 'rl-2',
    url: 'https://notes.test/essay',
    title: 'Slow software',
    domain: 'notes.test',
    description: 'Calm tools.',
    addedAt: 1773900000000,
    read: true,
    note: 'Revisit the offline section',
    tags: []
  }
];

const cached = [
  {
    url: 'https://example.test/story/tide-pools/?utm=1',
    title: 'The quiet return of the tide pools (cached duplicate)',
    domain: 'example.test',
    contentHtml: '<p>Volunteers logged 4,200 hours and native kelp doubled in three seasons.</p>',
    readingTimeMin: 5
  },
  {
    url: 'https://garden.test/compost',
    title: 'A winter compost log',
    publisher: 'Garden Notes',
    domain: 'garden.test',
    contentHtml: '<article><h1>Compost</h1><p>Leaves, kitchen scraps, patience, and rain.</p></article>',
    readingTimeMin: 3,
    publishedAt: 1773800000000
  }
];

test('stripHtmlToText removes scripts and decodes common entities', () => {
  assert.equal(
    stripHtmlToText('<p>Hello&nbsp;<b>world</b> &amp; &#8212; friends</p><style>x{}</style>'),
    'Hello world & — friends'
  );
  assert.equal(stripHtmlToText(''), '');
});

test('library tags normalize, bound, dedupe, and toggle', () => {
  assert.equal(normalizeLibraryTag('  ##Long  Read '), 'long read');
  assert.equal(normalizeLibraryTag('x'.repeat(60)).length, 40);
  assert.deepEqual(sanitizeLibraryTags(['  Coast ', 'coast', '', 42, 'LONG-READ']), ['coast', 'long-read']);
  assert.deepEqual(toggleLibraryTag(['coast'], '#Long Read'), ['coast', 'long read']);
  assert.deepEqual(toggleLibraryTag(['coast', 'long read'], 'coast'), ['long read']);
  assert.equal(sanitizeLibraryTags(Array.from({ length: 30 }, (_, i) => `tag-${i}`)).length, 20);
  assert.deepEqual(sanitizeLibraryTags('not-an-array'), []);
});

test('libraryUrlKey ignores fragments and trailing slashes but keeps queries', () => {
  assert.equal(
    libraryUrlKey('https://Example.test/story/tide-pools/?utm=1#top'),
    libraryUrlKey('https://example.test/story/tide-pools?utm=1')
  );
  assert.notEqual(
    libraryUrlKey('https://example.test/story?utm=1'),
    libraryUrlKey('https://example.test/story?utm=2')
  );
  assert.equal(libraryUrlKey('not a url'), 'not a url');
});

test('buildLibraryEntries merges cached articles into Read Later and keeps cached-only stories', () => {
  const entries = buildLibraryEntries(readLater, cached);
  assert.equal(entries.length, 3);
  const tide = entries.find((entry) => entry.id === 'rl-1');
  assert.ok(tide);
  assert.equal(tide.source, 'readLater');
  assert.equal(tide.readLaterId, 'rl-1');
  assert.deepEqual(tide.tags, ['coast', 'long-read']);
  assert.equal(tide.hasOfflineCopy, true);
  assert.match(tide.text, /Volunteers logged 4,200 hours/);
  assert.doesNotMatch(tide.text, /alert/);
  assert.equal(entries.some((entry) => entry.title.includes('cached duplicate')), false);

  const compost = entries.find((entry) => entry.source === 'cache');
  assert.ok(compost);
  assert.equal(compost.title, 'A winter compost log');
  assert.equal(compost.domain, 'garden.test');
  assert.equal(compost.read, false);
  assert.equal(compost.hasOfflineCopy, true);
  assert.deepEqual(compost.tags, []);
});

test('searchLibrary applies AND tokens, tag filter, unread filter, and relevance ranking', () => {
  const entries = buildLibraryEntries(readLater, cached);
  assert.deepEqual(allLibraryTags(entries), ['coast', 'long-read']);

  assert.equal(searchLibrary(entries, 'tide')[0].entry.id, 'rl-1');
  assert.match(searchLibrary(entries, 'kelp')[0].snippet, /kelp/i);
  assert.equal(searchLibrary(entries, 'volunteers kelp').length, 1);
  assert.equal(searchLibrary(entries, 'volunteers kelp').length, 1);
  assert.equal(searchLibrary(entries, 'volunteers missing').length, 0);
  assert.deepEqual(searchLibrary(entries, '', { tag: 'coast' }).map((r) => r.entry.id), ['rl-1']);
  assert.deepEqual(searchLibrary(entries, '', { tag: 'missing' }), []);
  assert.deepEqual(
    searchLibrary(entries, '', { unreadOnly: true }).map((r) => r.entry.id).sort(),
    ['cache:https://garden.test/compost', 'rl-1'].sort()
  );
  assert.equal(searchLibrary(entries, 'offline section')[0].entry.id, 'rl-2');
  // Title matches outrank body-only matches.
  const ranked = searchLibrary(entries, 'compost');
  assert.equal(ranked[0].entry.title, 'A winter compost log');
});

test('extractLibrarySnippet returns short excerpts around the first match', () => {
  const long = `${'intro '.repeat(30)}target words here ${'outro '.repeat(30)}`;
  const snippet = extractLibrarySnippet(long, 'target');
  assert.match(snippet, /target words/);
  assert.ok(snippet.length < 220);
  assert.ok(snippet.startsWith('…'));
  assert.ok(snippet.endsWith('…'));
  assert.equal(extractLibrarySnippet('', 'x'), '');
});

test('sanitizeStandaloneHtml removes active content before export', () => {
  const clean = sanitizeStandaloneHtml(
    '<p onclick="steal()">Safe</p><script>bad()</script><a href="javascript:alert(1)">x</a><iframe src="https://x.test"></iframe><img src=x onerror=alert(1)>'
  );
  assert.doesNotMatch(clean, /<script|iframe|onclick|onerror|javascript:/i);
  assert.match(clean, /<p>Safe<\/p>/);
});

test('buildArticleExportHtml creates a self-contained, escaped document', () => {
  const html = buildArticleExportHtml({
    title: 'Tide <Pools>',
    siteName: 'Harbor & Co',
    url: 'https://example.test/story',
    publishedAt: Date.UTC(2026, 2, 20),
    contentHtml: '<p>Body copy.</p><script>evil()</script>'
  });
  assert.match(html, /^<!doctype html>/);
  assert.match(html, /<title>Tide &lt;Pools&gt;<\/title>/);
  assert.match(html, /Harbor &amp; Co/);
  assert.match(html, /2026-03-20/);
  assert.match(html, /Body copy\./);
  assert.doesNotMatch(html, /evil\(\)|<script/i);
  // Unsafe URLs are omitted from the export header.
  const noUrl = buildArticleExportHtml({ title: 'X', url: 'javascript:alert(1)' });
  assert.doesNotMatch(noUrl, /javascript:/);
});
