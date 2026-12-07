/**
 * Do the domain's nameservers still answer for it?
 *
 * A domain can be paid for and still be dark: if the DNS hosting behind its
 * nameservers lapses, they stop serving the zone while whois looks fine.
 * Each listed nameserver is asked for the zone's SOA record directly.
 */
export type NameserverCheck = {
    host: string;
    ok: boolean;
    error?: string;
};
export type DnsClient = {
    /** IPv4 addresses of a nameserver host. */
    lookup(host: string): Promise<string[]>;
    /** Ask the server at `ip` for the SOA of `domain`. Resolves if it answers authoritatively. */
    soa(domain: string, ip: string): Promise<void>;
};
export declare const systemDns: DnsClient;
export declare function checkNameservers(domain: string, nameservers: readonly string[], dns?: DnsClient): Promise<NameserverCheck[]>;
