"use client";

import { createClient } from "@/lib/supabase/client";
import { isManagerRole } from "@/lib/churchRoles";
import {
  MembershipBadge,
  type MembershipBadgeRole,
  type MembershipBadgeStatus,
} from "@/components/MembershipBadge";
import { useLanguage } from "@/context/LanguageContext";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { useVisiblePolling } from "@/lib/useVisiblePolling";

type ChurchOption = {
  id: string;
  name: string;
  city: string;
};

export type ChurchMembership = {
  id: string;
  user_id: string;
  church_id: string;
  status: string;
  is_primary: boolean;
  church_role: string;
  role_in_church: string;
  leader_role: string | null;
};

export type MembershipRequest = {
  membership_id: string;
  church_id: string;
  church_name: string;
  member_id: string;
  first_name: string | null;
  last_name: string | null;
  city: string | null;
  status: string;
};

type ChurchMembershipManagerProps = {
  userId: string;
  churches: ChurchOption[];
  initialMemberships: ChurchMembership[];
  initialRequests: MembershipRequest[];
  requestError: string | null;
};

type MembershipStatus = "pending" | "sympathizer";

const statusDetails: Record<
  string,
  { translationKey: string; className: string }
> = {
  pending: {
    translationKey: "profilePage.membershipPending",
    className: "bg-amber-100 text-amber-950",
  },
  approved: {
    translationKey: "profilePage.membershipApproved",
    className: "bg-emerald-100 text-emerald-900",
  },
  sympathizer: {
    translationKey: "profilePage.membershipSympathizer",
    className: "bg-sky-100 text-sky-900",
  },
  visitor: {
    translationKey: "profilePage.membershipSympathizer",
    className: "bg-sky-100 text-sky-900",
  },
  rejected: {
    translationKey: "profilePage.membershipRejected",
    className: "bg-red-100 text-red-900",
  },
};

function getBadgeStatus(status: string, role: string): MembershipBadgeStatus | null {
  if (status === "approved" && role === "sympathizer") {
    return "visitor";
  }

  if (status === "approved") {
    return "confirmed";
  }
  if (status === "pending") {
    return "pending";
  }

  return null;
}

function getBadgeRole(role: string, status: string): MembershipBadgeRole {
  if (
    status === "approved" &&
    isManagerRole(role)
  ) {
    return role === "admin" || role === "church_admin" ? "church_admin" : "church_leader";
  }

  return "member";
}

export function ChurchMembershipManager({
  userId,
  churches,
  initialMemberships,
  initialRequests,
  requestError: initialRequestError,
}: ChurchMembershipManagerProps) {
  const { t } = useLanguage();
  const router = useRouter();
  const [memberships, setMemberships] = useState(initialMemberships);
  const [requests, setRequests] = useState(initialRequests);
  const [selectedChurchIds, setSelectedChurchIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [newStatus, setNewStatus] = useState<MembershipStatus>("pending");
  const [adding, setAdding] = useState(false);
  const [workingMembershipId, setWorkingMembershipId] = useState<string | null>(
    null,
  );
  const [membershipError, setMembershipError] = useState<string | null>(null);
  const [requestError, setRequestError] = useState(initialRequestError);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const refreshSequence = useRef(0);

  useEffect(() => () => { refreshSequence.current += 1; }, [userId]);

  useVisiblePolling(async (signal) => {
    if (adding || workingMembershipId) return;
    const requestId = ++refreshSequence.current;
    const supabase = createClient();
    const [membershipResult, requestResult] = await Promise.all([
      supabase.from("church_memberships")
        .select("id, user_id, church_id, status, is_primary, church_role, leader_role, role_in_church")
        .eq("user_id", userId).abortSignal(signal),
      supabase.rpc("get_church_membership_requests").abortSignal(signal),
    ]);
    if (signal.aborted || requestId !== refreshSequence.current) return;
    if (membershipResult.error) {
      setSyncError(membershipResult.error.message);
    } else {
      setMemberships((membershipResult.data ?? []) as ChurchMembership[]);
      setSyncError(null);
    }
    if (requestResult.error) {
      setRequestError(requestResult.error.message);
    } else {
      setRequests((requestResult.data ?? []) as MembershipRequest[]);
      setRequestError(null);
    }
  });

  const existingChurchIds = useMemo(
    () => new Set(memberships.map((membership) => membership.church_id)),
    [memberships],
  );
  const availableChurches = churches.filter(
    (church) => !existingChurchIds.has(church.id),
  );
  const managedChurchIds = new Set(
    memberships
      .filter(
        (membership) =>
          membership.status === "approved" &&
          isManagerRole(membership.church_role),
      )
      .map((membership) => membership.church_id),
  );
  const visibleRequests = requests.filter((request) =>
    managedChurchIds.has(request.church_id),
  );

  function toggleChurch(churchId: string) {
    setSelectedChurchIds((current) => {
      const next = new Set(current);

      if (next.has(churchId)) {
        next.delete(churchId);
      } else {
        next.add(churchId);
      }

      return next;
    });
    setMembershipError(null);
    setNotice(null);
  }

  async function handleAddChurches(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMembershipError(null);
    setNotice(null);

    const churchIds = [...selectedChurchIds].filter(
      (churchId) => !existingChurchIds.has(churchId),
    );

    if (churchIds.length === 0) {
      setMembershipError(t("profilePage.chooseChurch"));
      return;
    }

    refreshSequence.current += 1;
    setAdding(true);

    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("church_memberships")
        .insert(
          churchIds.map((churchId) => ({
            user_id: userId,
            church_id: churchId,
            status: "pending",
            is_primary: false,
            church_role: "member",
            leader_role: null,
            role_in_church: newStatus === "sympathizer" ? "sympathizer" : "member",
          })),
        )
        .select("id, user_id, church_id, status, is_primary, church_role, leader_role, role_in_church");

      if (error) {
        setMembershipError(error.message);
        return;
      }

      const addedMemberships = (data ?? []) as ChurchMembership[];
      if (
        addedMemberships.length !== churchIds.length ||
        addedMemberships.some(
          (membership) =>
            membership.user_id !== userId ||
            !churchIds.includes(membership.church_id) ||
            membership.status !== "pending" ||
            membership.church_role !== "member" ||
            membership.role_in_church !== (newStatus === "sympathizer" ? "sympathizer" : "member") ||
            membership.leader_role !== null ||
            membership.is_primary,
        )
      ) {
        setMembershipError(
          t("profilePage.membershipAddVerifyError"),
        );
        return;
      }

      setMemberships((current) => [...addedMemberships, ...current]);
      setSelectedChurchIds(new Set());
      setNotice(
        addedMemberships.length === 1
          ? t("profilePage.membershipAddedOne")
          : `${t("profilePage.membershipAddedMany")} (${addedMemberships.length}).`,
      );
      router.refresh();
    } catch (error) {
      setMembershipError(
        error instanceof Error
          ? error.message
          : t("profilePage.membershipAddError"),
      );
    } finally {
      setAdding(false);
    }
  }

  async function setPrimaryChurch(membershipId: string) {
    setMembershipError(null);
    setNotice(null);
    refreshSequence.current += 1;
    setWorkingMembershipId(membershipId);

    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("set_primary_church_membership", {
        membership_id: membershipId,
      });

      if (error) {
        setMembershipError(error.message);
        return;
      }

      setMemberships((current) =>
        current.map((membership) => ({
          ...membership,
          is_primary: membership.id === membershipId,
        })),
      );
      setNotice(t("profilePage.primaryChurchChanged"));
      router.refresh();
    } catch (error) {
      setMembershipError(
        error instanceof Error
          ? error.message
          : t("profilePage.primaryChurchChangeError"),
      );
    } finally {
      setWorkingMembershipId(null);
    }
  }

  async function confirmMembership(membershipId: string) {
    setMembershipError(null);
    setNotice(null);
    refreshSequence.current += 1;
    setWorkingMembershipId(membershipId);

    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("confirm_church_membership", {
        membership_id: membershipId,
      });

      if (error) {
        setMembershipError(error.message);
        return;
      }

      setRequests((current) =>
        current.map((request) =>
          request.membership_id === membershipId
            ? { ...request, status: "approved" }
            : request,
        ),
      );
      setNotice(t("profilePage.membershipConfirmed"));
      router.refresh();
    } catch (error) {
      setMembershipError(
        error instanceof Error
          ? error.message
          : t("profilePage.membershipConfirmError"),
      );
    } finally {
      setWorkingMembershipId(null);
    }
  }

  return (
    <section className="mt-8 border-t border-sage/15 pt-7">
      <p className="text-sm font-medium tracking-wide text-sage uppercase">
        {t("profilePage.communitiesEyebrow")}
      </p>
      <h2 className="mt-2 font-serif text-2xl text-sage-deep">
        {t("profilePage.churchesTitle")}
      </h2>
      <p className="mt-2 text-sm leading-6 text-sage-deep/70">
        {t("profilePage.churchesDescription")}
      </p>

      {memberships.length === 0 ? (
        <p className="mt-5 rounded-2xl bg-cream px-4 py-3 text-sm text-sage-deep/75">
          {t("profilePage.noChurches")}
        </p>
      ) : (
        <ul className="mt-5 space-y-3">
          {memberships.map((membership) => {
            const church = churches.find(
              (item) => item.id === membership.church_id,
            );
            const status = statusDetails[membership.status];
            const badgeStatus = getBadgeStatus(membership.status, membership.church_role);

            return (
              <li
                key={membership.id}
                className="flex flex-col gap-3 rounded-2xl border border-sage/15 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-medium text-sage-deep">
                    {church
                      ? `${church.name} (${church.city})`
                      : t("profilePage.unknownChurch")}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {badgeStatus ? (
                      <MembershipBadge
                        status={badgeStatus}
                        role={getBadgeRole(
                          membership.church_role,
                          membership.status,
                        )}
                      />
                    ) : (
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          status?.className ?? "bg-stone-100 text-stone-800"
                        }`}
                      >
                        {status ? t(status.translationKey) : membership.status}
                      </span>
                    )}
                    {membership.is_primary ? (
                      <span className="rounded-full bg-sage/15 px-3 py-1 text-xs font-medium text-sage-deep">
                        {t("profilePage.primaryChurch")}
                      </span>
                    ) : null}
                  </div>
                </div>
                {!membership.is_primary ? (
                  <button
                    type="button"
                    disabled={workingMembershipId !== null}
                    onClick={() => void setPrimaryChurch(membership.id)}
                    className="self-start rounded-full border border-sage/30 px-4 py-2 text-sm font-medium text-sage-deep hover:bg-sage/10 disabled:cursor-not-allowed disabled:opacity-60 sm:self-auto"
                  >
                    {workingMembershipId === membership.id
                      ? t("profilePage.saving")
                      : t("profilePage.setAsPrimary")}
                  </button>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}

      {availableChurches.length > 0 ? (
        <form
          className="mt-6 rounded-3xl border border-sage/15 bg-card p-5 sm:p-6"
          onSubmit={handleAddChurches}
        >
          <h3 className="font-serif text-xl text-sage-deep">
            {t("profilePage.addChurchTitle")}
          </h3>
          <fieldset className="mt-4">
            <legend className="text-sm font-medium text-sage-deep">
              {t("profilePage.chooseChurches")}
            </legend>
            <div className="mt-2 max-h-64 space-y-2 overflow-y-auto rounded-2xl border border-sage/15 bg-white p-3">
              {availableChurches.map((church) => (
                <label
                  key={church.id}
                  className="flex items-center gap-3 rounded-xl px-2 py-2 text-sm text-sage-deep hover:bg-cream"
                >
                  <input
                    type="checkbox"
                    checked={selectedChurchIds.has(church.id)}
                    onChange={() => toggleChurch(church.id)}
                    className="h-4 w-4 rounded border-sage/40 accent-sage-deep"
                  />
                  <span>
                    {church.name} ({church.city})
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="mt-4">
            <legend className="text-sm font-medium text-sage-deep">
              {t("profilePage.relationshipQuestion")}
            </legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              <label className="flex items-center gap-3 rounded-2xl border border-sage/20 bg-white px-4 py-3 text-sm text-sage-deep">
                <input
                  type="radio"
                  name="membership-status"
                  value="pending"
                  checked={newStatus === "pending"}
                  onChange={() => setNewStatus("pending")}
                  className="accent-sage-deep"
                />
                {t("profilePage.requestStatusOption")}
              </label>
              <label className="flex items-center gap-3 rounded-2xl border border-sage/20 bg-white px-4 py-3 text-sm text-sage-deep">
                <input
                  type="radio"
                  name="membership-status"
                  value="sympathizer"
                  checked={newStatus === "sympathizer"}
                  onChange={() => setNewStatus("sympathizer")}
                  className="accent-sage-deep"
                />
                {t("profilePage.membershipSympathizer")}
              </label>
            </div>
          </fieldset>

          <button
            type="submit"
            disabled={adding || selectedChurchIds.size === 0}
            className="mt-5 rounded-full bg-sage-deep px-5 py-3 text-sm font-medium text-cream transition-colors hover:bg-sage disabled:cursor-not-allowed disabled:opacity-60"
          >
            {adding
              ? t("profilePage.adding")
              : t("profilePage.addSelected")}
          </button>
        </form>
      ) : (
        <p className="mt-5 text-sm text-sage-deep/70">
          {t("profilePage.allChurchesAssigned")}
        </p>
      )}

      {membershipError || syncError ? (
        <p
          className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800"
          role="alert"
        >
          {membershipError ?? syncError}
        </p>
      ) : null}
      {notice ? (
        <p
          className="mt-4 rounded-2xl bg-sage/10 px-4 py-3 text-sm text-sage-deep"
          role="status"
        >
          {notice}
        </p>
      ) : null}

      {managedChurchIds.size > 0 ? (
        <section className="mt-8 rounded-3xl border border-sage/15 bg-card p-5 sm:p-6">
          <h2 className="font-serif text-2xl text-sage-deep">
            {t("profilePage.membersAndRequests")}
          </h2>
          <p className="mt-2 text-sm leading-6 text-sage-deep/70">
            {t("profilePage.confirmMemberDescription")}
          </p>
          {requestError ? (
            <p
              className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800"
              role="alert"
            >
              {t("profilePage.requestLoadError")} {requestError}
            </p>
          ) : visibleRequests.length === 0 ? (
            <p className="mt-4 rounded-2xl bg-white px-4 py-3 text-sm text-sage-deep/70">
              {t("profilePage.noPendingRequests")}
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {visibleRequests.map((request) => {
                const memberName = [
                  request.first_name,
                  request.last_name,
                ]
                  .filter(Boolean)
                  .join(" ");
                const requestStatus = statusDetails[request.status];

                return (
                  <li
                    key={request.membership_id}
                    className="flex flex-col gap-3 rounded-2xl border border-sage/15 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="font-medium text-sage-deep">
                        {memberName || t("profilePage.unknownUser")}
                      </p>
                      <p className="mt-1 text-sm text-sage-deep/70">
                        {[request.church_name, request.city]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                      <span
                        className={`mt-2 inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                          (requestStatus ?? {
                            className: "bg-stone-100 text-stone-800",
                          }).className
                        }`}
                      >
                        {requestStatus
                          ? t(requestStatus.translationKey)
                          : request.status}
                      </span>
                    </div>
                    {request.status === "pending" ? (
                      <button
                        type="button"
                        disabled={workingMembershipId !== null}
                        onClick={() =>
                          void confirmMembership(request.membership_id)
                        }
                        className="self-start rounded-full bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60 sm:self-auto"
                      >
                        {workingMembershipId === request.membership_id
                          ? t("profilePage.confirming")
                          : t("profilePage.confirmMembership")}
                      </button>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      ) : null}
    </section>
  );
}
