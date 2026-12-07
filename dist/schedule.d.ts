/**
 * When to remind. Dates are plain YYYY-MM-DD strings compared in one time
 * zone, so a reminder never fires twice or skips a day around midnight.
 */
export declare const DEFAULT_REMIND_DAYS: readonly [30, 14, 3, 1, 0];
export declare const DEFAULT_TIME_ZONE = "Europe/Kyiv";
/** Today in the given time zone, YYYY-MM-DD. */
export declare function today(now?: Date, timeZone?: string): string;
/** Days until `due`: 0 is today, negative is already past. */
export declare function daysLeft(due: string, on: string): number;
export type ExpiryState = "expired" | "urgent" | "soon" | "ok" | "unknown";
export declare function expiryState(due: string | null, on: string, soonDays?: number): ExpiryState;
/**
 * Whether today is a reminder day: exactly on one of `remindDays`, and every
 * day once the date has passed (silence about an expired domain is the bug
 * this exists to prevent). Returns a stage key, handy for "already sent"
 * bookkeeping, or null.
 */
export declare function reminderStage(due: string | null, on: string, remindDays?: readonly number[]): string | null;
