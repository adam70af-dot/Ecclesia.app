import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const ts = require("typescript");
const source = readFileSync(new URL("../lib/teamMembershipFilters.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ES2020 },
}).outputText;
const { filterPendingMembers, filterTeamLeaders } = await import(
  `data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`
);

test("team includes only confirmed leaders and admins", () => {
  const rows = [
    { status: "confirmed", church_role: "church_admin" },
    { status: "confirmed", church_role: "church_leader" },
    { status: "pending", church_role: "church_leader" },
    { status: "confirmed", church_role: "member" },
    { status: "sympathizer", church_role: "church_admin" },
  ];
  assert.deepEqual(filterTeamLeaders(rows), rows.slice(0, 2));
});

test("pending list excludes confirmed members and sympathizers", () => {
  const rows = [
    { status: "pending" },
    { status: "confirmed" },
    { status: "sympathizer" },
  ];
  assert.deepEqual(filterPendingMembers(rows), [rows[0]]);
});
