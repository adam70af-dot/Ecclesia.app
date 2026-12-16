import {
  TeamDashboard,
  type ManagedChurch,
  type ApprovedMember,
  type TeamLeader,
} from "@/components/TeamDashboard";
import { createClient } from "@/lib/supabase/server";
import { parseLeaderSeatUsage } from "@/lib/leaderSeatUsage";
import { isManagerRole, managerRoles, type ManagerRole } from "@/lib/churchRoles";
import {
  filterTeamLeaders,
  normalizePendingMembers,
  type PendingChurchMember,
} from "@/lib/teamMembershipFilters";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { Suspense } from "react";

type ServerSupabaseClient = Awaited<ReturnType<typeof createClient>>;
type TeamRosterRow = {
  id: string;
  user_id: string;
  display_name: string | null;
  email: string | null;
  church_role: string;
  leader_role: TeamLeader["leader_role"];
  status: string;
};

export default function TeamPage() {
  return (
    <main className="flex-1">
      <section className="mx-auto max-w-6xl px-4 pt-12 sm:px-6 sm:pt-16">
        <p className="text-sm font-medium tracking-wide text-sage uppercase">
          Zarządzanie wspólnotą
        </p>
        <h1 className="mt-2 font-serif text-4xl text-sage-deep sm:text-5xl">
          Zespół &amp; Liderzy
        </h1>
        <p className="mt-3 max-w-2xl text-lg leading-8 text-sage-deep/75">
          Wspieraj osoby zaangażowane w życie Twojego kościoła i witaj nowych
          członków wspólnoty.
        </p>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-8 pb-20 sm:px-6">
        <Suspense fallback={<TeamLoading />}>
          <TeamData />
        </Suspense>
      </section>
    </main>
  );
}

async function TeamData() {
  await io();
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  if (authError) {
    return <DataError message={authError.message} />;
  }

  const { data: memberships, error: membershipsError } = await supabase
    .from("church_memberships")
    .select("church_id, church_role")
    .eq("user_id", user.id)
    .eq("status", "approved")
    .in("church_role", [...managerRoles]);

  if (membershipsError) {
    return <DataError message={membershipsError.message} />;
  }

  const managedMemberships = (memberships ?? []) as {
    church_id: string;
    church_role: ManagerRole;
  }[];
  const churchIds = [
    ...new Set(managedMemberships.map((membership) => membership.church_id)),
  ];

  if (churchIds.length === 0) {
    return (
      <AccessNotice>
        Ta strona jest dostępna dla pastora lub potwierdzonego lidera kościoła.
      </AccessNotice>
    );
  }

  const { data: churches, error: churchesError } = await supabase
    .from("churches")
    .select("id, name, city, plan_tier, max_leader_seats")
    .in("id", churchIds)
    .order("name");

  if (churchesError) {
    return <DataError message={churchesError.message} />;
  }

  if ((churches ?? []).length === 0) {
    return (
      <AccessNotice>
        Nie znaleziono kościoła z potwierdzonymi uprawnieniami do zarządzania
        zespołem.
      </AccessNotice>
    );
  }

  const churchData: ManagedChurch[] = await Promise.all(
    (churches ?? []).map(async (church) => {
      const [leaders, pendingResult, members, seatUsage] = await Promise.all([
        loadTeamLeaders(supabase, church.id),
        loadPendingMembers(supabase, church.id),
        loadApprovedMembers(supabase, church.id),
        loadLeaderSeatUsage(supabase, church.id, church.max_leader_seats),
      ]);

      const managerRole =
        managedMemberships.find(
          (membership) => membership.church_id === church.id,
        )?.church_role ?? "leader";

      return {
        id: church.id,
        name: church.name,
        city: church.city,
        planTier: church.plan_tier,
        maxLeaderSeats: seatUsage?.maxSeats ?? 0,
        managerRole,
        leaders: leaders.members,
        leadersError: leaders.error,
        pendingMembers: pendingResult.members,
        pendingMembersError: pendingResult.error,
        members: members.members,
        membersError: members.error,
        usedLeaderSeats: seatUsage?.usedSeats ?? null,
      };
    }),
  );

  return <TeamDashboard churches={churchData} />;
}

async function loadTeamLeaders(
  supabase: ServerSupabaseClient,
  churchId: string,
): Promise<{ members: TeamLeader[]; error: string | null }> {
  try {
    const { data, error } = await supabase.rpc("get_church_team_roster", {
      target_church_id: churchId,
    });

    if (error) {
      throw error;
    }
    if (!Array.isArray(data)) {
      throw new Error("Nieprawidłowa odpowiedź listy zespołu.");
    }
    const members = filterTeamLeaders(data as TeamRosterRow[]).map((row) => {
      if (!row.id || !row.user_id || !isManagerRole(row.church_role)) {
        throw new Error("Nieprawidłowy wpis listy zespołu.");
      }
      return {
        membership_id: row.id,
        user_id: row.user_id,
        first_name: row.display_name,
        last_name: null,
        email: row.email,
        church_role: row.church_role,
        leader_role: row.leader_role,
        status: row.status,
      };
    });
    return { members, error: null };
  } catch (error) {
    console.error(
      `Nie udało się pobrać zespołu dla kościoła ${churchId}:`,
      error,
    );
    return { members: [], error: "Nie udało się pobrać zespołu kościoła." };
  }
}

async function loadApprovedMembers(
  supabase: ServerSupabaseClient,
  churchId: string,
): Promise<{ members: ApprovedMember[]; error: string | null }> {
  try {
    const { data, error } = await supabase.rpc("get_church_approved_members", {
      target_church_id: churchId,
    });
    if (error) throw error;
    if (!Array.isArray(data)) throw new Error("Nieprawidłowa lista członków.");
    const rows = data as (ApprovedMember & { status: string })[];
    return { members: rows.filter((member) => member.status === "approved"), error: null };
  } catch (error) {
    console.error(`Nie udało się pobrać członków kościoła ${churchId}:`, error);
    return { members: [], error: "Nie udało się pobrać listy członków." };
  }
}

async function loadPendingMembers(
  supabase: ServerSupabaseClient,
  churchId: string,
): Promise<{ members: PendingChurchMember[]; error: string | null }> {
  try {
    const { data, error } = await supabase.rpc("get_church_pending_members", {
      target_church_id: churchId,
    });

    if (error) {
      throw error;
    }

    return { members: normalizePendingMembers(data), error: null };
  } catch (error) {
    console.error(
      `Nie udało się pobrać oczekujących członków dla kościoła ${churchId}:`,
      error,
    );
    return {
      members: [],
      error: "Nie udało się pobrać prawidłowej listy zgłoszeń. Spróbuj odświeżyć stronę.",
    };
  }
}

async function loadLeaderSeatUsage(
  supabase: ServerSupabaseClient,
  churchId: string,
  configuredMaxSeats: unknown,
): Promise<{ usedSeats: number; maxSeats: number } | null> {
  try {
    const { data, error } = await supabase.rpc(
      "get_church_leader_seat_usage",
      { target_church_id: churchId },
    );

    if (error) {
      console.error(
        `Nie udało się pobrać wykorzystania miejsc dla kościoła ${churchId}:`,
        error.message,
      );
      return null;
    }

    return parseLeaderSeatUsage(data, configuredMaxSeats);
  } catch (error) {
    console.error(
      `Nie udało się pobrać wykorzystania miejsc dla kościoła ${churchId}:`,
      error,
    );
    return null;
  }
}

function AccessNotice({ children }: { children: React.ReactNode }) {
  return (
    <p
      className="rounded-3xl border border-amber-200 bg-amber-50 p-5 text-sm leading-6 text-amber-950"
      role="status"
    >
      {children}
    </p>
  );
}

function DataError({ message }: { message: string }) {
  return (
    <p
      className="rounded-3xl border border-red-200 bg-red-50 p-5 text-sm text-red-800"
      role="alert"
    >
      Nie udało się wczytać danych zespołu: {message}
    </p>
  );
}

function TeamLoading() {
  return (
    <div className="space-y-5" aria-label="Ładowanie zespołu">
      <div className="h-52 animate-pulse rounded-3xl bg-card" />
      <div className="h-80 animate-pulse rounded-3xl bg-card" />
    </div>
  );
}
