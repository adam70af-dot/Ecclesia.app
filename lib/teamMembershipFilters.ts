import { isManagerRole } from "./churchRoles";

export function filterTeamLeaders<T extends { status: string; church_role: string }>(
  rows: T[],
): T[] {
  return rows.filter(
    (row) =>
      row.status === "approved" && isManagerRole(row.church_role),
  );
}

export function filterPendingMembers<T extends { status: string }>(rows: T[]): T[] {
  return rows.filter((row) => row.status === "pending");
}

export type PendingChurchMember = {
  membership_id: string;
  name: string;
  email: string;
  city: string;
  requested_role: string;
  status: string;
};

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function normalizePendingMembers(data: unknown): PendingChurchMember[] {
  if (!Array.isArray(data)) {
    throw new Error("Nieprawidłowa odpowiedź listy oczekujących członków.");
  }

  const rows = data.map((item: unknown) => {
    if (!isRecord(item)) {
      throw new Error("Nieprawidłowy wpis na liście oczekujących członków.");
    }
    const row = item;
    if (typeof row.status !== "string") {
      throw new Error("Brak statusu oczekującego członkostwa.");
    }
    return { row, status: row.status };
  });

  const ids = new Set<string>();
  return filterPendingMembers(rows).map(({ row, status }) => {
    const id = text(row.membership_id) || text(row.id);
    if (!id || ids.has(id)) {
      throw new Error("Brak lub powtórzenie identyfikatora członkostwa.");
    }
    ids.add(id);

    const profile = isRecord(row.profiles) ? row.profiles : {};
    const splitName = [text(row.first_name), text(row.last_name)]
      .filter(Boolean)
      .join(" ");
    return {
      membership_id: id,
      name:
        text(row.full_name) ||
        text(row.display_name) ||
        text(profile.display_name) ||
        text(row.name) ||
        splitName ||
        "Nowy użytkownik",
      email: text(row.email) || text(profile.email) || text(row.user_email),
      city: text(row.city),
      requested_role: text(row.role),
      status,
    };
  });
}
