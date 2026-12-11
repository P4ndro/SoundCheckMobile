const DAY_MS = 86_400_000;

export const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

export function daysBetween(from: Date, to: Date) {
  return Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / DAY_MS);
}

export function dayLabel(date: Date, now = new Date()) {
  const diff = daysBetween(now, date);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

export function timeLabel(date: Date) {
  return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

export function deadlineLabel(date: Date, now = new Date()) {
  const diff = daysBetween(now, date);
  if (diff < 0) return `${-diff} ${diff === -1 ? 'day' : 'days'} overdue`;
  if (diff === 0) return 'Due today';
  if (diff === 1) return 'Due tomorrow';
  return `${diff} days left`;
}

/** A moment relative to today, for sample data that should always look current. */
export function daysFromNow(days: number, hour = 0, minute = 0) {
  const date = startOfDay(new Date());
  date.setDate(date.getDate() + days);
  date.setHours(hour, minute);
  return date.toISOString();
}
