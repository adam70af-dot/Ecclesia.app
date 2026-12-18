import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";

const ts = createRequire(import.meta.url)("typescript");
function compile(file, replacements = {}) {
  let source = ts.transpileModule(
    readFileSync(new URL(`../lib/${file}.ts`, import.meta.url), "utf8"),
    { compilerOptions: { module: ts.ModuleKind.ES2020 } },
  ).outputText;
  for (const [specifier, url] of Object.entries(replacements)) {
    source = source.replace(JSON.stringify(specifier), JSON.stringify(url));
  }
  return `data:text/javascript;base64,${Buffer.from(source).toString("base64")}`;
}

const roles = compile("churchRoles");
const seats = compile("leaderSeatUsage");
const filters = compile("teamMembershipFilters", { "./churchRoles": roles });
const { mergeManagedTeams } = await import(compile("teamData", {
  "@/lib/churchRoles": roles,
  "@/lib/leaderSeatUsage": seats,
  "@/lib/teamMembershipFilters": filters,
}));

const previous = {
  id: "church", managerRole: "leader",
  leaders: ["old leader"], leadersError: null,
  pendingMembers: ["old pending"], pendingMembersError: null,
  members: ["old member"], membersError: null,
  usedLeaderSeats: 2, maxLeaderSeats: 4,
};

test("keeps failed sections while applying successful updates", () => {
  const updated = {
    ...previous,
    leaders: [], leadersError: "failed",
    pendingMembers: ["new pending"],
    usedLeaderSeats: null, maxLeaderSeats: 0,
  };
  assert.deepEqual(mergeManagedTeams([previous], [updated]), [{
    ...previous,
    pendingMembers: ["new pending"],
  }]);
});

test("does not preserve old data when access or role changes", () => {
  const changedRole = {
    ...previous, managerRole: "media_leader",
    leaders: [], leadersError: "failed",
  };
  assert.deepEqual(mergeManagedTeams([previous], [changedRole]), [changedRole]);
  assert.deepEqual(mergeManagedTeams([previous], []), []);
});
