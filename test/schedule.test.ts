import assert from "node:assert/strict";
import { test } from "node:test";
import { daysLeft, expiryState, reminderStage, today } from "../src/schedule.ts";

test("today follows the time zone, not UTC", () => {
  // 22:30 UTC on 30 Nov is already 1 Dec in Kyiv (UTC+2).
  assert.equal(today(new Date("2026-11-30T22:30:00Z"), "Europe/Kyiv"), "2026-12-01");
  assert.equal(today(new Date("2026-11-30T22:30:00Z"), "UTC"), "2026-11-30");
});

test("counts whole days, negative once past", () => {
  assert.equal(daysLeft("2026-12-17", "2026-12-03"), 14);
  assert.equal(daysLeft("2026-12-03", "2026-12-03"), 0);
  assert.equal(daysLeft("2026-11-30", "2026-12-03"), -3);
  assert.equal(daysLeft("2027-03-01", "2027-02-28"), 1);
});

test("states", () => {
  assert.equal(expiryState(null, "2026-12-03"), "unknown");
  assert.equal(expiryState("2026-11-30", "2026-12-03"), "expired");
  assert.equal(expiryState("2026-12-06", "2026-12-03"), "urgent");
  assert.equal(expiryState("2026-12-20", "2026-12-03"), "soon");
  assert.equal(expiryState("2027-08-31", "2026-12-03"), "ok");
});

test("reminds exactly on the configured days and every day after expiry", () => {
  assert.equal(reminderStage("2026-12-17", "2026-12-03"), "d14");
  assert.equal(reminderStage("2026-12-16", "2026-12-03"), null);
  assert.equal(reminderStage("2026-12-03", "2026-12-03"), "d0");
  assert.equal(reminderStage("2026-11-30", "2026-12-03"), "expired:2026-12-03");
  assert.equal(reminderStage("2026-11-30", "2026-12-04"), "expired:2026-12-04");
  assert.equal(reminderStage("2026-12-10", "2026-12-03", [7]), "d7");
  assert.equal(reminderStage(null, "2026-12-03"), null);
});
