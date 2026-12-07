import { Resolver } from "node:dns/promises";
const TIMEOUT_MS = 4000;
export const systemDns = {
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
const reason = (error) => {
    const code = error?.code;
    return code ?? (error instanceof Error ? error.message : String(error));
};
export async function checkNameservers(domain, nameservers, dns = systemDns) {
    return Promise.all(nameservers.map(async (host) => {
        try {
            const [ip] = await dns.lookup(host);
            if (!ip)
                return { host, ok: false, error: "no address" };
            await dns.soa(domain, ip);
            return { host, ok: true };
        }
        catch (error) {
            return { host, ok: false, error: reason(error) };
        }
    }));
}
