import { checkNameservers, systemDns, type DnsClient, type NameserverCheck } from "./dns.ts";
import { DANGER_STATUSES, parseWhois } from "./parse.ts";
import { daysLeft, DEFAULT_REMIND_DAYS, DEFAULT_TIME_ZONE, expiryState, reminderStage, today, type ExpiryState } from "./schedule.ts";
import { queryWhois, type WhoisOptions } from "./whois.ts";

export type Problem = "whois_failed" | "no_expiry" | "expired" | "danger_status" | "dns_down" | "dns_partial";

export type DomainReport = {
  domain: string;
  /** The day the report was made for, YYYY-MM-DD in `timeZone`. */
  on: string;
  expires: string | null;
  daysLeft: number | null;
  state: ExpiryState;
  /** Reminder stage due today (see reminderStage), or null. */
  stage: string | null;
  registrar: string | null;
  status: string[];
  nameservers: NameserverCheck[];
  problems: Problem[];
  error?: string;
};

export type CheckOptions = {
  now?: Date;
  timeZone?: string;
  remindDays?: readonly number[];
  /** Skip the nameserver check. */
  skipDns?: boolean;
  whois?: WhoisOptions;
  /** Injection points for tests. */
  query?: (domain: string, options: WhoisOptions) => Promise<string>;
  dns?: DnsClient;
};

export async function checkDomain(domain: string, options: CheckOptions = {}): Promise<DomainReport> {
  const name = domain.trim().toLowerCase();
  const on = today(options.now, options.timeZone ?? DEFAULT_TIME_ZONE);
  const base: DomainReport = { domain: name, on, expires: null, daysLeft: null, state: "unknown", stage: null, registrar: null, status: [], nameservers: [], problems: [] };

  let raw: string;
  try {
    raw = await (options.query ?? queryWhois)(name, options.whois ?? {});
  } catch (error) {
    return { ...base, problems: ["whois_failed"], error: error instanceof Error ? error.message : String(error) };
  }
  const record = parseWhois(raw);
  if (!record) return { ...base, problems: ["whois_failed"], error: "no domain block in the whois reply" };

  const problems: Problem[] = [];
  const left = record.expires ? daysLeft(record.expires, on) : null;
  if (!record.expires) problems.push("no_expiry");
  if (left !== null && left < 0) problems.push("expired");
  if (record.status.some((s) => (DANGER_STATUSES as readonly string[]).includes(s))) problems.push("danger_status");

  const nameservers = options.skipDns || !record.nameservers.length ? [] : await checkNameservers(name, record.nameservers, options.dns ?? systemDns);
  const failing = nameservers.filter((ns) => !ns.ok).length;
  if (nameservers.length && failing === nameservers.length) problems.push("dns_down");
  else if (failing > 0) problems.push("dns_partial");

  return {
    ...base,
    expires: record.expires,
    daysLeft: left,
    state: expiryState(record.expires, on),
    stage: reminderStage(record.expires, on, options.remindDays ?? DEFAULT_REMIND_DAYS),
    registrar: record.registrar,
    status: record.status,
    nameservers,
    problems,
  };
}

/** Worth a message today: a reminder day, or anything broken. */
export function needsAttention(report: DomainReport): boolean {
  return report.stage !== null || report.problems.length > 0;
}

/** Serious enough to fail a CI job: expired, three days or less, or broken. */
export function isCritical(report: DomainReport): boolean {
  return report.state === "expired" || report.state === "urgent" || report.problems.some((p) => p !== "dns_partial");
}
