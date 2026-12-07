/**
 * When to remind. Dates are plain YYYY-MM-DD strings compared in one time
 * zone, so a reminder never fires twice or skips a day around midnight.
 */

export const DEFAULT_REMIND_DAYS = [30, 14, 3, 1, 0] as const;
export const DEFAULT_TIME_ZONE = "Europe/Kyiv";

const DAY_MS = 86_400_000;

/** Today in the given time zone, YYYY-MM-DD. */
export function today(now: Date = new Date(), timeZone: string = DEFAULT_TIME_ZONE): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** Days until `due`: 0 is today, negative is already past. */
export function daysLeft(due: string, on: string): number {
  return Math.round((Date.parse(`${due}T00:00:00Z`) - Date.parse(`${on}T00:00:00Z`)) / DAY_MS);
}

export type ExpiryState = "expired" | "urgent" | "soon" | "ok" | "unknown";

export function expiryState(due: string | null, on: string, soonDays = 30): ExpiryState {
  if (!due) return "unknown";
  const left = daysLeft(due, on);
  if (left < 0) return "expired";
  if (left <= 3) return "urgent";
  if (left <= soonDays) return "soon";
  return "ok";
}

/**
 * Whether today is a reminder day: exactly on one of `remindDays`, and every
 * day once the date has passed (silence about an expired domain is the bug
 * this exists to prevent). Returns a stage key, handy for "already sent"
 * bookkeeping, or null.
 */
export function reminderStage(
  due: string | null,
  on: string,
  remindDays: readonly number[] = DEFAULT_REMIND_DAYS,
): string | null {
  if (!due) return null;
  const left = daysLeft(due, on);
  if (left < 0) return `expired:${on}`;
  return remindDays.includes(left) ? `d${left}` : null;
}
