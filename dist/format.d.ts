import type { DomainReport } from "./check.ts";
export type Lang = "uk" | "en";
/** Human summary of one report, a few lines, no markup. */
export declare function formatReport(r: DomainReport, lang?: Lang): string;
/** One message for several domains, worst first. */
export declare function formatDigest(reports: readonly DomainReport[], lang?: Lang): string;
