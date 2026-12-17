import {
  SocialMediaStudio,
  type SocialMediaChurch,
  type SocialMediaEvent,
} from "@/components/SocialMediaStudio";
import { createClient } from "@/lib/supabase/server";
import { mediaRoles } from "@/lib/churchRoles";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { Suspense } from "react";

export default function SocialMediaPage() {
  return (
    <main className="flex-1">
      <section className="mx-auto max-w-6xl px-4 pt-12 sm:px-6 sm:pt-16">
        <p className="text-sm font-medium tracking-wide text-sage uppercase">
          Komunikacja wspólnoty
        </p>
        <h1 className="mt-2 font-serif text-4xl text-sage-deep sm:text-5xl">
          AI Social Media
        </h1>
        <p className="mt-3 max-w-2xl text-lg leading-8 text-sage-deep/75">
          Przygotuj propozycje postów na Facebooka i Instagram na podstawie
          wydarzenia, wersetu lub własnego ogłoszenia.
        </p>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-8 pb-20 sm:px-6">
        <Suspense fallback={<SocialMediaLoading />}>
          <SocialMediaData />
        </Suspense>
      </section>
    </main>
  );
}

async function SocialMediaData() {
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
    .select("church_id, church_role, leader_role")
    .eq("user_id", user.id)
    .eq("status", "approved")
    .in("church_role", [...mediaRoles]);

  if (membershipsError) {
    return <DataError message={membershipsError.message} />;
  }

  const churchIds = [
    ...new Set((memberships ?? []).map((membership) => membership.church_id)),
  ];

  if (churchIds.length === 0) {
    return (
      <AccessNotice>
        Ta strona jest dostępna dla pastora lub potwierdzonego lidera mediów
        przypisanego do kościoła.
      </AccessNotice>
    );
  }

  const { data: churches, error: churchesError } = await supabase
    .from("churches")
    .select("id, name, city")
    .in("id", churchIds)
    .order("name");

  if (churchesError) {
    return <DataError message={churchesError.message} />;
  }

  const accessibleChurches = (churches ?? []) as SocialMediaChurch[];
  const accessibleChurchIds = accessibleChurches.map((church) => church.id);

  if (accessibleChurchIds.length === 0) {
    return (
      <AccessNotice>
        Nie znaleziono kościoła z potwierdzonymi uprawnieniami do zarządzania
        mediami.
      </AccessNotice>
    );
  }

  const [
    { data: events, error: eventsError },
    { data: posts, error: postsError },
  ] = await Promise.all([
    supabase
      .from("events")
      .select(
        "id, church_id, title, description, event_date, end_date, address, city",
      )
      .in("church_id", accessibleChurchIds)
      .gte("event_date", new Date().toISOString())
      .order("event_date", { ascending: true }),
    supabase
      .from("social_media_posts")
      .select("*")
      .in("church_id", accessibleChurchIds)
      .order("created_at", { ascending: false })
      .limit(30),
  ]);

  if (eventsError) {
    return <DataError message={eventsError.message} />;
  }

  if (postsError) {
    return <DataError message={postsError.message} />;
  }

  return (
    <SocialMediaStudio
      churches={accessibleChurches}
      events={(events ?? []).map((event) => ({
        ...event,
        start_date: event.event_date,
        starts_at: event.event_date,
        location: event.address,
      })) as SocialMediaEvent[]}
      initialPosts={(posts ?? []).filter(
        (post): post is typeof post & { church_id: string } =>
          post.church_id !== null,
      )}
    />
  );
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
      Nie udało się wczytać Generatora Social Media: {message}
    </p>
  );
}

function SocialMediaLoading() {
  return (
    <div className="space-y-6" aria-label="Ładowanie generatora postów">
      <div className="h-96 animate-pulse rounded-3xl bg-card" />
      <div className="h-72 animate-pulse rounded-3xl bg-card" />
    </div>
  );
}
