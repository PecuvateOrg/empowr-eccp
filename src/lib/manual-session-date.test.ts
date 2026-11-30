import { test } from "node:test";
import assert from "node:assert/strict";
import { isoDate } from "./efn-staffing";

test("UK dates are read as day/month/year", () => {
  assert.equal(isoDate("26/10/2026"), "2026-10-26");
  assert.equal(isoDate("3/1/2027"), "2027-01-03");
  assert.equal(isoDate("2026-10-26"), "2026-10-26");
  assert.equal(isoDate("Oct 26"), "Oct 26");
});
