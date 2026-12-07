import type { DomainReport } from "./check.ts";

export type Lang = "uk" | "en";

function ukPlural(n: number, one: string, few: string, many: string): string {
  const m100 = n % 100;
  const m10 = n % 10;
  if (m100 >= 11 && m100 <= 14) return many;
  if (m10 === 1) return one;
  if (m10 >= 2 && m10 <= 4) return few;
  return many;
}

const days = (n: number, lang: Lang) => (lang === "uk" ? `${n} ${ukPlural(n, "день", "дні", "днів")}` : `${n} day${n === 1 ? "" : "s"}`);

function expiryLine(r: DomainReport, lang: Lang): string {
  if (r.expires === null || r.daysLeft === null) return lang === "uk" ? `${r.domain}: дату закінчення не знайдено` : `${r.domain}: expiry date not found`;
  const d = r.daysLeft;
  if (lang === "uk") {
    if (d < 0) return `${r.domain}: термін сплив ${days(-d, lang)} тому (${r.expires})`;
    if (d === 0) return `${r.domain}: сьогодні останній день (${r.expires})`;
    if (d === 1) return `${r.domain}: спливає завтра (${r.expires})`;
    return `${r.domain}: спливає через ${days(d, lang)} (${r.expires})`;
  }
  if (d < 0) return `${r.domain}: expired ${days(-d, lang)} ago (${r.expires})`;
  if (d === 0) return `${r.domain}: expires today (${r.expires})`;
  if (d === 1) return `${r.domain}: expires tomorrow (${r.expires})`;
  return `${r.domain}: expires in ${days(d, lang)} (${r.expires})`;
}

/** Human summary of one report, a few lines, no markup. */
export function formatReport(r: DomainReport, lang: Lang = "uk"): string {
  if (r.problems.includes("whois_failed")) {
    return lang === "uk" ? `${r.domain}: whois.ua не відповів (${r.error ?? "невідома помилка"})` : `${r.domain}: whois.ua did not answer (${r.error ?? "unknown error"})`;
  }
  const lines = [expiryLine(r, lang)];
  const bad = r.nameservers.filter((ns) => !ns.ok);
  if (bad.length) {
    const list = bad.map((ns) => `${ns.host}: ${ns.error ?? "?"}`).join(", ");
    lines.push(
      lang === "uk"
        ? `DNS: не відповідає ${bad.length} з ${r.nameservers.length} серверів (${list})`
        : `DNS: ${bad.length} of ${r.nameservers.length} nameservers not answering (${list})`,
    );
  }
  if (r.problems.includes("danger_status")) {
    lines.push(`${lang === "uk" ? "Статус у реєстрі" : "Registry status"}: ${r.status.join(", ")}`);
  }
  return lines.join("\n");
}

/** One message for several domains, worst first. */
export function formatDigest(reports: readonly DomainReport[], lang: Lang = "uk"): string {
  const weight = (r: DomainReport) => (r.problems.length ? -1000 + (r.daysLeft ?? 0) : (r.daysLeft ?? Number.POSITIVE_INFINITY));
  return [...reports].sort((a, b) => weight(a) - weight(b)).map((r) => formatReport(r, lang)).join("\n\n");
}
