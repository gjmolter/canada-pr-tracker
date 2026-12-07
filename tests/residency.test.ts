import assert from "node:assert/strict";
import test from "node:test";
import { outsideCalendarDays, parseDate, toISODate } from "../src/lib/dateUtils";
import { runIntegrityChecks } from "../src/lib/integrity";
import {
  buildDayFlags,
  calculateCitizenshipEligibility,
  calculatePRStatus,
  minPrWindowSum,
} from "../src/lib/residency";
import { parseBackup, serializeBackup } from "../src/lib/storage";
import type { TrackerState, Trip } from "../src/lib/types";

function day(value: string): Date {
  const parsed = parseDate(value);
  assert.ok(parsed);
  return parsed;
}

function trip(overrides: Partial<Trip> = {}): Trip {
  return {
    id: "fixture-trip",
    departureDate: "2026-01-01",
    returnDate: "2026-01-05",
    abroadPrTreatment: "none",
    ...overrides,
  };
}

test("invalid date inputs do not become calculation dates", () => {
  assert.equal(parseDate(""), null);
  assert.equal(parseDate("not-a-date"), null);
});

test("departure and return dates are excluded from outside days", () => {
  assert.deepEqual(
    outsideCalendarDays(day("2026-01-01"), day("2026-01-05")).map(toISODate),
    ["2026-01-02", "2026-01-03", "2026-01-04"],
  );
});

test("same-day and next-day returns have no outside calendar days", () => {
  assert.equal(outsideCalendarDays(day("2026-01-01"), day("2026-01-01")).length, 0);
  assert.equal(outsideCalendarDays(day("2026-01-01"), day("2026-01-02")).length, 0);
});

test("leap day remains a single calendar day", () => {
  assert.deepEqual(
    outsideCalendarDays(day("2024-02-28"), day("2024-03-01")).map(toISODate),
    ["2024-02-29"],
  );
});

test("daylight-saving changes do not change the calendar date sequence", () => {
  assert.deepEqual(
    outsideCalendarDays(day("2026-03-07"), day("2026-03-10")).map(toISODate),
    ["2026-03-08", "2026-03-09"],
  );
});

test("days before arrival have no credit", () => {
  assert.deepEqual(buildDayFlags(day("2025-12-31"), [], day("2026-01-01")), {
    date: day("2025-12-31"), prCredit: 0, physicalCanadaCitizenship: false,
  });
});

test("trip boundaries retain credit while an ordinary absence does not", () => {
  const arrival = day("2025-01-01");
  assert.equal(buildDayFlags(day("2026-01-01"), [trip()], arrival).prCredit, 1);
  assert.equal(buildDayFlags(day("2026-01-02"), [trip()], arrival).prCredit, 0);
  assert.equal(buildDayFlags(day("2026-01-05"), [trip()], arrival).prCredit, 1);
});

test("the existing employer-treatment model distinguishes the two credits", () => {
  const flags = buildDayFlags(day("2026-01-02"), [trip({ abroadPrTreatment: "canadian_employer" })], day("2025-01-01"));
  assert.equal(flags.prCredit, 1);
  assert.equal(flags.physicalCanadaCitizenship, false);
});

test("overlapping trips retain the model's conservative treatment", () => {
  const flags = buildDayFlags(day("2026-01-02"), [
    trip({ id: "credit", abroadPrTreatment: "crown_employee" }),
    trip({ id: "absence" }),
  ], day("2025-01-01"));
  assert.equal(flags.prCredit, 0);
  assert.equal(flags.physicalCanadaCitizenship, false);
});

test("partial history counts each present day once", () => {
  const result = minPrWindowSum([
    trip({ departureDate: "2026-01-02", returnDate: "2026-01-08" }),
  ], day("2026-01-01"), day("2026-01-10"));
  assert.equal(result.minSum, 5);
  assert.equal(toISODate(result.worstWindowEnd!), "2026-01-10");
});

test("PR calculation rejects missing and future arrival dates", () => {
  assert.equal(calculatePRStatus([], { arrivalDate: "", prDate: null }, day("2026-01-01")), null);
  assert.equal(calculatePRStatus([], { arrivalDate: "2026-02-01", prDate: null }, day("2026-01-01")), null);
});

test("citizenship calculation requires a PR date", () => {
  assert.equal(calculateCitizenshipEligibility([], { arrivalDate: "2020-01-01", prDate: null }, day("2026-01-01")), null);
});

test("the existing temporary-credit cap and post-PR days are preserved", () => {
  const result = calculateCitizenshipEligibility([], {
    arrivalDate: "2020-01-01", prDate: "2022-01-01",
  }, day("2022-01-03"));
  assert.ok(result);
  assert.equal(result.tempCreditUsed, 365);
  assert.equal(result.totalEligibleDays, 368);
  assert.equal(result.daysRemaining, 727);
});

test("backup export and import preserve the complete model", () => {
  const state: TrackerState = {
    profile: { arrivalDate: "2020-01-01", prDate: "2022-01-01" }, trips: [trip()],
  };
  assert.deepEqual(parseBackup(serializeBackup(state)), state);
  assert.equal(parseBackup("{broken"), null);
  assert.equal(parseBackup('{"version":999,"state":{}}'), null);
});

test("integrity warnings for overlaps remain visible", () => {
  const messages = runIntegrityChecks({ arrivalDate: "2025-01-01", prDate: null }, [trip({ id: "one" }), trip({ id: "two" })]);
  assert.ok(messages.some(message => message.id === "overlap-one-two" && message.severity === "warning"));
});
