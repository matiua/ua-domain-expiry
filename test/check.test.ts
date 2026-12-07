import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { checkDomain, isCritical, needsAttention } from "../src/check.ts";
import type { DnsClient } from "../src/dns.ts";
import { formatDigest, formatReport } from "../src/format.ts";

const fixture = (name: string) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), "utf8");
const NOW = new Date("2027-02-15T09:00:00Z"); // 14 days before example.com.ua expires

/** Every nameserver answers, except the hosts listed as dead (they have no address). */
const dns = (dead: string[] = []): DnsClient => ({
  lookup: async (host) => (dead.includes(host) ? [] : ["192.0.2.53"]),
  soa: async () => {},
});
const timeoutDns: DnsClient = { lookup: async () => ["192.0.2.53"], soa: async () => Promise.reject(Object.assign(new Error("t"), { code: "ETIMEOUT" })) };

test("a healthy domain on a reminder day", async () => {
  const report = await checkDomain("Example.com.ua", { now: NOW, query: async () => fixture("ok.txt"), dns: dns() });
  assert.equal(report.domain, "example.com.ua");
  assert.equal(report.daysLeft, 14);
  assert.equal(report.state, "soon");
  assert.equal(report.stage, "d14");
  assert.deepEqual(report.problems, []);
  assert.ok(needsAttention(report));
  assert.ok(!isCritical(report));
  assert.equal(formatReport(report), "example.com.ua: спливає через 14 днів (2027-03-01)");
  assert.equal(formatReport(report, "en"), "example.com.ua: expires in 14 days (2027-03-01)");
});

test("a quiet day needs no message", async () => {
  const report = await checkDomain("example.com.ua", { now: new Date("2026-12-01T09:00:00Z"), query: async () => fixture("ok.txt"), dns: dns() });
  assert.equal(report.stage, null);
  assert.ok(!needsAttention(report));
});

test("dead nameservers are a problem even when the domain is paid", async () => {
  const report = await checkDomain("example.com.ua", { now: new Date("2026-12-01T09:00:00Z"), query: async () => fixture("ok.txt"), dns: timeoutDns });
  assert.deepEqual(report.problems, ["dns_down"]);
  assert.ok(needsAttention(report) && isCritical(report));
  assert.match(formatReport(report), /DNS: не відповідає 2 з 2 серверів \(ns1\.example\.net: ETIMEOUT, ns2\.example\.net: ETIMEOUT\)/);
});

test("one dead nameserver out of two is a warning, not critical", async () => {
  const report = await checkDomain("example.com.ua", { now: new Date("2026-12-01T09:00:00Z"), query: async () => fixture("ok.txt"), dns: dns(["ns2.example.net"]) });
  assert.deepEqual(report.problems, ["dns_partial"]);
  assert.deepEqual(report.nameservers[1], { host: "ns2.example.net", ok: false, error: "no address" });
  assert.ok(needsAttention(report) && !isCritical(report));
});

test("an expired domain on hold", async () => {
  const report = await checkDomain("held.ua", { now: new Date("2026-12-03T09:00:00Z"), query: async () => fixture("hold.txt"), skipDns: true });
  assert.deepEqual(report.problems, ["expired", "danger_status"]);
  assert.equal(report.stage, "expired:2026-12-03");
  assert.equal(formatReport(report), "held.ua: термін сплив 3 дні тому (2026-11-30)\nСтатус у реєстрі: clientHold, redemptionPeriod");
});

test("whois failures are reported, not thrown", async () => {
  const report = await checkDomain("example.com.ua", { query: async () => Promise.reject(new Error("ECONNREFUSED")) });
  assert.deepEqual(report.problems, ["whois_failed"]);
  assert.equal(formatReport(report, "en"), "example.com.ua: whois.ua did not answer (ECONNREFUSED)");
  const missing = await checkDomain("nosuchdomain-xyz.com.ua", { query: async () => fixture("notfound.txt") });
  assert.deepEqual(missing.problems, ["whois_failed"]);
});

test("the digest puts broken domains first", async () => {
  const fine = await checkDomain("example.com.ua", { now: NOW, query: async () => fixture("ok.txt"), dns: dns() });
  const broken = await checkDomain("held.ua", { now: NOW, query: async () => fixture("hold.txt"), skipDns: true });
  assert.ok(formatDigest([fine, broken]).startsWith("held.ua"));
});
