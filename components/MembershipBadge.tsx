import { useLanguage } from "@/context/LanguageContext";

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
  { translationKey: string; className: string }
> = {
  confirmed: {
    translationKey: "profilePage.badgeConfirmed",
    className:
      "bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1",
  },
  visitor: {
    translationKey: "profilePage.badgeSympathizer",
    className: "bg-blue-100 text-blue-800 border border-blue-300",
  },
  pending: {
    translationKey: "profilePage.badgePending",
    className: "bg-amber-100 text-amber-800 border border-amber-300",
  },
};

export function MembershipBadge({ status, role }: MembershipBadgeProps) {
  const { t } = useLanguage();
  const details = statusDetails[status];

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <span
        className={`rounded-full px-3 py-1 text-xs font-medium ${details.className}`}
      >
        {t(details.translationKey)}
      </span>
      {role === "church_admin" || role === "church_leader" ? (
        <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-100 px-3 py-1 text-xs font-medium text-amber-900">
          👑 {t("profilePage.leaderBadge")}
        </span>
      ) : null}
    </span>
  );
}
