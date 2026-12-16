export function filterTeamLeaders<T extends { status: string; church_role: string }>(
  rows: T[],
): T[] {
  return rows.filter(
    (row) =>
      row.status === "confirmed" &&
      (row.church_role === "church_admin" || row.church_role === "church_leader"),
  );
}

export function filterPendingMembers<T extends { status: string }>(rows: T[]): T[] {
  return rows.filter((row) => row.status === "pending");
}
