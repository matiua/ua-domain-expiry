/**
 * Parsing whois.ua answers.
 *
 * A whois.ua reply holds several blocks: the domain itself, then the
 * registrar, then contacts. Contacts carry their own `created:` and `status:`
 * lines, so only the first block (the one that starts with `domain:`) is read.
 */
export type WhoisRecord = {
    domain: string;
    /** Expiry date as YYYY-MM-DD (registry local date), or null if absent. */
    expires: string | null;
    created: string | null;
    registrar: string | null;
    status: string[];
    nameservers: string[];
};
/** EPP statuses that mean the domain is (about to be) off the air. */
export declare const DANGER_STATUSES: readonly ["clientHold", "serverHold", "redemptionPeriod", "pendingDelete", "autoRenewGracePeriod"];
/** Returns null when the reply has no domain block (unknown domain, rate limit, wrong server). */
export declare function parseWhois(raw: string): WhoisRecord | null;
/** Rough check before talking to the network: a .ua domain or one of its second levels. */
export declare function isUaDomain(domain: string): boolean;
