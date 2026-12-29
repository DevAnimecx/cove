import type { CaptureItem, NoteItem, ReadLaterItem } from './types';

/**
 * Pure Sidekick briefing helpers. The Sidekick panel only restates local
 * state the user can already see elsewhere in Cove; nothing here calls the
 * network or invents progress, scores, or recommendations.
 */

export interface SidekickWorkspaceInput {
  totalTabs: number;
  windows: number;
  groups: number;
  duplicateExtra: number;
  stale: number;
  updates: number;
  audio: number;
}

export interface SidekickInput {
  roomName: string;
  layoutMode: string;
  focusRunning: boolean;
  focusPhase: 'work' | 'break' | 'longBreak';
  focusRemainingSec: number;
  focusIntention: string;
  completedSessionsToday: number;
  streakDays: number;
  captures: CaptureItem[];
  readLater: Pick<ReadLaterItem, 'id' | 'title' | 'domain' | 'read'>[];
  notes: Pick<NoteItem, 'id' | 'title' | 'pinned' | 'content'>[];
  workspace: SidekickWorkspaceInput;
  sessionCount: number;
}

export interface SidekickBrief {
  roomName: string;
  stageLabel: string;
  focusStatus: string;
  focusMeta: string;
  focusIntention: string;
  inboxOpenCount: number;
  inboxSamples: string[];
  readLaterUnread: number;
  readLaterTotal: number;
  readLaterSamples: string[];
  notesCount: number;
  notesSamples: string[];
  workspaceLine: string;
  workspaceAttention: string[];
  sessionCount: number;
}

const STAGE_LABELS: Record<string, string> = {
  dashboard: 'Bento Dashboard',
  stillwater: 'Stillwater',
  discover: 'Discover',
  ambient: 'Ambient Home',
  minimal: 'Ambient Home',
  focus: 'Focus Sanctuary',
  blank: 'Stillness'
};

const PHASE_LABELS: Record<SidekickInput['focusPhase'], string> = {
  work: 'Focus',
  break: 'Short break',
  longBreak: 'Long break'
};

function plural(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`;
}

export function formatSidekickClock(totalSec: number): string {
  const safe = Math.max(0, Math.round(totalSec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function sidekickStageLabel(layoutMode: string): string {
  return STAGE_LABELS[layoutMode] ?? 'Bento Dashboard';
}

/** Builds a plain-language snapshot of local state for the Sidekick panel. */
export function buildSidekickBrief(input: SidekickInput): SidekickBrief {
  const stageLabel = sidekickStageLabel(input.layoutMode);
  const openCaptures = input.captures.filter((item) => !item.done);
  const unread = input.readLater.filter((item) => !item.read);
  const pinned = input.notes.filter((note) => note.pinned);
  const orderedNotes = [...pinned, ...input.notes.filter((note) => !note.pinned)];

  const focusStatus = input.focusRunning
    ? `${PHASE_LABELS[input.focusPhase]} · ${formatSidekickClock(input.focusRemainingSec)} left`
    : 'No focus session running';
  const focusIntention = input.focusIntention.trim();
  const focusMeta = input.completedSessionsToday > 0 || input.streakDays > 0
    ? [
        input.completedSessionsToday > 0
          ? `${plural(input.completedSessionsToday, 'session')} completed today`
          : '',
        input.streakDays > 0 ? `${plural(input.streakDays, 'day')} streak` : ''
      ]
        .filter(Boolean)
        .join(' · ')
    : 'Nothing logged today yet';

  const w = input.workspace;
  const workspaceLine = `${plural(w.totalTabs, 'open tab')} · ${plural(w.windows, 'window')} · ${plural(w.groups, 'group')}`;
  const workspaceAttention: string[] = [];
  if (w.duplicateExtra > 0) workspaceAttention.push(`${plural(w.duplicateExtra, 'duplicate')}`);
  if (w.stale > 0) workspaceAttention.push(`${plural(w.stale, 'stale tab')}`);
  if (w.updates > 0) workspaceAttention.push(`${plural(w.updates, 'update')}`);
  if (w.audio > 0) workspaceAttention.push(`${plural(w.audio, 'audio tab')}`);

  return {
    roomName: input.roomName.trim() || 'Plan',
    stageLabel,
    focusStatus,
    focusMeta,
    focusIntention,
    inboxOpenCount: openCaptures.length,
    inboxSamples: openCaptures.slice(0, 3).map((item) => item.text),
    readLaterUnread: unread.length,
    readLaterTotal: input.readLater.length,
    readLaterSamples: unread.slice(0, 3).map((item) => item.title || item.domain),
    notesCount: input.notes.length,
    notesSamples: orderedNotes.slice(0, 2).map((note) => note.title || 'Untitled note'),
    workspaceLine,
    workspaceAttention,
    sessionCount: input.sessionCount
  };
}
