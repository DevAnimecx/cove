import type { FocusSessionRecord, NeuralModeId } from './types';

/**
 * Pure helpers for the local weekly Focus review and explainable sound
 * suggestions. Everything is derived from the user's own session history and
 * clock; nothing here talks to the network or invents progress.
 */

export interface FocusDayBucket {
  date: string;
  minutes: number;
  sessions: number;
}

export interface FocusIntentionSummary {
  label: string;
  count: number;
  minutes: number;
}

export interface FocusWeekSummary {
  rangeStart: number;
  rangeEnd: number;
  sessionCount: number;
  totalMinutes: number;
  activeDays: number;
  averageMinutes: number;
  byDay: FocusDayBucket[];
  topIntentions: FocusIntentionSummary[];
  sessions: FocusSessionRecord[];
}

export type SoundSuggestionBasis = 'break' | 'history' | 'time';

export interface SoundSuggestion {
  key: string;
  mode: Exclude<NeuralModeId, 'off'>;
  label: string;
  reason: string;
  basis: SoundSuggestionBasis;
}

const SOUND_LABELS: Record<Exclude<NeuralModeId, 'off'>, string> = {
  deep_focus: 'Deep Work',
  creative_flow: 'Creative Flow',
  calm_read: 'Calm Reading',
  unwind: 'Recharge & Unwind'
};

const SOUND_ORDER: Exclude<NeuralModeId, 'off'>[] = [
  'deep_focus',
  'creative_flow',
  'calm_read',
  'unwind'
];

const DAY_MS = 86_400_000;

export function focusDateKey(ts: number | Date): string {
  const date = ts instanceof Date ? ts : new Date(ts);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function startOfDay(ts: number): number {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function endOfDay(ts: number): number {
  const d = new Date(ts);
  d.setHours(23, 59, 59, 999);
  return d.getTime();
}

/**
 * Summarizes the rolling seven-day window ending on `now` (today included).
 * Days with no sessions are kept so the review can show an honest empty week.
 */
export function summarizeFocusWeek(history: FocusSessionRecord[], now: Date | number): FocusWeekSummary {
  const nowMs = now instanceof Date ? now.getTime() : now;
  const todayStart = startOfDay(nowMs);
  const rangeStart = startOfDay(todayStart - 6 * DAY_MS);
  const rangeEnd = endOfDay(nowMs);

  const buckets = new Map<string, FocusDayBucket>();
  for (let offset = 0; offset < 7; offset += 1) {
    const date = focusDateKey(todayStart - (6 - offset) * DAY_MS);
    buckets.set(date, { date, minutes: 0, sessions: 0 });
  }

  const inRange = history
    .filter(
      (session) =>
        Number.isFinite(session.completedAt) &&
        session.completedAt >= rangeStart &&
        session.completedAt <= rangeEnd
    )
    .sort((a, b) => b.completedAt - a.completedAt);

  const intentionTotals = new Map<string, { count: number; minutes: number }>();
  let totalMinutes = 0;

  for (const session of inRange) {
    const minutes = Math.max(1, Math.round(session.minutes));
    totalMinutes += minutes;
    const key = focusDateKey(session.completedAt);
    const bucket = buckets.get(key);
    if (bucket) {
      bucket.minutes += minutes;
      bucket.sessions += 1;
    }
    const label = session.intention.trim() || 'Deep Work';
    const existing = intentionTotals.get(label) || { count: 0, minutes: 0 };
    existing.count += 1;
    existing.minutes += minutes;
    intentionTotals.set(label, existing);
  }

  const byDay = [...buckets.values()];
  const sessionCount = inRange.length;
  const topIntentions = [...intentionTotals.entries()]
    .map(([label, value]) => ({ label, count: value.count, minutes: value.minutes }))
    .sort((a, b) => b.count - a.count || b.minutes - a.minutes || a.label.localeCompare(b.label))
    .slice(0, 5);

  return {
    rangeStart,
    rangeEnd,
    sessionCount,
    totalMinutes,
    activeDays: byDay.filter((day) => day.sessions > 0).length,
    averageMinutes: sessionCount > 0 ? Math.round(totalMinutes / sessionCount) : 0,
    byDay,
    topIntentions,
    sessions: inRange
  };
}

export interface SoundSuggestionInput {
  hour: number;
  focusPhase: 'work' | 'break' | 'longBreak';
  history: FocusSessionRecord[];
  dismissedKey: string;
  now: Date | number;
}

/**
 * Returns one optional sound suggestion with a plain-language reason, or null
 * when the user dismissed the suggestion for this mode today.
 *
 * Rules, in order:
 * 1. During a break, suggest Unwind.
 * 2. If a sound mode appears in at least two of the last 14 days of sessions,
 *    echo that choice back to the user.
 * 3. Otherwise suggest a mode from the local hour of day.
 */
export function suggestNeuralSound(input: SoundSuggestionInput): SoundSuggestion | null {
  const nowMs = input.now instanceof Date ? input.now.getTime() : input.now;
  const dateKey = focusDateKey(nowMs);

  const make = (
    mode: Exclude<NeuralModeId, 'off'>,
    basis: SoundSuggestionBasis,
    reason: string
  ): SoundSuggestion | null => {
    const key = `${dateKey}:${mode}`;
    if (input.dismissedKey === key) return null;
    return { key, mode, label: SOUND_LABELS[mode], reason, basis };
  };

  if (input.focusPhase === 'break' || input.focusPhase === 'longBreak') {
    return make(
      'unwind',
      'break',
      input.focusPhase === 'longBreak'
        ? 'You are on a long break — wave-forward Unwind is designed for stepping away.'
        : 'You are on a short break — slow Unwind may help you recharge before the next sprint.'
    );
  }

  const recent = input.history.filter(
    (session) =>
      Number.isFinite(session.completedAt) &&
      session.completedAt <= nowMs &&
      session.completedAt >= nowMs - 14 * DAY_MS &&
      session.neuralMode &&
      session.neuralMode !== 'off'
  );

  if (recent.length > 0) {
    const counts = new Map<Exclude<NeuralModeId, 'off'>, number>();
    for (const session of recent) {
      const mode = session.neuralMode as Exclude<NeuralModeId, 'off'>;
      counts.set(mode, (counts.get(mode) || 0) + 1);
    }
    const ranked = [...counts.entries()].sort((a, b) => {
      if (b[1] !== a[1]) return b[1] - a[1];
      return SOUND_ORDER.indexOf(a[0]) - SOUND_ORDER.indexOf(b[0]);
    });
    const top = ranked[0];
    if (top && top[1] >= 2) {
      return make(
        top[0],
        'history',
        `You chose ${SOUND_LABELS[top[0]]} in ${top[1]} of your last ${recent.length} focus ${
          recent.length === 1 ? 'session' : 'sessions'
        }.`
      );
    }
  }

  const hour = ((Math.trunc(input.hour) % 24) + 24) % 24;
  if (hour >= 5 && hour < 12) {
    return make(
      'deep_focus',
      'time',
      'Morning hours: steady 16 Hz Deep Work with rain and velvet noise.'
    );
  }
  if (hour >= 12 && hour < 17) {
    return make(
      'creative_flow',
      'time',
      'Afternoon hours: warm Creative Flow with waves, room tone, and pine wind.'
    );
  }
  if (hour >= 17 && hour < 21) {
    return make(
      'calm_read',
      'time',
      'Evening hours: low-arousal Calm Reading for slower, quieter attention.'
    );
  }
  return make(
    'unwind',
    'time',
    'Late hours: wave-forward Unwind is the gentlest of the four sound modes.'
  );
}

export function soundSuggestionLabel(mode: Exclude<NeuralModeId, 'off'>): string {
  return SOUND_LABELS[mode];
}
