import { KidsZone } from "@/components/kids/KidsZone";
import type { Database } from "@/lib/database.types";
import { createClient } from "@/lib/supabase/server";
import { io } from "next/cache";
import { Suspense } from "react";

type KidProfile = Database["public"]["Tables"]["kids_profiles"]["Row"];
type Artwork = Database["public"]["Tables"]["kids_artworks"]["Row"];

export default function KidsZonePage() {
  return (
    <main className="flex-1 px-4 py-8 sm:px-6 sm:py-12">
      <Suspense
        fallback={
          <p className="mx-auto max-w-6xl rounded-2xl bg-card p-6 text-sage-deep/70">
            Ładowanie Strefy Dzieci…
          </p>
        }
      >
        <KidsZoneContent />
      </Suspense>
    </main>
  );
}

async function KidsZoneContent() {
  await io();
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError && authError.name !== "AuthSessionMissingError") {
    return (
      <p className="mx-auto max-w-6xl rounded-2xl bg-red-50 p-5 text-red-800" role="alert">
        Nie udało się potwierdzić sesji: {authError.message}
      </p>
    );
  }

  const { data: pages, error: pagesError } = await supabase
    .from("coloring_pages")
    .select("*")
    .eq("is_active", true)
    .order("release_date", { ascending: false })
    .order("title")
    .order("difficulty");

  if (pagesError) {
    return (
      <p className="mx-auto max-w-6xl rounded-2xl bg-red-50 p-5 text-red-800" role="alert">
        Nie udało się pobrać szablonów Strefy Dzieci: {pagesError.message}
      </p>
    );
  }

  let profiles: KidProfile[] = [];
  let artworks: Artwork[] = [];

  if (user) {
    const [
      { data: parentProfiles, error: profilesError },
      { data: parentArtworks, error: artworksError },
    ] = await Promise.all([
      supabase
        .from("kids_profiles")
        .select("*")
        .eq("parent_id", user.id)
        .order("created_at"),
      supabase
        .from("kids_artworks")
        .select("*")
        .eq("parent_id", user.id)
        .order("created_at", { ascending: false }),
    ]);
    const queryError = profilesError ?? artworksError;

    if (queryError) {
      return (
        <p className="mx-auto max-w-6xl rounded-2xl bg-red-50 p-5 text-red-800" role="alert">
          Nie udało się pobrać danych Strefy Dzieci: {queryError.message}
        </p>
      );
    }

    profiles = parentProfiles ?? [];
    artworks = parentArtworks ?? [];
  }

  return (
    <KidsZone
      parentId={user?.id ?? null}
      initialProfiles={profiles}
      pages={pages ?? []}
      initialArtworks={artworks}
    />
  );
}
