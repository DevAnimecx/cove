import test from 'node:test';
import assert from 'node:assert/strict';
import {
  focusDateKey,
  soundSuggestionLabel,
  suggestNeuralSound,
  summarizeFocusWeek
} from '../src/lib/focus-review.ts';

function localMs(year, month, day, hour = 12, minute = 0) {
  return new Date(year, month - 1, day, hour, minute, 0, 0).getTime();
}

test('focusDateKey uses local calendar dates', () => {
  assert.equal(focusDateKey(localMs(2026, 3, 20, 9, 41)), '2026-03-20');
  assert.equal(focusDateKey(new Date(2026, 0, 2, 0, 5)), '2026-01-02');
});

test('summarizeFocusWeek totals the rolling seven-day window and keeps empty days', () => {
  const now = localMs(2026, 3, 20, 18, 0);
  const history = [
    { id: 'today-a', completedAt: localMs(2026, 3, 20, 9), minutes: 25, intention: 'Write' },
    { id: 'today-b', completedAt: localMs(2026, 3, 20, 11), minutes: 15, intention: 'Write' },
    { id: 'edge', completedAt: localMs(2026, 3, 14, 8), minutes: 45, intention: 'Read' },
    { id: 'too-old', completedAt: localMs(2026, 3, 13, 23), minutes: 60, intention: 'Old' },
    { id: 'future', completedAt: localMs(2026, 3, 21, 9), minutes: 30, intention: 'Later' }
  ];
  const summary = summarizeFocusWeek(history, now);
  assert.equal(summary.sessionCount, 3);
  assert.equal(summary.totalMinutes, 85);
  assert.equal(summary.activeDays, 2);
  assert.equal(summary.averageMinutes, 28);
  assert.equal(summary.byDay.length, 7);
  assert.equal(summary.byDay[0].date, '2026-03-14');
  assert.equal(summary.byDay[6].date, '2026-03-20');
  assert.equal(summary.byDay[0].minutes, 45);
  assert.equal(summary.byDay[6].minutes, 40);
  assert.equal(summary.byDay[3].minutes, 0);
  assert.deepEqual(summary.topIntentions[0], { label: 'Write', count: 2, minutes: 40 });
  assert.deepEqual(summary.topIntentions[1], { label: 'Read', count: 1, minutes: 45 });
  assert.deepEqual(summary.sessions.map((s) => s.id), ['today-b', 'today-a', 'edge']);
  assert.equal(summary.rangeEnd >= now, true);
});

test('summarizeFocusWeek is honest when the week is empty', () => {
  const now = localMs(2026, 3, 20, 12);
  const summary = summarizeFocusWeek([], now);
  assert.equal(summary.sessionCount, 0);
  assert.equal(summary.totalMinutes, 0);
  assert.equal(summary.activeDays, 0);
  assert.equal(summary.averageMinutes, 0);
  assert.deepEqual(summary.topIntentions, []);
  assert.deepEqual(summary.sessions, []);
  assert.equal(summary.byDay.every((day) => day.minutes === 0), true);
});

test('suggestNeuralSound maps breaks and local hours with plain-language reasons', () => {
  const morning = localMs(2026, 3, 20, 9);
  const morningSuggestion = suggestNeuralSound({
    hour: 9,
    focusPhase: 'work',
    history: [],
    dismissedKey: '',
    now: morning
  });
  assert.equal(morningSuggestion.mode, 'deep_focus');
  assert.equal(morningSuggestion.basis, 'time');
  assert.equal(morningSuggestion.key, '2026-03-20:deep_focus');
  assert.match(morningSuggestion.reason, /Morning hours/);

  const breakSuggestion = suggestNeuralSound({
    hour: 9,
    focusPhase: 'break',
    history: [],
    dismissedKey: '',
    now: morning
  });
  assert.equal(breakSuggestion.mode, 'unwind');
  assert.equal(breakSuggestion.basis, 'break');

  const late = suggestNeuralSound({
    hour: 22,
    focusPhase: 'work',
    history: [],
    dismissedKey: '',
    now: localMs(2026, 3, 20, 22)
  });
  assert.equal(late.mode, 'unwind');
  assert.equal(soundSuggestionLabel('calm_read'), 'Calm Reading');
});

test('suggestNeuralSound echoes repeated recent history and respects a daily dismissal', () => {
  const now = localMs(2026, 3, 20, 14);
  const history = [
    { id: 'a', completedAt: localMs(2026, 3, 19, 10), minutes: 25, intention: 'Code', neuralMode: 'creative_flow' },
    { id: 'b', completedAt: localMs(2026, 3, 17, 10), minutes: 25, intention: 'Code', neuralMode: 'creative_flow' },
    { id: 'c', completedAt: localMs(2026, 3, 16, 10), minutes: 25, intention: 'Read', neuralMode: 'deep_focus' }
  ];
  const suggestion = suggestNeuralSound({
    hour: 14,
    focusPhase: 'work',
    history,
    dismissedKey: '',
    now
  });
  assert.equal(suggestion.mode, 'creative_flow');
  assert.equal(suggestion.basis, 'history');
  assert.match(suggestion.reason, /2 of your last 3 focus sessions/);

  const dismissed = suggestNeuralSound({
    hour: 14,
    focusPhase: 'work',
    history,
    dismissedKey: suggestion.key,
    now
  });
  assert.equal(dismissed, null);

  // A dismissal for another day or another mode does not hide today's suggestion.
  const otherKey = suggestNeuralSound({
    hour: 14,
    focusPhase: 'work',
    history,
    dismissedKey: '2026-03-19:creative_flow',
    now
  });
  assert.equal(otherKey.mode, 'creative_flow');
});

test('suggestNeuralSound ignores stale or single-use history', () => {
  const now = localMs(2026, 3, 20, 14);
  const history = [
    { id: 'old-a', completedAt: localMs(2026, 3, 1, 10), minutes: 25, intention: 'Code', neuralMode: 'unwind' },
    { id: 'old-b', completedAt: localMs(2026, 3, 2, 10), minutes: 25, intention: 'Code', neuralMode: 'unwind' },
    { id: 'one', completedAt: localMs(2026, 3, 19, 10), minutes: 25, intention: 'Code', neuralMode: 'calm_read' }
  ];
  const suggestion = suggestNeuralSound({
    hour: 14,
    focusPhase: 'work',
    history,
    dismissedKey: '',
    now
  });
  assert.equal(suggestion.mode, 'creative_flow');
  assert.equal(suggestion.basis, 'time');
});
