import { PrayerWall, type PendingPublicPrayer } from "@/components/PrayerWall";
import { LocalizedPageHeading } from "@/components/LocalizedPageHeading";
import { createClient } from "@/lib/supabase/server";
import { io } from "next/cache";
import { Suspense } from "react";

type PrayerRecord = {
  id: string;
  title: string;
  content: string;
  author_name: string | null;
  is_anonymous: boolean;
  created_at: string;
  prayer_count: number | null;
  church_id: string | null;
  is_public: boolean | null;
  status: string | null;
  expires_at: string | null;
  language_code: string | null;
  is_approved: boolean;
};

function getErrorMessage(error: unknown) {
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }

  return "Wystąpił nieoczekiwany błąd.";
}

function parsePrayerIds(value: unknown) {
  if (!Array.isArray(value)) {
    throw new Error("Nieprawidłowa odpowiedź listy własnych intencji.");
  }

  return value.map((row: unknown) => {
    if (
      typeof row !== "object" ||
      row === null ||
      !("prayer_id" in row) ||
      typeof row.prayer_id !== "string"
    ) {
      throw new Error("Lista własnych intencji zawiera nieprawidłowy wpis.");
    }

    return row.prayer_id;
  });
}

export default function PrayerWallPage() {
  return (
    <main className="flex-1">
    <section className="mx-auto max-w-6xl px-4 pt-12 sm:px-6 sm:pt-16">
      <LocalizedPageHeading page="prayerWall" />
    </section>

      <section className="mx-auto max-w-6xl px-4 py-8 pb-20 sm:px-6">
        <Suspense fallback={<PrayerWallLoading />}>
          <PrayerWallData />
        </Suspense>
      </section>
    </main>
  );
}

async function PrayerWallData() {
  await io();
  const supabase = await createClient();
  const { data: authData, error: authError } = await supabase.auth.getUser();
  const user = authData.user;
  let currentChurchId: string | null = null;
  let moderatedChurchIds: string[] = [];
  let churchWarning: string | null = null;
  const isPlatformAdmin = user?.app_metadata?.role === "super_admin";

  if (user) {
    const { data: memberships, error: membershipsError } = await supabase
      .from("church_memberships")
      .select("church_id, is_primary, church_role")
      .eq("user_id", user.id)
      .eq("status", "approved")
      .order("is_primary", { ascending: false });

    if (membershipsError) {
      churchWarning =
        "Nie udało się ustalić kościoła użytkownika. Wyświetlane są tylko intencje publiczne.";
    } else {
      currentChurchId = memberships?.[0]?.church_id ?? null;
      moderatedChurchIds = (memberships ?? [])
        .filter((membership) => ["admin", "church_admin", "leader"].includes(membership.church_role))
        .map((membership) => membership.church_id);
    }
  }

  let prayers: PrayerRecord[] = [];
  let prayerLoadError: string | null = null;

  try {
    const { data, error } = await supabase
      .from("prayers")
      .select(
        "id, title, content, author_name, is_anonymous, created_at, prayer_count, church_id, is_public, status, expires_at, language_code, is_approved",
      )
      .eq("status", "active")
      .gt("expires_at", new Date().toISOString())
      .order("created_at", { ascending: false });

    if (error) {
      throw error;
    }

    prayers = (data ?? []).filter(
      (prayer) =>
        prayer.church_id !== null || prayer.is_approved,
    );
  } catch (error) {
    console.error("Failed to fetch prayer requests.", error);
    prayerLoadError = getErrorMessage(error);
    prayers = [];
  }

  let authorName = user?.email ?? null;
  let profileWarning = churchWarning;
  let ownerWarning = false;
  let mySupportedPrayerIds: string[] = [];
  let ownedPrayerIds = new Set<string>();
  let contactablePrayerIds: string[] = [];
  let contactAvailabilityError = false;
  let prayerSupportError: string | null = null;
  let pendingPublicPrayers: PendingPublicPrayer[] = [];
  let moderationLoadError: string | null = null;

  if (isPlatformAdmin) {
    const { data, error } = await supabase.rpc("list_pending_public_prayers");
    if (error) {
      moderationLoadError = error.message;
    } else {
      pendingPublicPrayers = data ?? [];
    }
  }

  if (user) {
    const [
      { data: profile, error: profileError },
      { data: prayerSupports, error: prayerSupportsError },
      { data: ownedPrayers, error: ownedPrayersError },
    ] = await Promise.all([
      supabase
        .from("profiles")
        .select("first_name")
        .eq("id", user.id)
        .maybeSingle(),
      supabase
        .from("prayer_supports")
        .select("prayer_request_id")
        .eq("user_id", user.id),
      supabase.rpc("get_my_prayer_ids"),
    ]);

    if (profileError) {
      profileWarning = [
        profileWarning,
        "Nie udało się pobrać imienia profilu. Intencja będzie podpisana adresem e-mail.",
      ]
        .filter(Boolean)
        .join(" ");
    } else {
      authorName = profile?.first_name?.trim() || authorName;
    }

    if (prayerSupportsError) {
      prayerSupportError = `Nie udało się pobrać Twoich oznaczeń modlitewnych: ${prayerSupportsError.message}`;
    } else {
      mySupportedPrayerIds = (prayerSupports ?? []).map(
        (support) => support.prayer_request_id,
      ).filter((prayerId): prayerId is string => prayerId !== null);
    }

    if (ownedPrayersError) {
      ownerWarning = true;
    } else {
      try {
        ownedPrayerIds = new Set(parsePrayerIds(ownedPrayers));
      } catch (error) {
        console.error("Failed to parse prayer ownership data.", error);
        ownerWarning = true;
      }
    }

    if (prayers.length > 0) {
      const { data, error } = await supabase.rpc("get_contactable_prayer_ids", {
        prayer_ids: prayers.map((prayer) => prayer.id),
      });

      if (error) {
        console.error("Failed to load contactable prayer IDs.", error);
        contactAvailabilityError = true;
      } else {
        try {
          contactablePrayerIds = parsePrayerIds(data);
        } catch (error) {
          console.error("Failed to parse contactable prayer IDs.", error);
          contactAvailabilityError = true;
        }
      }
    }
  }

  return (
    <PrayerWall
      key={user?.id ?? "anonymous"}
      initialPrayers={(prayers ?? []).map((prayer) => ({
        ...prayer,
        prayer_count: prayer.prayer_count ?? 0,
        is_public: prayer.is_public ?? false,
        status: prayer.status === "answered" ? "answered" : "active",
        expires_at: prayer.expires_at ?? "",
        language_code: prayer.language_code?.trim() || "pl",
        is_owner: ownedPrayerIds.has(prayer.id),
      }))}
      userId={user?.id ?? null}
      churchId={currentChurchId}
      moderatedChurchIds={moderatedChurchIds}
      isPlatformAdmin={isPlatformAdmin}
      initialPendingPublicPrayers={pendingPublicPrayers}
      moderationLoadError={moderationLoadError}
      mySupportedPrayerIds={mySupportedPrayerIds}
      prayerSupportError={prayerSupportError}
      prayerLoadError={prayerLoadError}
      authorName={authorName}
      profileWarning={profileWarning}
      ownerWarning={ownerWarning}
      initialContactablePrayerIds={contactablePrayerIds}
      initialContactAvailabilityError={contactAvailabilityError}
      authWarning={
        authError && authError.name !== "AuthSessionMissingError"
          ? authError.message
          : null
      }
    />
  );
}

function PrayerWallLoading() {
  return (
    <div className="space-y-5" aria-label="Ładowanie intencji modlitewnych">
      <div className="h-64 animate-pulse rounded-3xl bg-card" />
      <div className="grid gap-5 md:grid-cols-2">
        {[1, 2].map((item) => (
          <div
            key={item}
            className="h-56 animate-pulse rounded-3xl bg-card"
          />
        ))}
      </div>
    </div>
  );
}
