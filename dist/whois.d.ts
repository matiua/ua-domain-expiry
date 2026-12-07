export type WhoisOptions = {
    host?: string;
    port?: number;
    /** Milliseconds before giving up. */
    timeoutMs?: number;
};
/** Raw whois reply over port 43. Defaults to whois.ua, the registry server for .ua. */
export declare function queryWhois(domain: string, options?: WhoisOptions): Promise<string>;
