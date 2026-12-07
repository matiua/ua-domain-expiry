import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { isUaDomain, parseWhois } from "../src/parse.ts";

const fixture = (name: string) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), "utf8");

test("reads expiry, registrar, statuses and nameservers from the domain block only", () => {
  const record = parseWhois(fixture("ok.txt"));
  assert.deepEqual(record, {
    domain: "example.com.ua",
    expires: "2027-03-01",
    created: "2012-03-01",
    registrar: "ua.example-registrar",
    status: ["clientTransferProhibited"],
    nameservers: ["ns1.example.net", "ns2.example.net"],
  });
});

test("contact blocks do not leak their created or status lines", () => {
  const record = parseWhois(fixture("ok.txt"))!;
  assert.equal(record.created, "2012-03-01");
  assert.ok(!record.status.includes("ok"));
});

test("keeps every status of a held domain", () => {
  assert.deepEqual(parseWhois(fixture("hold.txt"))!.status, ["clientHold", "redemptionPeriod"]);
});

test("returns null when the server has no such domain", () => {
  assert.equal(parseWhois(fixture("notfound.txt")), null);
  assert.equal(parseWhois(""), null);
});

test("handles CRLF replies", () => {
  assert.equal(parseWhois(fixture("hold.txt").replace(/\n/g, "\r\n"))!.expires, "2026-11-30");
});

test("recognises .ua domains and their second levels", () => {
  for (const ok of ["example.ua", "example.com.ua", "shop.kiev.ua", "a-b.org.ua"]) assert.ok(isUaDomain(ok), ok);
  for (const bad of ["example.com", "ua", ".ua", "-bad.com.ua", "exa mple.ua", "example.ua.com"]) assert.ok(!isUaDomain(bad), bad);
});
