import "server-only";

import type { CalendarEvent } from "@/components/CalendarExplorer";
import type { EventChurch } from "@/components/AddEventModal";
import { formatEventDateTime } from "@/lib/formatEventDateTime";
import { isManagerRole } from "@/lib/churchRoles";
import { createClient } from "@/lib/supabase/server";

type ChurchMembership = {
  church_id: string;
  church_role: string;
};

function parseChurch(value: unknown): CalendarEvent["churches"] {
  const church: unknown = Array.isArray(value) ? value[0] ?? null : value;
  if (church === null) return null;
  if (typeof church !== "object" || !("name" in church) || !("city" in church) ||
    (church.name !== null && typeof church.name !== "string") ||
    (church.city !== null && typeof church.city !== "string")) {
    throw new Error("Invalid calendar church data.");
  }
  return { name: church.name, city: church.city };
}

export async function loadCalendarData() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError && authError.name !== "AuthSessionMissingError") throw authError;

  let memberships: ChurchMembership[] = [];
  if (user) {
    const { data, error } = await supabase.from("church_memberships")
      .select("church_id, church_role").eq("user_id", user.id).eq("status", "approved");
    if (error) throw error;
    memberships = (data ?? []) as ChurchMembership[];
  }

  const isSuperAdmin = user?.app_metadata?.role === "super_admin";
  const memberChurchIds = [...new Set(memberships.map((membership) => membership.church_id))];
  const managedChurchIds = [...new Set(
    memberships.filter((membership) => isManagerRole(membership.church_role))
      .map((membership) => membership.church_id),
  )];
  let managedChurches: EventChurch[] = [];
  if (user && managedChurchIds.length > 0) {
    const { data, error } = await supabase.from("churches")
      .select("id, name, city").in("id", managedChurchIds).order("name");
    if (error) throw error;
    managedChurches = (data ?? []) as EventChurch[];
  }

  const { data, error } = await supabase.from("events")
    .select("id, title, description, category, event_date, end_date, address, city, church_id, created_by, visibility, language_code, has_translation, translation_languages, churches(name, city)")
    .order("event_date", { ascending: true });
  if (error) throw error;

  const events = (data ?? [])
    .filter((event) => {
      const visibility = event.visibility || "global";
      return visibility !== "internal" || !event.church_id || isSuperAdmin ||
        memberChurchIds.includes(event.church_id);
    })
    .map((event): CalendarEvent => {
      const { created_by: creatorId, ...safeEvent } = event;
      const startDate = event.event_date;
      const endDate = event.end_date || startDate;
      const visibility = event.visibility || "global";
      if (visibility !== "global" && visibility !== "internal") {
        throw new Error("Invalid calendar event visibility.");
      }
      return {
        ...safeEvent,
        can_contact_organizer: Boolean(creatorId && creatorId !== user?.id),
        visibility,
        start_date: startDate,
        starts_at: startDate,
        ends_at: event.end_date,
        location: event.address,
        language_code: event.language_code?.trim() || "pl",
        churches: parseChurch(event.churches),
        formatted_event_date: formatEventDateTime(startDate),
        formatted_end_date: formatEventDateTime(endDate),
      };
    });

  return {
    events,
    managedChurches,
    canManageEvents: Boolean(user) && (isSuperAdmin || managedChurches.length > 0),
  };
}
