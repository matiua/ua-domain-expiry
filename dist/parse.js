/**
 * Parsing whois.ua answers.
 *
 * A whois.ua reply holds several blocks: the domain itself, then the
 * registrar, then contacts. Contacts carry their own `created:` and `status:`
 * lines, so only the first block (the one that starts with `domain:`) is read.
 */
/** EPP statuses that mean the domain is (about to be) off the air. */
export const DANGER_STATUSES = [
    "clientHold",
    "serverHold",
    "redemptionPeriod",
    "pendingDelete",
    "autoRenewGracePeriod",
];
const DATE = /^(\d{4}-\d{2}-\d{2})/;
function domainBlock(raw) {
    const lines = raw.replace(/\r/g, "").split("\n");
    const start = lines.findIndex((line) => /^domain:\s/i.test(line));
    if (start === -1)
        return [];
    const block = [];
    for (const line of lines.slice(start)) {
        if (!line.trim())
            break;
        if (line.startsWith("%"))
            continue;
        block.push(line);
    }
    return block;
}
function fields(block) {
    const map = new Map();
    for (const line of block) {
        const at = line.indexOf(":");
        if (at === -1)
            continue;
        const key = line.slice(0, at).trim().toLowerCase();
        const value = line.slice(at + 1).trim();
        if (!value)
            continue;
        map.set(key, [...(map.get(key) ?? []), value]);
    }
    return map;
}
const dateOf = (value) => (value ? (DATE.exec(value)?.[1] ?? null) : null);
/** Returns null when the reply has no domain block (unknown domain, rate limit, wrong server). */
export function parseWhois(raw) {
    const block = domainBlock(raw);
    if (!block.length)
        return null;
    const f = fields(block);
    const domain = f.get("domain")?.[0];
    if (!domain)
        return null;
    return {
        domain: domain.toLowerCase(),
        expires: dateOf(f.get("expires")?.[0] ?? f.get("paid-till")?.[0]),
        created: dateOf(f.get("created")?.[0]),
        // The registrar sits in its own block after the domain; mnt-by in the domain block names the same one.
        registrar: /^registrar:\s*(\S+)/im.exec(raw)?.[1] ?? f.get("mnt-by")?.[0] ?? null,
        status: f.get("status") ?? [],
        nameservers: (f.get("nserver") ?? []).map((ns) => ns.split(/\s+/)[0].toLowerCase().replace(/\.$/, "")),
    };
}
/** Rough check before talking to the network: a .ua domain or one of its second levels. */
export function isUaDomain(domain) {
    return /^(?=.{4,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+ua$/i.test(domain.trim());
}
