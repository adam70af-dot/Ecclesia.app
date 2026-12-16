import {
  CalendarExplorer,
  type CalendarEvent,
} from "@/components/CalendarExplorer";
import {
  AddEventModal,
  type EventChurch,
} from "@/components/AddEventModal";
import { LocalizedPageHeading } from "@/components/LocalizedPageHeading";
import { formatEventDateTime } from "@/lib/formatEventDateTime";
import { createClient } from "@/lib/supabase/server";
import { io } from "next/cache";
import { Suspense } from "react";

type ChurchMembership = {
  church_id: string;
  church_role: string;
};

type CalendarEventRow = Omit<
  CalendarEvent,
  | "formatted_event_date"
  | "formatted_end_date"
  | "churches"
  | "start_date"
  | "starts_at"
  | "ends_at"
  | "location"
> & {
  churches:
    | CalendarEvent["churches"]
    | NonNullable<CalendarEvent["churches"]>[];
};

export default function CalendarPage() {
  return (
    <main className="flex-1">
      <Suspense fallback={<CalendarLoading />}>
        <CalendarContent />
      </Suspense>
    </main>
  );
}

async function CalendarContent() {
  await io();
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError && authError.name !== "AuthSessionMissingError") {
    return <CalendarError message={authError.message} />;
  }

  let memberships: ChurchMembership[] = [];

  if (user) {
    const { data, error } = await supabase
      .from("church_memberships")
      .select("church_id, church_role")
      .eq("user_id", user.id)
      .eq("status", "confirmed");

    if (error) {
      return <CalendarError message={error.message} />;
    }

    memberships = (data ?? []) as ChurchMembership[];
  }

  const isSuperAdmin = user?.app_metadata?.role === "super_admin";
  const memberChurchIds = [
    ...new Set(memberships.map((membership) => membership.church_id)),
  ];
  const managedChurchIds = [
    ...new Set(
      memberships
        .filter((membership) =>
          ["church_admin", "church_leader"].includes(membership.church_role),
        )
        .map((membership) => membership.church_id),
    ),
  ];

  let managedChurches: EventChurch[] = [];

  if (user && isSuperAdmin) {
    const { data, error } = await supabase
      .from("churches")
      .select("id, name, city")
      .order("name");

    if (error) {
      return <CalendarError message={error.message} />;
    }

    managedChurches = (data ?? []) as EventChurch[];
  } else if (user && managedChurchIds.length > 0) {
    const { data, error } = await supabase
      .from("churches")
      .select("id, name, city")
      .in("id", managedChurchIds)
      .order("name");

    if (error) {
      return <CalendarError message={error.message} />;
    }

    managedChurches = (data ?? []) as EventChurch[];
  }

  const { data: events, error: eventsError } = await supabase
    .from("events")
    .select(
      "id, title, description, category, event_date, end_date, address, city, church_id, visibility, language_code, has_translation, translation_languages, churches(name, city)",
    )
    .order("event_date", { ascending: true });

  if (eventsError) {
    return <CalendarError message={eventsError.message} />;
  }

  const visibleEvents = ((events ?? []) as unknown as CalendarEventRow[]).filter(
    (event) => {
      const eventVisibility = event.visibility || "global";

      return (
        eventVisibility !== "internal" ||
        isSuperAdmin ||
        memberChurchIds.includes(event.church_id)
      );
    },
  );
  const calendarEvents = visibleEvents.map((event) => {
    const startDate = event.event_date;
    const endDate = event.end_date || startDate;
    const eventVisibility = event.visibility || "global";

    return {
      ...event,
      visibility: eventVisibility,
      start_date: startDate,
      starts_at: startDate,
      ends_at: event.end_date,
      location: event.address,
      language_code: event.language_code?.trim() || "pl",
      churches: Array.isArray(event.churches)
        ? (event.churches[0] ?? null)
        : event.churches,
      formatted_event_date: formatEventDateTime(startDate),
      formatted_end_date: formatEventDateTime(endDate),
    };
  });
  const canManageEvents =
    Boolean(user) && (isSuperAdmin || managedChurches.length > 0);

  return (
    <>
      <section className="mx-auto max-w-6xl px-4 pt-12 sm:px-6 sm:pt-16">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <LocalizedPageHeading page="calendar" />
          {canManageEvents ? <AddEventModal churches={managedChurches} /> : null}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-8 pb-20 sm:px-6">
        <CalendarExplorer
          events={calendarEvents}
        />
      </section>
    </>
  );
}

function CalendarError({ message }: { message: string }) {
  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <p
        className="rounded-3xl border border-red-200 bg-red-50 p-5 text-sm text-red-800"
        role="alert"
      >
        Nie udało się wczytać kalendarza: {message}
      </p>
    </section>
  );
}

function CalendarLoading() {
  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-12 sm:px-6">
      <div className="space-y-3">
        <div className="h-4 w-48 animate-pulse rounded bg-sage/10" />
        <div className="h-12 w-96 max-w-full animate-pulse rounded bg-sage/10" />
        <div className="h-6 w-2/3 max-w-full animate-pulse rounded bg-sage/10" />
      </div>
      <div className="h-14 animate-pulse rounded-2xl bg-sage/10" />
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div key={item} className="h-64 animate-pulse rounded-3xl bg-card" />
        ))}
      </div>
    </div>
  );
}
