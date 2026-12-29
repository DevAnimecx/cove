import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSidekickBrief,
  formatSidekickClock,
  sidekickStageLabel
} from '../src/lib/sidekick.ts';

function baseInput(overrides = {}) {
  return {
    roomName: 'Plan',
    layoutMode: 'dashboard',
    focusRunning: false,
    focusPhase: 'work',
    focusRemainingSec: 0,
    focusIntention: '',
    completedSessionsToday: 0,
    streakDays: 0,
    captures: [],
    readLater: [],
    notes: [],
    workspace: {
      totalTabs: 0,
      windows: 0,
      groups: 0,
      duplicateExtra: 0,
      stale: 0,
      updates: 0,
      audio: 0
    },
    sessionCount: 0,
    ...overrides
  };
}

test('formatSidekickClock and stage labels stay bounded and readable', () => {
  assert.equal(formatSidekickClock(0), '00:00');
  assert.equal(formatSidekickClock(24 * 60 + 5), '24:05');
  assert.equal(formatSidekickClock(-10), '00:00');
  assert.equal(sidekickStageLabel('focus'), 'Focus Sanctuary');
  assert.equal(sidekickStageLabel('minimal'), 'Ambient Home');
  assert.equal(sidekickStageLabel('unknown-mode'), 'Bento Dashboard');
});

test('buildSidekickBrief reports an honest empty snapshot', () => {
  const brief = buildSidekickBrief(baseInput());
  assert.equal(brief.stageLabel, 'Bento Dashboard');
  assert.equal(brief.focusStatus, 'No focus session running');
  assert.equal(brief.focusMeta, 'Nothing logged today yet');
  assert.equal(brief.inboxOpenCount, 0);
  assert.deepEqual(brief.inboxSamples, []);
  assert.equal(brief.readLaterUnread, 0);
  assert.equal(brief.readLaterTotal, 0);
  assert.equal(brief.notesCount, 0);
  assert.equal(brief.workspaceLine, '0 open tabs · 0 windows · 0 groups');
  assert.deepEqual(brief.workspaceAttention, []);
  assert.equal(brief.sessionCount, 0);
});

test('buildSidekickBrief summarizes local work without hiding open captures', () => {
  const brief = buildSidekickBrief(
    baseInput({
      roomName: 'Read',
      layoutMode: 'stillwater',
      focusRunning: true,
      focusPhase: 'work',
      focusRemainingSec: 19 * 60 + 12,
      focusIntention: '  Finish the tide-pool draft  ',
      completedSessionsToday: 2,
      streakDays: 1,
      captures: [
        { id: 'c1', kind: 'task', text: 'Do A', createdAt: 1 },
        { id: 'c2', kind: 'task', text: 'Done B', done: true, createdAt: 2 },
        { id: 'c3', kind: 'link', text: 'Read C', url: 'https://example.com', createdAt: 3 },
        { id: 'c4', kind: 'note', text: 'Note D', createdAt: 4 },
        { id: 'c5', kind: 'task', text: 'Task E', createdAt: 5 }
      ],
      readLater: [
        { id: 'r1', title: 'Unread one', domain: 'a.test', read: false },
        { id: 'r2', title: 'Read one', domain: 'b.test', read: true },
        { id: 'r3', title: '', domain: 'c.test', read: false }
      ],
      notes: [
        { id: 'n1', title: 'Loose', pinned: false, content: 'x' },
        { id: 'n2', title: 'Today', pinned: true, content: 'x' },
        { id: 'n3', title: 'Ideas', pinned: false, content: 'x' }
      ],
      workspace: {
        totalTabs: 6,
        windows: 2,
        groups: 1,
        duplicateExtra: 2,
        stale: 1,
        updates: 0,
        audio: 1
      },
      sessionCount: 3
    })
  );

  assert.equal(brief.roomName, 'Read');
  assert.equal(brief.stageLabel, 'Stillwater');
  assert.equal(brief.focusStatus, 'Focus · 19:12 left');
  assert.equal(brief.focusIntention, 'Finish the tide-pool draft');
  assert.equal(brief.focusMeta, '2 sessions completed today · 1 day streak');
  assert.equal(brief.inboxOpenCount, 4);
  assert.deepEqual(brief.inboxSamples, ['Do A', 'Read C', 'Note D']);
  assert.equal(brief.readLaterUnread, 2);
  assert.equal(brief.readLaterTotal, 3);
  assert.deepEqual(brief.readLaterSamples, ['Unread one', 'c.test']);
  assert.equal(brief.notesCount, 3);
  assert.deepEqual(brief.notesSamples, ['Today', 'Loose']);
  assert.equal(brief.workspaceLine, '6 open tabs · 2 windows · 1 group');
  assert.deepEqual(brief.workspaceAttention, ['2 duplicates', '1 stale tab', '1 audio tab']);
  assert.equal(brief.sessionCount, 3);
});

test('buildSidekickBrief uses singular copy and non-work phases', () => {
  const brief = buildSidekickBrief(
    baseInput({
      focusRunning: true,
      focusPhase: 'longBreak',
      focusRemainingSec: 5 * 60,
      streakDays: 4,
      workspace: {
        totalTabs: 1,
        windows: 1,
        groups: 0,
        duplicateExtra: 0,
        stale: 0,
        updates: 1,
        audio: 0
      }
    })
  );
  assert.equal(brief.focusStatus, 'Long break · 05:00 left');
  assert.equal(brief.focusMeta, '4 days streak');
  assert.equal(brief.workspaceLine, '1 open tab · 1 window · 0 groups');
  assert.deepEqual(brief.workspaceAttention, ['1 update']);
});
