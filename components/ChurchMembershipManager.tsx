"use client";

import { createClient } from "@/lib/supabase/client";
import { isManagerRole } from "@/lib/churchRoles";
import {
  MembershipBadge,
  type MembershipBadgeRole,
  type MembershipBadgeStatus,
} from "@/components/MembershipBadge";
import { useRouter } from "next/navigation";
import { type FormEvent, useMemo, useState } from "react";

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

const statusDetails: Record<string, { label: string; className: string }> = {
  pending: {
    label: "Oczekujące na potwierdzenie",
    className: "bg-amber-100 text-amber-950",
  },
  approved: {
    label: "Potwierdzony członek",
    className: "bg-emerald-100 text-emerald-900",
  },
  sympathizer: {
    label: "Sympatyk",
    className: "bg-sky-100 text-sky-900",
  },
  visitor: {
    label: "Sympatyk",
    className: "bg-sky-100 text-sky-900",
  },
  rejected: {
    label: "Zgłoszenie odrzucone",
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
  requestError,
}: ChurchMembershipManagerProps) {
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
  const [notice, setNotice] = useState<string | null>(null);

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
      setMembershipError("Wybierz przynajmniej jeden kościół.");
      return;
    }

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
          "Nie udało się potwierdzić statusu dodanych członkostw. Odśwież stronę i sprawdź ich status.",
        );
        return;
      }

      setMemberships((current) => [...addedMemberships, ...current]);
      setSelectedChurchIds(new Set());
      setNotice(
        addedMemberships.length === 1
          ? "Kościół został dodany do Twojej listy."
          : `Dodano kościoły do Twojej listy (${addedMemberships.length}).`,
      );
      router.refresh();
    } catch (error) {
      setMembershipError(
        error instanceof Error
          ? error.message
          : "Nie udało się dodać kościoła. Spróbuj ponownie.",
      );
    } finally {
      setAdding(false);
    }
  }

  async function setPrimaryChurch(membershipId: string) {
    setMembershipError(null);
    setNotice(null);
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
      setNotice("Główny kościół domowy został zmieniony.");
      router.refresh();
    } catch (error) {
      setMembershipError(
        error instanceof Error
          ? error.message
          : "Nie udało się zmienić kościoła domowego.",
      );
    } finally {
      setWorkingMembershipId(null);
    }
  }

  async function confirmMembership(membershipId: string) {
    setMembershipError(null);
    setNotice(null);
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
      setNotice("Członkostwo zostało potwierdzone.");
      router.refresh();
    } catch (error) {
      setMembershipError(
        error instanceof Error
          ? error.message
          : "Nie udało się potwierdzić członkostwa.",
      );
    } finally {
      setWorkingMembershipId(null);
    }
  }

  return (
    <section className="mt-8 border-t border-sage/15 pt-7">
      <p className="text-sm font-medium tracking-wide text-sage uppercase">
        Twoje wspólnoty
      </p>
      <h2 className="mt-2 font-serif text-2xl text-sage-deep">
        Kościoły, w których uczestniczysz
      </h2>
      <p className="mt-2 text-sm leading-6 text-sage-deep/70">
        Dodaj kilka kościołów i wybierz jeden jako swój główny Kościół Domowy.
      </p>

      {memberships.length === 0 ? (
        <p className="mt-5 rounded-2xl bg-cream px-4 py-3 text-sm text-sage-deep/75">
          Nie masz jeszcze przypisanego kościoła.
        </p>
      ) : (
        <ul className="mt-5 space-y-3">
          {memberships.map((membership) => {
            const church = churches.find(
              (item) => item.id === membership.church_id,
            );
            const status =
              statusDetails[membership.status] ?? {
                label: membership.status,
                className: "bg-stone-100 text-stone-800",
              };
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
                      : "Kościół z listy"}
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
                        className={`rounded-full px-3 py-1 text-xs font-medium ${status.className}`}
                      >
                        {status.label}
                      </span>
                    )}
                    {membership.is_primary ? (
                      <span className="rounded-full bg-sage/15 px-3 py-1 text-xs font-medium text-sage-deep">
                        Główny Kościół Domowy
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
                      ? "Zapisywanie…"
                      : "Ustaw jako główny"}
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
            Dodaj kościół do swojej listy
          </h3>
          <fieldset className="mt-4">
            <legend className="text-sm font-medium text-sage-deep">
              Wybierz kościoły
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
              Jak określasz swoją relację z tym kościołem?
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
                Zgłoszenie do potwierdzenia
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
                Sympatyk
              </label>
            </div>
          </fieldset>

          <button
            type="submit"
            disabled={adding || selectedChurchIds.size === 0}
            className="mt-5 rounded-full bg-sage-deep px-5 py-3 text-sm font-medium text-cream transition-colors hover:bg-sage disabled:cursor-not-allowed disabled:opacity-60"
          >
            {adding ? "Dodawanie…" : "Dodaj wybrane kościoły"}
          </button>
        </form>
      ) : (
        <p className="mt-5 text-sm text-sage-deep/70">
          Masz już przypisane wszystkie kościoły z dostępnej listy.
        </p>
      )}

      {membershipError ? (
        <p
          className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800"
          role="alert"
        >
          {membershipError}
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
            Członkowie i zgłoszenia do Twoich kościołów
          </h2>
          <p className="mt-2 text-sm leading-6 text-sage-deep/70">
            Potwierdzaj osoby, które zgłosiły członkostwo.
          </p>
          {requestError ? (
            <p
              className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800"
              role="alert"
            >
              Nie udało się pobrać zgłoszeń: {requestError}
            </p>
          ) : visibleRequests.length === 0 ? (
            <p className="mt-4 rounded-2xl bg-white px-4 py-3 text-sm text-sage-deep/70">
              Brak oczekujących zgłoszeń.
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

                return (
                  <li
                    key={request.membership_id}
                    className="flex flex-col gap-3 rounded-2xl border border-sage/15 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="font-medium text-sage-deep">
                        {memberName || "Użytkownik"}
                      </p>
                      <p className="mt-1 text-sm text-sage-deep/70">
                        {[request.church_name, request.city]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                      <span
                        className={`mt-2 inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                          (statusDetails[request.status] ?? {
                            className: "bg-stone-100 text-stone-800",
                          }).className
                        }`}
                      >
                        {(statusDetails[request.status] ?? {
                          label: request.status,
                        }).label}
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
                          ? "Potwierdzanie…"
                          : "Potwierdź członkostwo"}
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
