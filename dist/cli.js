#!/usr/bin/env node
import { checkDomain, isCritical, needsAttention } from "./check.js";
import { formatDigest } from "./format.js";
import { isUaDomain } from "./parse.js";
import { DEFAULT_REMIND_DAYS, DEFAULT_TIME_ZONE } from "./schedule.js";
import { sendTelegram } from "./telegram.js";
const HELP = `ua-domain-expiry: know before your .ua domain or its DNS dies

Usage:
  ua-domain-expiry <domain> [domain...] [options]

Options:
  --days 30,14,3,1,0   reminder days before expiry (expired domains remind daily)
  --tz Europe/Kyiv     time zone for "today"
  --lang uk|en         message language (default uk)
  --telegram           send a message when something needs attention
                       (needs TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID)
  --always             with --telegram, send even when nothing is due
  --no-dns             skip the nameserver check
  --json               print reports as JSON
  --whois-host HOST    another whois server (allows non-.ua domains)
  -h, --help           this help

Exit codes: 0 fine, 1 usage or delivery error, 2 expired, 3 days or less, or broken.`;
function fail(message) {
    process.stderr.write(`${message}\n`);
    process.exit(1);
}
function parseArgs(argv) {
    const args = { domains: [], days: [...DEFAULT_REMIND_DAYS], tz: DEFAULT_TIME_ZONE, lang: "uk", telegram: false, always: false, dns: true, json: false };
    for (let i = 0; i < argv.length; i++) {
        const arg = argv[i];
        const value = () => argv[++i] ?? fail(`${arg} needs a value`);
        if (arg === "-h" || arg === "--help") {
            process.stdout.write(`${HELP}\n`);
            process.exit(0);
        }
        else if (arg === "--days") {
            const list = value().split(",").map((d) => Number(d.trim()));
            if (!list.length || list.some((d) => !Number.isInteger(d) || d < 0 || d > 365))
                fail("--days takes whole numbers from 0 to 365, comma separated");
            args.days = list;
        }
        else if (arg === "--tz") {
            args.tz = value();
            try {
                new Intl.DateTimeFormat("en", { timeZone: args.tz });
            }
            catch {
                fail(`unknown time zone: ${args.tz}`);
            }
        }
        else if (arg === "--lang") {
            const lang = value();
            if (lang !== "uk" && lang !== "en")
                fail("--lang is uk or en");
            args.lang = lang;
        }
        else if (arg === "--telegram")
            args.telegram = true;
        else if (arg === "--always")
            args.always = true;
        else if (arg === "--no-dns")
            args.dns = false;
        else if (arg === "--json")
            args.json = true;
        else if (arg === "--whois-host")
            args.whoisHost = value();
        else if (arg.startsWith("-"))
            fail(`unknown option ${arg}\n\n${HELP}`);
        else
            args.domains.push(...arg.split(/[\s,]+/).filter(Boolean));
    }
    if (!args.domains.length)
        fail(HELP);
    if (!args.whoisHost) {
        const wrong = args.domains.filter((d) => !isUaDomain(d));
        if (wrong.length)
            fail(`not a .ua domain: ${wrong.join(", ")} (use --whois-host for other zones)`);
    }
    return args;
}
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function main() {
    const args = parseArgs(process.argv.slice(2));
    const reports = [];
    for (const [i, domain] of args.domains.entries()) {
        // whois.ua limits request rate; a short gap keeps lists of domains polite.
        if (i > 0)
            await pause(1500);
        reports.push(await checkDomain(domain, {
            timeZone: args.tz,
            remindDays: args.days,
            skipDns: !args.dns,
            whois: args.whoisHost ? { host: args.whoisHost } : {},
        }));
    }
    process.stdout.write(args.json ? `${JSON.stringify(reports, null, 2)}\n` : `${formatDigest(reports, args.lang)}\n`);
    if (args.telegram) {
        const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
        const chatId = process.env.TELEGRAM_CHAT_ID?.trim();
        if (!token || !chatId)
            fail("--telegram needs TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID in the environment");
        const due = args.always ? reports : reports.filter(needsAttention);
        if (due.length) {
            try {
                await sendTelegram({ token, chatId }, formatDigest(due, args.lang));
            }
            catch (error) {
                fail(error instanceof Error ? error.message : String(error));
            }
        }
    }
    process.exitCode = reports.some(isCritical) ? 2 : 0;
}
main().catch((error) => fail(error instanceof Error ? error.stack ?? error.message : String(error)));
