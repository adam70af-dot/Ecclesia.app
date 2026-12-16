import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const ts = require("typescript");
const source = readFileSync(new URL("../lib/teamMembershipFilters.ts", import.meta.url), "utf8");
const rolesSource = readFileSync(new URL("../lib/churchRoles.ts", import.meta.url), "utf8");
const rolesCompiled = ts.transpileModule(rolesSource, {
  compilerOptions: { module: ts.ModuleKind.ES2020 },
}).outputText;
const rolesUrl = `data:text/javascript;base64,${Buffer.from(rolesCompiled).toString("base64")}`;
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ES2020 },
}).outputText.replace('"./churchRoles"', JSON.stringify(rolesUrl));
const { filterPendingMembers, filterTeamLeaders, normalizePendingMembers } = await import(
  `data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`
);

test("team includes only approved leaders and admins", () => {
  const rows = [
    { status: "approved", church_role: "church_admin" },
    { status: "approved", church_role: "leader" },
    { status: "pending", church_role: "leader" },
    { status: "approved", church_role: "member" },
    { status: "sympathizer", church_role: "church_admin" },
    { status: "approved", church_role: "media_leader" },
    { status: "approved", church_role: "admin" },
    { status: "confirmed", church_role: "leader" },
  ];
  assert.deepEqual(filterTeamLeaders(rows), [rows[0], rows[1], rows[5], rows[6]]);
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
    { membership_id: "one", status: "pending", name: "Full", email: "mail", city: "", requested_role: "" },
    { membership_id: "two", status: "pending", name: "First Last", email: "email", city: "", requested_role: "" },
    { membership_id: "three", status: "pending", name: "Display", email: "", city: "", requested_role: "" },
    { membership_id: "four", status: "pending", name: "Name", email: "", city: "", requested_role: "" },
    { membership_id: "five", status: "pending", name: "Nowy użytkownik", email: "", city: "", requested_role: "" },
    { membership_id: "six", status: "pending", name: "Profile", email: "profile-mail", city: "", requested_role: "" },
    { membership_id: "seven", status: "pending", name: "Direct", email: "direct-mail", city: "", requested_role: "" },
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
