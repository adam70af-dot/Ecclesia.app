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
const { filterPendingMembers, filterTeamLeaders, normalizePendingMembers } = await import(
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

test("normalizes alternate pending member fields without losing existing names", () => {
  assert.deepEqual(normalizePendingMembers([
    { id: "one", status: "pending", full_name: "Full", display_name: "Display", name: "Name", user_email: "mail" },
    { membership_id: "two", id: "other", status: "pending", first_name: "First", last_name: "Last", email: "email" },
    { id: "three", status: "pending", display_name: "Display" },
    { id: "four", status: "pending", name: "Name" },
    { id: "five", status: "pending" },
    { id: "six", status: "pending", profiles: { display_name: "Profile", email: "profile-mail" }, user_email: "alternate" },
    { id: "seven", status: "pending", display_name: "Direct", email: "direct-mail", profiles: { display_name: "Profile", email: "profile-mail" } },
    { status: "confirmed" },
  ]), [
    { membership_id: "one", status: "pending", name: "Full", email: "mail", city: "" },
    { membership_id: "two", status: "pending", name: "First Last", email: "email", city: "" },
    { membership_id: "three", status: "pending", name: "Display", email: "", city: "" },
    { membership_id: "four", status: "pending", name: "Name", email: "", city: "" },
    { membership_id: "five", status: "pending", name: "Nowy użytkownik", email: "", city: "" },
    { membership_id: "six", status: "pending", name: "Profile", email: "profile-mail", city: "" },
    { membership_id: "seven", status: "pending", name: "Direct", email: "direct-mail", city: "" },
  ]);
});

test("rejects malformed or ambiguous pending membership identifiers", () => {
  assert.throws(() => normalizePendingMembers([{ status: "pending" }]));
  assert.throws(() => normalizePendingMembers([
    { id: "same", status: "pending" },
    { membership_id: "same", status: "pending" },
  ]));
  assert.throws(() => normalizePendingMembers([null]));
});
