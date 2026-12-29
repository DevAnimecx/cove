/** Small local-only formatting helpers for Everywhere (no external libraries). */

export function formatShortDate(ts: number): string {
  if (!Number.isFinite(ts) || ts <= 0) return '';
  try {
    return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(ts);
  } catch {
    return '';
  }
}

export function formatLongDate(ts: number): string {
  if (!Number.isFinite(ts) || ts <= 0) return '';
  try {
    return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(ts);
  } catch {
    return '';
  }
}

export function safeSlug(title: string, fallback = 'cove'): string {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || fallback
  );
}
