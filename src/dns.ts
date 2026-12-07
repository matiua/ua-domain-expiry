import { Resolver } from "node:dns/promises";

/**
 * Do the domain's nameservers still answer for it?
 *
 * A domain can be paid for and still be dark: if the DNS hosting behind its
 * nameservers lapses, they stop serving the zone while whois looks fine.
 * Each listed nameserver is asked for the zone's SOA record directly.
 */

export type NameserverCheck = { host: string; ok: boolean; error?: string };

export type DnsClient = {
  /** IPv4 addresses of a nameserver host. */
  lookup(host: string): Promise<string[]>;
  /** Ask the server at `ip` for the SOA of `domain`. Resolves if it answers authoritatively. */
  soa(domain: string, ip: string): Promise<void>;
};

const TIMEOUT_MS = 4000;

export const systemDns: DnsClient = {
  async lookup(host) {
    const resolver = new Resolver({ timeout: TIMEOUT_MS, tries: 2 });
    return resolver.resolve4(host);
  },
  async soa(domain, ip) {
    const resolver = new Resolver({ timeout: TIMEOUT_MS, tries: 2 });
    resolver.setServers([ip]);
    await resolver.resolveSoa(domain);
  },
};

const reason = (error: unknown): string => {
  const code = (error as { code?: string })?.code;
  return code ?? (error instanceof Error ? error.message : String(error));
};

export async function checkNameservers(
  domain: string,
  nameservers: readonly string[],
  dns: DnsClient = systemDns,
): Promise<NameserverCheck[]> {
  return Promise.all(
    nameservers.map(async (host): Promise<NameserverCheck> => {
      try {
        const [ip] = await dns.lookup(host);
        if (!ip) return { host, ok: false, error: "no address" };
        await dns.soa(domain, ip);
        return { host, ok: true };
      } catch (error) {
        return { host, ok: false, error: reason(error) };
      }
    }),
  );
}
