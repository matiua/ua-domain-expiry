import { type DnsClient, type NameserverCheck } from "./dns.ts";
import { type ExpiryState } from "./schedule.ts";
import { type WhoisOptions } from "./whois.ts";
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
export declare function checkDomain(domain: string, options?: CheckOptions): Promise<DomainReport>;
/** Worth a message today: a reminder day, or anything broken. */
export declare function needsAttention(report: DomainReport): boolean;
/** Serious enough to fail a CI job: expired, three days or less, or broken. */
export declare function isCritical(report: DomainReport): boolean;
