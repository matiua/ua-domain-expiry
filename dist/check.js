import { checkNameservers, systemDns } from "./dns.js";
import { DANGER_STATUSES, parseWhois } from "./parse.js";
import { daysLeft, DEFAULT_REMIND_DAYS, DEFAULT_TIME_ZONE, expiryState, reminderStage, today } from "./schedule.js";
import { queryWhois } from "./whois.js";
export async function checkDomain(domain, options = {}) {
    const name = domain.trim().toLowerCase();
    const on = today(options.now, options.timeZone ?? DEFAULT_TIME_ZONE);
    const base = { domain: name, on, expires: null, daysLeft: null, state: "unknown", stage: null, registrar: null, status: [], nameservers: [], problems: [] };
    let raw;
    try {
        raw = await (options.query ?? queryWhois)(name, options.whois ?? {});
    }
    catch (error) {
        return { ...base, problems: ["whois_failed"], error: error instanceof Error ? error.message : String(error) };
    }
    const record = parseWhois(raw);
    if (!record)
        return { ...base, problems: ["whois_failed"], error: "no domain block in the whois reply" };
    const problems = [];
    const left = record.expires ? daysLeft(record.expires, on) : null;
    if (!record.expires)
        problems.push("no_expiry");
    if (left !== null && left < 0)
        problems.push("expired");
    if (record.status.some((s) => DANGER_STATUSES.includes(s)))
        problems.push("danger_status");
    const nameservers = options.skipDns || !record.nameservers.length ? [] : await checkNameservers(name, record.nameservers, options.dns ?? systemDns);
    const failing = nameservers.filter((ns) => !ns.ok).length;
    if (nameservers.length && failing === nameservers.length)
        problems.push("dns_down");
    else if (failing > 0)
        problems.push("dns_partial");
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
export function needsAttention(report) {
    return report.stage !== null || report.problems.length > 0;
}
/** Serious enough to fail a CI job: expired, three days or less, or broken. */
export function isCritical(report) {
    return report.state === "expired" || report.state === "urgent" || report.problems.some((p) => p !== "dns_partial");
}
