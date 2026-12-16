export type MembershipBadgeStatus = "confirmed" | "visitor" | "pending";
export type MembershipBadgeRole =
  | "member"
  | "church_leader"
  | "church_admin";

type MembershipBadgeProps = {
  status: MembershipBadgeStatus;
  role: MembershipBadgeRole;
};

const statusDetails: Record<
  MembershipBadgeStatus,
  { label: string; className: string }
> = {
  confirmed: {
    label: "✓ Potwierdzony członek",
    className:
      "bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1",
  },
  visitor: {
    label: "🤝 Sympatyk",
    className: "bg-blue-100 text-blue-800 border border-blue-300",
  },
  pending: {
    label: "⏳ Oczekuje na zatwierdzenie",
    className: "bg-amber-100 text-amber-800 border border-amber-300",
  },
};

export function MembershipBadge({ status, role }: MembershipBadgeProps) {
  const details = statusDetails[status];

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <span
        className={`rounded-full px-3 py-1 text-xs font-medium ${details.className}`}
      >
        {details.label}
      </span>
      {role === "church_admin" || role === "church_leader" ? (
        <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-100 px-3 py-1 text-xs font-medium text-amber-900">
          👑 Pastor / Lider
        </span>
      ) : null}
    </span>
  );
}
