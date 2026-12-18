"use client";

import { createClient } from "@/lib/supabase/client";
import { MembershipBadge } from "@/components/MembershipBadge";
import { getSeatUsagePercentage } from "@/lib/leaderSeatUsage";
import { isAdminRole, type ManagerRole } from "@/lib/churchRoles";
import type { PendingChurchMember } from "@/lib/teamMembershipFilters";
import { loadManagedTeams, mergeManagedTeams } from "@/lib/teamData";
import { useVisiblePolling } from "@/lib/useVisiblePolling";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

type LeaderRole = "media" | "events" | "community";

export type TeamLeader = {
  membership_id: string;
  user_id: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  church_role: ManagerRole;
  leader_role: LeaderRole | null;
  status: string;
};

export type ManagedChurch = {
  id: string;
  name: string;
  city: string | null;
  planTier: string | null;
  maxLeaderSeats: number;
  managerRole: ManagerRole;
  leaders: TeamLeader[];
  leadersError: string | null;
  pendingMembers: PendingChurchMember[];
  pendingMembersError: string | null;
  members: ApprovedMember[];
  membersError: string | null;
  usedLeaderSeats: number | null;
};

export type ApprovedMember = {
  id: string;
  display_name: string;
  email: string | null;
  church_role: string;
};

type TeamDashboardProps = {
  churches: ManagedChurch[];
  userId: string;
};

const leaderRoles: { value: LeaderRole; label: string }[] = [
  { value: "media", label: "Lider Mediów / Social Media" },
  { value: "events", label: "Lider Wydarzeń" },
  { value: "community", label: "Lider Społeczności" },
];

const planLabels: Record<string, string> = {
  free: "Bezpłatny",
  starter: "Startowy",
  standard: "Standard",
  premium: "Premium",
};

export function TeamDashboard({ churches: initialChurches, userId }: TeamDashboardProps) {
  const [churches, setChurches] = useState(initialChurches);
  const [syncError, setSyncError] = useState<string | null>(null);
  const refreshSequence = useRef(0);
  const activeActions = useRef(0);
  const sessionUserId = useRef<string | null>(userId);

  useEffect(() => {
    let active = true;
    refreshSequence.current += 1;
    queueMicrotask(() => {
      if (active && sessionUserId.current === userId) setChurches(initialChurches);
    });
    return () => { active = false; };
  }, [initialChurches, userId]);

  useEffect(() => {
    sessionUserId.current = userId;
    const { data: { subscription } } = createClient().auth.onAuthStateChange((_event, session) => {
      sessionUserId.current = session?.user.id ?? null;
      if (sessionUserId.current !== userId) {
        refreshSequence.current += 1;
        setChurches([]);
        setSyncError("Sesja użytkownika uległa zmianie.");
      }
    });
    return () => {
      refreshSequence.current += 1;
      subscription.unsubscribe();
    };
  }, [userId]);

  useVisiblePolling(async (signal) => {
    if (activeActions.current > 0) return;
    const requestId = ++refreshSequence.current;
    try {
      const supabase = createClient();
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error && error.name !== "AuthSessionMissingError") throw error;
      if (!user || user.id !== userId) {
        if (!signal.aborted && requestId === refreshSequence.current) setChurches([]);
        throw new Error("Sesja użytkownika uległa zmianie.");
      }
      const teams = await loadManagedTeams(supabase, userId);
      if (signal.aborted || requestId !== refreshSequence.current) return;
      const partialFailure = teams.some((team) =>
        team.leadersError || team.pendingMembersError || team.membersError || team.usedLeaderSeats === null,
      );
      setChurches((previous) => mergeManagedTeams(previous, teams));
      setSyncError(partialFailure ? "Część danych mogła nie zostać zaktualizowana." : null);
    } catch (error) {
      if (signal.aborted || requestId !== refreshSequence.current) return;
      console.error("Nie udało się odświeżyć zespołu.", error);
      setSyncError(error instanceof Error ? error.message : "Nie udało się odświeżyć zespołu.");
    }
  }, 30_000);

  function onWorkingChange(working: boolean) {
    activeActions.current += working ? 1 : -1;
    refreshSequence.current += 1;
  }

  return (
    <div className="space-y-8">
      {syncError ? (
        <p className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-900" role="alert">
          Nie udało się odświeżyć zespołu: {syncError}
        </p>
      ) : null}
      {churches.length === 0 ? (
        <p className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-900">
          Brak potwierdzonych uprawnień do zarządzania zespołem.
        </p>
      ) : null}
      {churches.map((church) => (
        <ChurchTeamPanel key={church.id} church={church} onWorkingChange={onWorkingChange} />
      ))}
    </div>
  );
}

function ChurchTeamPanel({ church, onWorkingChange }: {
  church: ManagedChurch;
  onWorkingChange: (working: boolean) => void;
}) {
  const router = useRouter();
  const { leaders, pendingMembers, usedLeaderSeats } = church;
  const [isRefreshing, startRefresh] = useTransition();
  const [pendingLeaderRoles, setPendingLeaderRoles] = useState<
    Partial<Record<string, LeaderRole>>
  >({});
  const [editingMembershipId, setEditingMembershipId] = useState<string | null>(
    null,
  );
  const [editedRole, setEditedRole] = useState<LeaderRole>("media");
  const [workingAction, setWorkingAction] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const isWorking = workingAction !== null || isRefreshing;

  function refreshTeam() {
    startRefresh(() => router.refresh());
  }

  const availableSeats =
    usedLeaderSeats === null ? null : church.maxLeaderSeats - usedLeaderSeats;
  const seatUsagePercent =
    usedLeaderSeats === null
      ? 0
      : getSeatUsagePercentage(usedLeaderSeats, church.maxLeaderSeats);
  const planLabel =
    planLabels[(church.planTier ?? "").toLowerCase()] ??
    church.planTier ??
    "nieznany";

  async function approveMember(
    member: PendingChurchMember,
    status: "approved" | "visitor",
  ) {
    const actionId = `${member.membership_id}:${status}`;
    setError(null);
    setNotice(null);
    onWorkingChange(true);
    setWorkingAction(actionId);

    try {
      const { error: approvalError } = await createClient().rpc(
        "approve_church_membership",
        {
          target_church_id: church.id,
          target_membership_id: member.membership_id,
          approved_status: status,
        },
      );

      if (approvalError) {
        throw new Error(approvalError.message);
      }

      setNotice(
        status === "approved"
          ? "Członkostwo zostało potwierdzone."
          : "Osoba została zatwierdzona jako sympatyk.",
      );
      refreshTeam();
    } catch (approvalError) {
      setError(
        approvalError instanceof Error
          ? approvalError.message
          : "Nie udało się zaktualizować członkostwa.",
      );
    } finally {
      setWorkingAction(null);
      onWorkingChange(false);
    }
  }

  async function approveLeader(member: PendingChurchMember) {
    const role = pendingLeaderRoles[member.membership_id];
    if (!role) {
      setError("Wybierz rolę lidera.");
      return;
    }

    setError(null);
    setNotice(null);
    onWorkingChange(true);
    setWorkingAction(`${member.membership_id}:leader`);

    try {
      const { error: approvalError } = await createClient().rpc(
        "approve_church_leader",
        {
          target_church_id: church.id,
          target_membership_id: member.membership_id,
          target_leader_role: role,
        },
      );

      if (approvalError) {
        throw new Error(approvalError.message);
      }

      setNotice("Osoba została zatwierdzona jako lider.");
      refreshTeam();
    } catch (approvalError) {
      setError(
        approvalError instanceof Error
          ? approvalError.message
          : "Nie udało się zatwierdzić lidera.",
      );
    } finally {
      setWorkingAction(null);
      onWorkingChange(false);
    }
  }

  async function rejectMember(member: PendingChurchMember) {
    if (!window.confirm("Odrzucić zgłoszenie do kościoła?")) {
      return;
    }

    setError(null);
    setNotice(null);
    onWorkingChange(true);
    setWorkingAction(`${member.membership_id}:reject`);

    try {
      const { error: rejectionError } = await createClient().rpc(
        "reject_church_membership",
        {
          target_church_id: church.id,
          target_membership_id: member.membership_id,
        },
      );

      if (rejectionError) {
        throw new Error(rejectionError.message);
      }

      setNotice("Zgłoszenie zostało odrzucone.");
      refreshTeam();
    } catch (rejectionError) {
      setError(
        rejectionError instanceof Error
          ? rejectionError.message
          : "Nie udało się odrzucić zgłoszenia.",
      );
    } finally {
      setWorkingAction(null);
      onWorkingChange(false);
    }
  }

  async function saveLeaderRole(leader: TeamLeader) {
    setError(null);
    setNotice(null);
    onWorkingChange(true);
    setWorkingAction(leader.membership_id);

    try {
      const { error: roleError } = await createClient().rpc(
        "update_church_leader_role",
        {
          target_church_id: church.id,
          target_membership_id: leader.membership_id,
          target_leader_role: editedRole,
        },
      );

      if (roleError) {
        throw new Error(roleError.message);
      }

      setEditingMembershipId(null);
      setNotice("Rola lidera została zaktualizowana.");
      refreshTeam();
    } catch (roleError) {
      setError(
        roleError instanceof Error
          ? roleError.message
          : "Nie udało się zmienić roli lidera.",
      );
    } finally {
      setWorkingAction(null);
      onWorkingChange(false);
    }
  }

  async function demoteLeader(leader: TeamLeader) {
    setError(null);
    setNotice(null);
    onWorkingChange(true);
    setWorkingAction(leader.membership_id);

    try {
      const { error: demotionError } = await createClient().rpc(
        "demote_church_leader",
        {
          target_church_id: church.id,
          target_membership_id: leader.membership_id,
        },
      );

      if (demotionError) {
        throw new Error(demotionError.message);
      }

      setNotice("Lider został przeniesiony do grona członków.");
      refreshTeam();
    } catch (demotionError) {
      setError(
        demotionError instanceof Error
          ? demotionError.message
          : "Nie udało się zmienić roli lidera.",
      );
    } finally {
      setWorkingAction(null);
      onWorkingChange(false);
    }
  }

  return (
    <section className="rounded-3xl border border-sage/15 bg-card p-5 shadow-sm sm:p-7">
      <div className="flex flex-col gap-2 border-b border-sage/15 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium tracking-wide text-sage uppercase">
            {church.city || "Twój kościół"}
          </p>
          <h2 className="mt-1 font-serif text-2xl text-sage-deep sm:text-3xl">
            {church.name}
          </h2>
        </div>
        <span className="self-start rounded-full bg-sage/10 px-3 py-1 text-xs font-medium text-sage-deep sm:self-auto">
          {isAdminRole(church.managerRole) ? "Pastor / Admin" : "Lider"}
        </span>
      </div>

      <section className="mt-6 rounded-3xl border border-sage/15 bg-white p-5">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="font-serif text-xl text-sage-deep">
            Stanowiska liderów
          </h3>
          {usedLeaderSeats === null ? (
            <p className="text-sm text-red-800" role="alert">
              Nie udało się pobrać wykorzystania stanowisk liderów. Odśwież stronę.
            </p>
          ) : (
            <p className="text-sm text-sage-deep/75">
              Wykorzystano {usedLeaderSeats} z {church.maxLeaderSeats} dostępnych
              stanowisk liderów w Pakiecie {planLabel}.
            </p>
          )}
        </div>
        {usedLeaderSeats !== null ? (
          <div
            className="mt-4 h-3 overflow-hidden rounded-full bg-sage/10"
            role="progressbar"
            aria-label="Wykorzystanie stanowisk liderów"
            aria-valuemin={0}
            aria-valuemax={church.maxLeaderSeats}
            aria-valuenow={Math.min(usedLeaderSeats, church.maxLeaderSeats)}
          >
            <div
              className="h-full rounded-full bg-emerald-600 transition-[width]"
              style={{ width: `${seatUsagePercent}%` }}
            />
          </div>
        ) : null}
      </section>

      {availableSeats !== null && availableSeats <= 1 ? (
        <aside className="mt-5 rounded-3xl border border-amber-200 bg-amber-50 p-5 text-amber-950">
          <h3 className="font-medium">
            Potrzebujesz więcej stanowisk dla nowych służb? Dokup paczkę +3
            liderów.
          </h3>
          <p className="mt-2 text-sm leading-6 text-amber-900/80">
            Aby rozszerzyć limit, skontaktuj się z administracją ecclesia.app.
          </p>
        </aside>
      ) : null}

      <section className="mt-8">
        <h3 className="font-serif text-2xl text-sage-deep">
          Zespół kościoła
        </h3>
        {church.leadersError ? (
          <p role="alert" className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800">
            {church.leadersError}
          </p>
        ) : leaders.length === 0 ? (
          <p className="mt-4 rounded-2xl bg-white px-4 py-3 text-sm text-sage-deep/70">
            Nie ma jeszcze przypisanych liderów ani pastora.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto rounded-2xl border border-sage/15 bg-white">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="bg-cream text-sage-deep">
                <tr>
                  <th className="px-4 py-3 font-medium">Imię i nazwisko / E-mail</th>
                  <th className="px-4 py-3 font-medium">Rola w kościele</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  {isAdminRole(church.managerRole) ? (
                    <th className="px-4 py-3 font-medium">Akcje</th>
                  ) : null}
                </tr>
              </thead>
              <tbody className="divide-y divide-sage/10">
                {leaders.map((leader) => {
                  const name = [leader.first_name, leader.last_name]
                    .map((part) => part?.trim())
                    .filter(Boolean)
                    .join(" ");
                  const currentRoleLabel =
                    isAdminRole(leader.church_role)
                      ? "Pastor / Admin"
                      : leaderRoles.find(
                            (role) => role.value === leader.leader_role,
                          )?.label ?? "Lider";

                  return (
                    <tr key={leader.membership_id || leader.user_id}>
                      <td className="px-4 py-4">
                        <p className="font-medium text-sage-deep">
                          {name || leader.email?.trim() || "Użytkownik"}
                        </p>
                        <p className="mt-1 text-xs text-sage-deep/65">
                          {leader.email?.trim() || "Brak adresu e-mail"}
                        </p>
                      </td>
                      <td className="px-4 py-4 text-sage-deep/80">
                        {editingMembershipId === leader.membership_id &&
                        !isAdminRole(leader.church_role) ? (
                          <select
                            value={editedRole}
                            onChange={(event) =>
                              setEditedRole(event.target.value as LeaderRole)
                            }
                            className="rounded-xl border border-sage/25 bg-white px-3 py-2"
                            aria-label="Rola lidera"
                          >
                            {leaderRoles.map((role) => (
                              <option key={role.value} value={role.value}>
                                {role.label}
                              </option>
                            ))}
                          </select>
                        ) : (
                          currentRoleLabel
                        )}
                      </td>
                      <td className="px-4 py-4">
                        <MembershipBadge
                          status="confirmed"
                          role={isAdminRole(leader.church_role) ? "church_admin" : "church_leader"}
                        />
                      </td>
                      {isAdminRole(church.managerRole) ? (
                        <td className="px-4 py-4">
                          {!isAdminRole(leader.church_role) ? (
                            <div className="flex flex-wrap gap-2">
                              {editingMembershipId === leader.membership_id ? (
                                <>
                                  <button
                                    type="button"
                                    disabled={isWorking}
                                    onClick={() => void saveLeaderRole(leader)}
                                    className="rounded-full bg-sage-deep px-3 py-2 text-xs font-medium text-cream disabled:opacity-60"
                                  >
                                    {workingAction === leader.membership_id
                                      ? "Zapisywanie…"
                                      : "Zapisz rolę"}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isWorking}
                                    onClick={() =>
                                      setEditingMembershipId(null)
                                    }
                                    className="rounded-full border border-sage/25 px-3 py-2 text-xs font-medium text-sage-deep"
                                  >
                                    Anuluj
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    disabled={isWorking}
                                    onClick={() => {
                                      setEditedRole(leader.leader_role ?? "media");
                                      setEditingMembershipId(
                                        leader.membership_id,
                                      );
                                    }}
                                    className="rounded-full border border-sage/25 px-3 py-2 text-xs font-medium text-sage-deep hover:bg-cream disabled:opacity-60"
                                  >
                                    Edytuj rolę
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isWorking}
                                    onClick={() => void demoteLeader(leader)}
                                    className="rounded-full border border-red-200 px-3 py-2 text-xs font-medium text-red-800 hover:bg-red-50 disabled:opacity-60"
                                  >
                                    {workingAction === leader.membership_id
                                      ? "Zapisywanie…"
                                      : "Zmień na członka"}
                                  </button>
                                </>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-sage-deep/55">
                              —
                            </span>
                          )}
                        </td>
                      ) : null}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="mt-8 border-t border-sage/15 pt-7">
        <h3 className="font-serif text-2xl text-sage-deep">Wszyscy członkowie wspólnoty</h3>
        {church.membersError ? (
          <p role="alert" className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800">
            {church.membersError}
          </p>
        ) : church.members.length === 0 ? (
          <p className="mt-4 rounded-2xl bg-white px-4 py-3 text-sm text-sage-deep/70">
            Brak zatwierdzonych członków.
          </p>
        ) : (
          <ul className="mt-4 space-y-2">
            {church.members.map((member) => (
              <li key={member.id} className="rounded-2xl bg-white px-4 py-3 text-sm text-sage-deep">
                {member.display_name || "Użytkownik"}{member.email ? ` · ${member.email}` : ""}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-8 border-t border-sage/15 pt-7">
        <h3 className="font-serif text-2xl text-sage-deep">
          Nowe zgłoszenia do wspólnoty
        </h3>
        {church.pendingMembersError ? (
          <p className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
            {church.pendingMembersError}
          </p>
        ) : pendingMembers.length === 0 ? (
          <p className="mt-4 rounded-2xl bg-white px-4 py-3 text-sm text-sage-deep/70">
            Brak osób oczekujących na potwierdzenie.
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {pendingMembers.map((member) => {
              const name = member.name;

              return (
                <li
                  key={member.membership_id}
                  className="flex flex-col gap-4 rounded-2xl border border-sage/15 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-medium text-sage-deep">
                      {name}
                    </p>
                    <p className="mt-1 text-sm text-sage-deep/70">
                      {[member.email, member.city].filter(Boolean).join(" · ")}
                    </p>
                    {member.requested_role === "sympathizer" ? (
                      <p className="mt-1 text-sm text-sage-deep/70">Preferowana relacja: sympatyk</p>
                    ) : null}
                    <span className="mt-2 inline-flex">
                      <MembershipBadge status="pending" role="member" />
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={isWorking}
                      onClick={() => void approveMember(member, "approved")}
                      className="rounded-full bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {workingAction === `${member.membership_id}:approved`
                        ? "Zatwierdzanie…"
                        : "Zatwierdź jako Członek"}
                    </button>
                    <button
                      type="button"
                      disabled={isWorking}
                      onClick={() => void approveMember(member, "visitor")}
                      className="rounded-full border border-sage/25 px-4 py-2 text-sm font-medium text-sage-deep hover:bg-cream disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {workingAction === `${member.membership_id}:visitor`
                        ? "Zapisywanie…"
                        : "Zatwierdź jako Sympatyk"}
                    </button>
                    {isAdminRole(church.managerRole) ? (
                      <>
                        <select
                          aria-label={`Rola lidera: ${name || member.email || "Użytkownik"}`}
                          value={pendingLeaderRoles[member.membership_id] ?? ""}
                          disabled={isWorking}
                          onChange={(event) => {
                            const role = leaderRoles.find(
                              (item) => item.value === event.target.value,
                            )?.value;
                            setPendingLeaderRoles((current) => ({
                              ...current,
                              [member.membership_id]: role,
                            }));
                          }}
                          className="rounded-xl border border-sage/25 bg-white px-3 py-2 text-sm text-sage-deep"
                        >
                          <option value="">Wybierz rolę lidera</option>
                          {leaderRoles.map((role) => (
                            <option key={role.value} value={role.value}>
                              {role.label}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          disabled={
                            isWorking ||
                            !pendingLeaderRoles[member.membership_id] ||
                            availableSeats === null ||
                            availableSeats <= 0
                          }
                          onClick={() => void approveLeader(member)}
                          className="rounded-full bg-sage-deep px-4 py-2 text-sm font-medium text-cream hover:bg-sage disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {workingAction === `${member.membership_id}:leader`
                            ? "Zatwierdzanie…"
                            : "Zatwierdź jako Lider"}
                        </button>
                        <button
                          type="button"
                          disabled={isWorking}
                          onClick={() => void rejectMember(member)}
                          className="rounded-full border border-red-200 px-4 py-2 text-sm font-medium text-red-800 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {workingAction === `${member.membership_id}:reject`
                            ? "Odrzucanie…"
                            : "Odrzuć"}
                        </button>
                      </>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {isAdminRole(church.managerRole) ? (
        <section className="mt-8 border-t border-sage/15 pt-7">
          <h3 className="font-serif text-2xl text-sage-deep">
            Zaproś nowego lidera
          </h3>
          <p className="mt-2 text-sm leading-6 text-sage-deep/70">
            Zapraszanie liderów e-mailem będzie dostępne wkrótce.
          </p>
        </section>
      ) : null}

      {error ? (
        <p
          className="mt-5 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800"
          role="alert"
        >
          {error}
        </p>
      ) : null}
      {notice ? (
        <p
          className="mt-5 rounded-2xl bg-sage/10 px-4 py-3 text-sm text-sage-deep"
          role="status"
        >
          {notice}
        </p>
      ) : null}
    </section>
  );
}
