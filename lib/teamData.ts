import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import type { ApprovedMember, ManagedChurch, TeamLeader } from "@/components/TeamDashboard";
import { isManagerRole, managerRoles } from "@/lib/churchRoles";
import { parseLeaderSeatUsage } from "@/lib/leaderSeatUsage";
import { filterTeamLeaders, normalizePendingMembers } from "@/lib/teamMembershipFilters";

type Client = SupabaseClient<Database>;

export function mergeManagedTeams(previous: ManagedChurch[], teams: ManagedChurch[]): ManagedChurch[] {
  return teams.map((team) => {
    const old = previous.find((item) => item.id === team.id && item.managerRole === team.managerRole);
    if (!old) return team;
    return {
      ...team,
      leaders: team.leadersError ? old.leaders : team.leaders,
      leadersError: team.leadersError ? old.leadersError : null,
      pendingMembers: team.pendingMembersError ? old.pendingMembers : team.pendingMembers,
      pendingMembersError: team.pendingMembersError ? old.pendingMembersError : null,
      members: team.membersError ? old.members : team.members,
      membersError: team.membersError ? old.membersError : null,
      usedLeaderSeats: team.usedLeaderSeats ?? old.usedLeaderSeats,
      maxLeaderSeats: team.usedLeaderSeats === null ? old.maxLeaderSeats : team.maxLeaderSeats,
    };
  });
}

export async function loadManagedTeams(supabase: Client, userId: string): Promise<ManagedChurch[]> {
  const { data: memberships, error: membershipsError } = await supabase
    .from("church_memberships").select("church_id, church_role")
    .eq("user_id", userId).eq("status", "approved").in("church_role", [...managerRoles]);
  if (membershipsError) throw membershipsError;

  const managed = (memberships ?? []).filter(
    (membership): membership is typeof membership & { church_id: string } =>
      typeof membership.church_id === "string",
  );
  const churchIds = [...new Set(managed.map((membership) => membership.church_id))];
  if (churchIds.length === 0) return [];

  const { data: churches, error: churchesError } = await supabase.from("churches")
    .select("id, name, city, plan_tier, max_leader_seats")
    .in("id", churchIds).order("name");
  if (churchesError) throw churchesError;

  return Promise.all((churches ?? []).map(async (church) => {
    const [leadersResult, pendingResult, membersResult, seatResult] = await Promise.all([
      supabase.rpc("get_church_team_roster", { target_church_id: church.id }),
      supabase.rpc("get_church_pending_members", { target_church_id: church.id }),
      supabase.rpc("get_church_approved_members", { target_church_id: church.id }),
      supabase.rpc("get_church_leader_seat_usage", { target_church_id: church.id }),
    ]);

    let leaders: TeamLeader[] = [];
    let leadersError: string | null = null;
    try {
      if (leadersResult.error) throw leadersResult.error;
      if (!Array.isArray(leadersResult.data)) throw new Error("Nieprawidłowa odpowiedź listy zespołu.");
      leaders = filterTeamLeaders(leadersResult.data).map((row) => {
        if (!row.id || !row.user_id || !isManagerRole(row.church_role) ||
          (row.leader_role !== null && row.leader_role !== "media" &&
            row.leader_role !== "events" && row.leader_role !== "community")) {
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
    } catch (error) {
      console.error(`Nie udało się pobrać zespołu dla kościoła ${church.id}:`, error);
      leadersError = "Nie udało się pobrać zespołu kościoła.";
    }

    let pendingMembers: ManagedChurch["pendingMembers"] = [];
    let pendingMembersError: string | null = null;
    try {
      if (pendingResult.error) throw pendingResult.error;
      pendingMembers = normalizePendingMembers(pendingResult.data);
    } catch (error) {
      console.error(`Nie udało się pobrać oczekujących członków dla kościoła ${church.id}:`, error);
      pendingMembersError = "Nie udało się pobrać prawidłowej listy zgłoszeń. Spróbuj odświeżyć stronę.";
    }

    let members: ApprovedMember[] = [];
    let membersError: string | null = null;
    try {
      if (membersResult.error) throw membersResult.error;
      if (!Array.isArray(membersResult.data)) throw new Error("Nieprawidłowa lista członków.");
      members = membersResult.data.filter((member) => member.status === "approved");
    } catch (error) {
      console.error(`Nie udało się pobrać członków kościoła ${church.id}:`, error);
      membersError = "Nie udało się pobrać listy członków.";
    }

    let seatUsage: { usedSeats: number; maxSeats: number } | null = null;
    try {
      if (seatResult.error) throw seatResult.error;
      seatUsage = parseLeaderSeatUsage(seatResult.data, church.max_leader_seats);
    } catch (error) {
      console.error(`Nie udało się pobrać wykorzystania miejsc dla kościoła ${church.id}:`, error);
    }
    const managerRole = managed.find((membership) => membership.church_id === church.id)?.church_role;
    if (!managerRole || !isManagerRole(managerRole)) {
      throw new Error("Nieprawidłowa rola zarządzającego.");
    }
    return {
      id: church.id,
      name: church.name,
      city: church.city,
      planTier: church.plan_tier,
      maxLeaderSeats: seatUsage?.maxSeats ?? 0,
      managerRole,
      leaders,
      leadersError,
      pendingMembers,
      pendingMembersError,
      members,
      membersError,
      usedLeaderSeats: seatUsage?.usedSeats ?? null,
    };
  }));
}
