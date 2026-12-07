import { connect } from "node:net";

export type WhoisOptions = {
  host?: string;
  port?: number;
  /** Milliseconds before giving up. */
  timeoutMs?: number;
};

const MAX_REPLY = 64 * 1024;

/** Raw whois reply over port 43. Defaults to whois.ua, the registry server for .ua. */
export function queryWhois(domain: string, options: WhoisOptions = {}): Promise<string> {
  const { host = "whois.ua", port = 43, timeoutMs = 10_000 } = options;
  return new Promise((resolve, reject) => {
    let out = "";
    const socket = connect(port, host, () => socket.write(`${domain.trim()}\r\n`));
    socket.setEncoding("utf8");
    socket.setTimeout(timeoutMs, () => socket.destroy(new Error(`whois ${host} timed out after ${timeoutMs} ms`)));
    socket.on("data", (chunk: string) => {
      out += chunk;
      if (out.length > MAX_REPLY) socket.destroy(new Error(`whois ${host} reply is too large`));
    });
    socket.on("error", reject);
    socket.on("end", () => resolve(out));
  });
}
