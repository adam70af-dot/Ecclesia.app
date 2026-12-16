import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const ts = require("typescript");
const source = readFileSync(new URL("../lib/leaderSeatUsage.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ES2020 },
}).outputText;
const { getSeatUsagePercentage, parseLeaderSeatUsage } = await import(
  `data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`
);

test("handles scalar and row-based RPC responses", () => {
  assert.deepEqual(parseLeaderSeatUsage(2, 4), { usedSeats: 2, maxSeats: 4 });
  assert.deepEqual(parseLeaderSeatUsage([{ used_seats: "3", max_seats: "5" }], 4), {
    usedSeats: 3,
    maxSeats: 5,
  });
  assert.deepEqual(parseLeaderSeatUsage({ used_seats: 0 }, null), {
    usedSeats: 0,
    maxSeats: 4,
  });
});

test("rejects missing and malformed counts instead of showing NaN or zero", () => {
  for (const data of [[], null, {}, { used_seats: "bad" }, { used_seats: -1 }]) {
    assert.throws(() => parseLeaderSeatUsage(data, 4));
  }
  assert.throws(() => parseLeaderSeatUsage({ used_seats: 1, max_seats: "bad" }, 4));
});

test("rounds and bounds seat usage percentages", () => {
  assert.equal(getSeatUsagePercentage(1, 3), 33);
  assert.equal(getSeatUsagePercentage(7, 4), 100);
  assert.equal(getSeatUsagePercentage(1, 0), 0);
  assert.equal(getSeatUsagePercentage(NaN, 4), 0);
});
