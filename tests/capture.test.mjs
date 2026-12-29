import test from 'node:test';
import assert from 'node:assert/strict';
import {
  appendChecklistToNote,
  captureChecklistLine,
  captureLinkNote,
  captureNoteTitle,
  findCaptureLink,
  normalizeCaptureUrl,
  parseCaptureInput
} from '../src/lib/capture.ts';

test('normalizeCaptureUrl accepts credential-free http(s) URLs and bare hosts only', () => {
  assert.equal(normalizeCaptureUrl('https://example.com/a?b=1#frag'), 'https://example.com/a?b=1#frag');
  assert.equal(normalizeCaptureUrl('example.com/path'), 'https://example.com/path');
  assert.equal(normalizeCaptureUrl('  http://sub.example.test:8080/x  '), 'http://sub.example.test:8080/x');
  assert.equal(normalizeCaptureUrl('javascript:alert(1)'), null);
  assert.equal(normalizeCaptureUrl('data:text/html,<b>x</b>'), null);
  assert.equal(normalizeCaptureUrl('file:///etc/passwd'), null);
  assert.equal(normalizeCaptureUrl('https://user:pass@example.com/secret'), null);
  assert.equal(normalizeCaptureUrl('localhost'), null);
  assert.equal(normalizeCaptureUrl('not a url'), null);
  assert.equal(normalizeCaptureUrl(''), null);
});

test('findCaptureLink extracts a URL from free-form link text', () => {
  assert.deepEqual(findCaptureLink('https://example.com/read'), {
    url: 'https://example.com/read',
    label: ''
  });
  assert.deepEqual(findCaptureLink('Harbor notes https://example.com/harbor.'), {
    url: 'https://example.com/harbor',
    label: 'Harbor notes'
  });
  assert.deepEqual(findCaptureLink('(<https://example.com/wrapped>)'), {
    url: 'https://example.com/wrapped',
    label: ''
  });
  assert.equal(findCaptureLink('no link in this text'), null);
  assert.equal(findCaptureLink('ftp://example.com/file'), null);
});

test('parseCaptureInput applies prefixes, selector kinds, and safe defaults', () => {
  assert.deepEqual(parseCaptureInput('Buy oat milk'), { kind: 'task', text: 'Buy oat milk' });
  assert.deepEqual(parseCaptureInput('todo: Call the harbor office'), {
    kind: 'task',
    text: 'Call the harbor office'
  });
  assert.deepEqual(parseCaptureInput('note: Tidal pools reopen Friday', 'task'), {
    kind: 'note',
    text: 'Tidal pools reopen Friday'
  });
  assert.deepEqual(parseCaptureInput('example.com/article', 'link'), {
    kind: 'link',
    text: 'https://example.com/article',
    url: 'https://example.com/article'
  });
  assert.deepEqual(parseCaptureInput('link: Quiet article example.com/quiet', 'task'), {
    kind: 'link',
    text: 'Quiet article',
    url: 'https://example.com/quiet'
  });
  // A plain URL auto-detects as a link; unsafe schemes fall back to tasks or fail when forced.
  assert.deepEqual(parseCaptureInput('https://example.com/note'), {
    kind: 'link',
    text: 'https://example.com/note',
    url: 'https://example.com/note'
  });
  assert.equal(parseCaptureInput('javascript:alert(1)', 'link'), null);
  assert.equal(parseCaptureInput('   ', 'task'), null);
  assert.equal(parseCaptureInput('link:', 'link'), null);
});

test('parseCaptureInput truncates oversized capture text and labels', () => {
  const longTask = parseCaptureInput(`task: ${'a'.repeat(5000)}`);
  assert.equal(longTask?.kind, 'task');
  assert.equal(longTask?.text.length, 2000);

  const longLabel = parseCaptureInput(`link: ${'Label '.repeat(600)} https://example.com/x`, 'link');
  assert.equal(longLabel?.url, 'https://example.com/x');
  assert.ok((longLabel?.text.length ?? 0) <= 2000);
});

test('note helpers build checklist lines and safe titles without losing content', () => {
  assert.equal(captureChecklistLine('  Ship the fix  '), '- [ ] Ship the fix');
  assert.equal(
    appendChecklistToNote('- [x] Done thing', 'Next thing'),
    '- [x] Done thing\n- [ ] Next thing'
  );
  assert.equal(appendChecklistToNote('', 'First item'), '- [ ] First item');
  assert.equal(captureNoteTitle('First line\nSecond line'), 'First line');
  assert.equal(captureNoteTitle('x'.repeat(90)).length, 60);
  assert.equal(captureNoteTitle('   '), 'Captured note');

  assert.equal(
    captureLinkNote({
      id: 'cap-1',
      kind: 'link',
      text: 'Harbor story',
      url: 'https://example.com/story',
      createdAt: 1
    }),
    'Harbor story'
  );
  assert.equal(
    captureLinkNote({
      id: 'cap-2',
      kind: 'link',
      text: 'https://example.com/story',
      url: 'https://example.com/story',
      createdAt: 1
    }),
    undefined
  );
  assert.equal(
    captureLinkNote({ id: 'cap-3', kind: 'task', text: 'Not a link', createdAt: 1 }),
    undefined
  );
});
