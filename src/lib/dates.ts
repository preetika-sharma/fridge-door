/** Dates are handled as local 'YYYY-MM-DD' strings, matching the database's date column. */

export function toISODate(d: Date) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function fromISODate(s: string) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(iso: string, days: number) {
  const d = fromISODate(iso);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

export function today() {
  return toISODate(new Date());
}

/** "Today", "Tomorrow", "Yesterday", weekday within a week, else "Mon, Dec 2". */
export function formatDue(iso: string) {
  const diff = Math.round((fromISODate(iso).getTime() - fromISODate(today()).getTime()) / 86_400_000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  const d = fromISODate(iso);
  if (diff > 1 && diff < 7) return d.toLocaleDateString(undefined, { weekday: 'long' });
  return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

export function isOverdue(iso: string | null) {
  return iso !== null && iso < today();
}

/** Due-date color: red overdue, green today, orange tomorrow, purple this week, none later. */
export function dueColor(iso: string): 'red' | 'green' | 'orange' | 'purple' | null {
  const diff = Math.round((fromISODate(iso).getTime() - fromISODate(today()).getTime()) / 86_400_000);
  if (diff < 0) return 'red';
  if (diff === 0) return 'green';
  if (diff === 1) return 'orange';
  if (diff < 7) return 'purple';
  return null;
}
