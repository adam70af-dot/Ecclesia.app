"use client";

import { createClient } from "@/lib/supabase/client";
import { MembershipBadge } from "@/components/MembershipBadge";
import { getSeatUsagePercentage } from "@/lib/leaderSeatUsage";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

type ChurchRole = "church_admin" | "church_leader";
type LeaderRole = "media" | "events" | "community";

export type TeamLeader = {
  membership_id: string;
  user_id: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  church_role: ChurchRole;
  leader_role: LeaderRole | null;
  status: string;
};

export type PendingChurchMember = {
  membership_id: string;
  user_id: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  city: string | null;
  status: string;
};

export type ManagedChurch = {
  id: string;
  name: string;
  city: string | null;
  planTier: string | null;
  maxLeaderSeats: number;
  managerRole: ChurchRole;
  leaders: TeamLeader[];
  pendingMembers: PendingChurchMember[];
  usedLeaderSeats: number | null;
};

type TeamDashboardProps = {
  churches: ManagedChurch[];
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

export function TeamDashboard({ churches }: TeamDashboardProps) {
  return (
    <div className="space-y-8">
      {churches.map((church) => (
        <ChurchTeamPanel key={church.id} church={church} />
      ))}
    </div>
  );
}

function ChurchTeamPanel({ church }: { church: ManagedChurch }) {
  const router = useRouter();
  const [leaders, setLeaders] = useState(church.leaders);
  const [pendingMembers, setPendingMembers] = useState(church.pendingMembers);
  const [pendingLeaderRoles, setPendingLeaderRoles] = useState<
    Partial<Record<string, LeaderRole>>
  >({});
  const [usedLeaderSeats, setUsedLeaderSeats] = useState(
    church.usedLeaderSeats,
  );
  const [invitationEmail, setInvitationEmail] = useState("");
  const [invitationRole, setInvitationRole] = useState<LeaderRole>("media");
  const [editingMembershipId, setEditingMembershipId] = useState<string | null>(
    null,
  );
  const [editedRole, setEditedRole] = useState<LeaderRole>("media");
  const [workingAction, setWorkingAction] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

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

  async function handleInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setWorkingAction("invite");

    try {
      const response = await fetch("/api/dashboard/team/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          churchId: church.id,
          email: invitationEmail,
          leaderRole: invitationRole,
        }),
      });
      const result = (await response.json()) as {
        error?: string;
        message?: string;
      };

      if (!response.ok) {
        throw new Error(result.error ?? "Nie udało się wysłać zaproszenia.");
      }

      setUsedLeaderSeats((current) => (current === null ? null : current + 1));
      setInvitationEmail("");
      setNotice(result.message ?? "Zaproszenie zostało wysłane.");
      router.refresh();
    } catch (inviteError) {
      setError(
        inviteError instanceof Error
          ? inviteError.message
          : "Nie udało się wysłać zaproszenia.",
      );
    } finally {
      setWorkingAction(null);
    }
  }

  async function approveMember(
    member: PendingChurchMember,
    status: "confirmed" | "visitor",
  ) {
    const actionId = `${member.membership_id}:${status}`;
    setError(null);
    setNotice(null);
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

      setPendingMembers((current) =>
        current.filter(
          (pendingMember) =>
            pendingMember.membership_id !== member.membership_id,
        ),
      );
      setNotice(
        status === "confirmed"
          ? "Członkostwo zostało potwierdzone."
          : "Osoba została zatwierdzona jako sympatyk.",
      );
      router.refresh();
    } catch (approvalError) {
      setError(
        approvalError instanceof Error
          ? approvalError.message
          : "Nie udało się zaktualizować członkostwa.",
      );
    } finally {
      setWorkingAction(null);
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

      setPendingMembers((current) =>
        current.filter((item) => item.membership_id !== member.membership_id),
      );
      setLeaders((current) => [
        ...current,
        {
          membership_id: member.membership_id,
          user_id: member.user_id,
          first_name: member.first_name,
          last_name: member.last_name,
          email: member.email,
          church_role: "church_leader",
          leader_role: role,
          status: "confirmed",
        },
      ]);
      setUsedLeaderSeats((current) => (current === null ? null : current + 1));
      setNotice("Osoba została zatwierdzona jako lider.");
      router.refresh();
    } catch (approvalError) {
      setError(
        approvalError instanceof Error
          ? approvalError.message
          : "Nie udało się zatwierdzić lidera.",
      );
    } finally {
      setWorkingAction(null);
    }
  }

  async function rejectMember(member: PendingChurchMember) {
    if (!window.confirm("Odrzucić zgłoszenie i usunąć przypisanie do kościoła?")) {
      return;
    }

    setError(null);
    setNotice(null);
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

      setPendingMembers((current) =>
        current.filter((item) => item.membership_id !== member.membership_id),
      );
      setNotice("Zgłoszenie zostało odrzucone.");
      router.refresh();
    } catch (rejectionError) {
      setError(
        rejectionError instanceof Error
          ? rejectionError.message
          : "Nie udało się odrzucić zgłoszenia.",
      );
    } finally {
      setWorkingAction(null);
    }
  }

  async function saveLeaderRole(leader: TeamLeader) {
    setError(null);
    setNotice(null);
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

      setLeaders((current) =>
        current.map((item) =>
          item.membership_id === leader.membership_id
            ? { ...item, leader_role: editedRole }
            : item,
        ),
      );
      setEditingMembershipId(null);
      setNotice("Rola lidera została zaktualizowana.");
      router.refresh();
    } catch (roleError) {
      setError(
        roleError instanceof Error
          ? roleError.message
          : "Nie udało się zmienić roli lidera.",
      );
    } finally {
      setWorkingAction(null);
    }
  }

  async function demoteLeader(leader: TeamLeader) {
    setError(null);
    setNotice(null);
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

      setLeaders((current) =>
        current.filter((item) => item.membership_id !== leader.membership_id),
      );
      setUsedLeaderSeats((current) =>
        current === null ? null : Math.max(0, current - 1),
      );
      setNotice("Lider został przeniesiony do grona członków.");
      router.refresh();
    } catch (demotionError) {
      setError(
        demotionError instanceof Error
          ? demotionError.message
          : "Nie udało się zmienić roli lidera.",
      );
    } finally {
      setWorkingAction(null);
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
          {church.managerRole === "church_admin" ? "Pastor / Admin" : "Lider"}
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
        <p className="mt-2 text-xs text-sage-deep/60">
          Oczekujące zaproszenia również rezerwują stanowisko.
        </p>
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
        {leaders.length === 0 ? (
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
                  {church.managerRole === "church_admin" ? (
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
                    leader.church_role === "church_admin"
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
                        leader.church_role === "church_leader" ? (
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
                          role={leader.church_role}
                        />
                      </td>
                      {church.managerRole === "church_admin" ? (
                        <td className="px-4 py-4">
                          {leader.church_role === "church_leader" ? (
                            <div className="flex flex-wrap gap-2">
                              {editingMembershipId === leader.membership_id ? (
                                <>
                                  <button
                                    type="button"
                                    disabled={workingAction !== null}
                                    onClick={() => void saveLeaderRole(leader)}
                                    className="rounded-full bg-sage-deep px-3 py-2 text-xs font-medium text-cream disabled:opacity-60"
                                  >
                                    {workingAction === leader.membership_id
                                      ? "Zapisywanie…"
                                      : "Zapisz rolę"}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={workingAction !== null}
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
                                    disabled={workingAction !== null}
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
                                    disabled={workingAction !== null}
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
        <h3 className="font-serif text-2xl text-sage-deep">
          Nowe zgłoszenia do wspólnoty
        </h3>
        {pendingMembers.length === 0 ? (
          <p className="mt-4 rounded-2xl bg-white px-4 py-3 text-sm text-sage-deep/70">
            Brak osób oczekujących na potwierdzenie.
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {pendingMembers.map((member) => {
              const name = [member.first_name, member.last_name]
                .map((part) => part?.trim())
                .filter(Boolean)
                .join(" ");

              return (
                <li
                  key={member.membership_id}
                  className="flex flex-col gap-4 rounded-2xl border border-sage/15 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-medium text-sage-deep">
                      {name || member.email?.trim() || "Użytkownik"}
                    </p>
                    <p className="mt-1 text-sm text-sage-deep/70">
                      {[member.email, member.city].filter(Boolean).join(" · ")}
                    </p>
                    <span className="mt-2 inline-flex">
                      <MembershipBadge status="pending" role="member" />
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={workingAction !== null}
                      onClick={() => void approveMember(member, "confirmed")}
                      className="rounded-full bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {workingAction === `${member.membership_id}:confirmed`
                        ? "Zatwierdzanie…"
                        : "Zatwierdź jako Członek"}
                    </button>
                    <button
                      type="button"
                      disabled={workingAction !== null}
                      onClick={() => void approveMember(member, "visitor")}
                      className="rounded-full border border-sage/25 px-4 py-2 text-sm font-medium text-sage-deep hover:bg-cream disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {workingAction === `${member.membership_id}:visitor`
                        ? "Zapisywanie…"
                        : "Zatwierdź jako Sympatyk"}
                    </button>
                    {church.managerRole === "church_admin" ? (
                      <>
                        <select
                          aria-label={`Rola lidera: ${name || member.email || "Użytkownik"}`}
                          value={pendingLeaderRoles[member.membership_id] ?? ""}
                          disabled={workingAction !== null}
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
                            workingAction !== null ||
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
                          disabled={workingAction !== null}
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

      {church.managerRole === "church_admin" ? (
        <section className="mt-8 border-t border-sage/15 pt-7">
          <h3 className="font-serif text-2xl text-sage-deep">
            Zaproś nowego lidera
          </h3>
          <p className="mt-2 text-sm leading-6 text-sage-deep/70">
            Zaproszona osoba otrzyma wiadomość e-mail i po jej przyjęciu zostanie
            dodana do zespołu.
          </p>
          <form
            className="mt-4 grid gap-3 rounded-2xl border border-sage/15 bg-white p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
            onSubmit={handleInvite}
          >
            <div>
              <label
                htmlFor={`invite-email-${church.id}`}
                className="mb-1 block text-sm font-medium text-sage-deep"
              >
                E-mail
              </label>
              <input
                id={`invite-email-${church.id}`}
                type="email"
                autoComplete="email"
                required
                value={invitationEmail}
                onChange={(event) => setInvitationEmail(event.target.value)}
                className="w-full rounded-xl border border-sage/25 bg-white px-3 py-2.5 text-sage-deep outline-none focus:ring-2 focus:ring-sage/30"
              />
            </div>
            <div>
              <label
                htmlFor={`invite-role-${church.id}`}
                className="mb-1 block text-sm font-medium text-sage-deep"
              >
                Rola
              </label>
              <select
                id={`invite-role-${church.id}`}
                value={invitationRole}
                onChange={(event) =>
                  setInvitationRole(event.target.value as LeaderRole)
                }
                className="w-full rounded-xl border border-sage/25 bg-white px-3 py-2.5 text-sage-deep"
              >
                {leaderRoles.map((role) => (
                  <option key={role.value} value={role.value}>
                    {role.label}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              disabled={
                workingAction !== null ||
                availableSeats === null ||
                availableSeats <= 0
              }
              className="rounded-full bg-sage-deep px-5 py-3 text-sm font-medium text-cream transition-colors hover:bg-sage disabled:cursor-not-allowed disabled:opacity-50"
            >
              {workingAction === "invite"
                ? "Wysyłanie…"
                : availableSeats === null
                  ? "Stanowiska niedostępne"
                  : availableSeats <= 0
                  ? "Brak wolnych stanowisk"
                  : "Wyślij zaproszenie"}
            </button>
          </form>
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
