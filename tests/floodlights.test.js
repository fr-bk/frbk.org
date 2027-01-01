import test from "node:test";
import assert from "node:assert/strict";
import { floodlights } from "../src/lib/floodlights.js";

test("flaumlysa følgjer sola i Fiksdal gjennom året", () => {
  // Kontrolltider i UTC frå MET Sunrise 3.0 for 62.6170 N, 6.8579 E.
  // MET oppgir heile minutt. Tillat eit lite avvik mellom berekningane.
  const times = [
    ["2027-01-01", "09:03", "14:09"],
    ["2027-03-28", "05:08", "18:08"],
    ["2027-06-21", "01:31", "21:36"],
    ["2027-10-31", "07:03", "15:27"],
    ["2027-12-21", "09:03", "13:57"],
    ["2028-02-29", "06:38", "16:52"],
  ];
  for (const [day, rise, set] of times) {
    const time = (clock) => Date.parse(day + "T" + clock + ":00Z");
    const night = floodlights(new Date(time("00:00")));
    assert.equal(night.lit, true, day);
    assert.ok(Math.abs(night.next - time(rise)) < 90_000, day);
    const daylight = floodlights(new Date(night.next));
    assert.equal(daylight.lit, false, day);
    assert.ok(Math.abs(daylight.next - time(set)) < 90_000, day);
    assert.equal(floodlights(new Date(daylight.next - 1)).lit, false, day);
    assert.equal(floodlights(new Date(daylight.next)).lit, true, day);
  }
});

test("ei open side får nye soltider ved døgnskiftet", () => {
  const evening = floodlights(new Date("2027-12-31T23:59:59Z"));
  assert.equal(evening.lit, true);
  assert.equal(evening.next, Date.parse("2028-01-01T00:00:00Z"));
  const night = floodlights(new Date(evening.next));
  assert.equal(night.lit, true);
  assert.ok(night.next > evening.next);
  assert.equal(floodlights(new Date(night.next)).lit, false);
});
