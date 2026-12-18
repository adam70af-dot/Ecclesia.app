"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import type { Database } from "@/lib/database.types";
import { ColoringCanvas } from "@/components/kids/ColoringCanvas";
import { KidsStoryNarrator } from "@/components/kids/KidsStoryNarrator";
import { ParentKidsManager } from "@/components/kids/ParentKidsManager";
import { PrintableList } from "@/components/kids/PrintableList";
import { createClient } from "@/lib/supabase/client";
import { useVisiblePolling } from "@/lib/useVisiblePolling";

type KidProfile = Database["public"]["Tables"]["kids_profiles"]["Row"];
type ColoringPage = Database["public"]["Tables"]["coloring_pages"]["Row"];
type Artwork = Database["public"]["Tables"]["kids_artworks"]["Row"];

type KidsZoneProps = {
  parentId: string | null;
  initialProfiles: KidProfile[];
  pages: ColoringPage[];
  initialArtworks: Artwork[];
};

export function KidsZone({
  parentId,
  initialProfiles,
  pages,
  initialArtworks,
}: KidsZoneProps) {
  const { currentLanguage, t } = useLanguage();
  const [profiles, setProfiles] = useState(initialProfiles);
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(
    initialProfiles[0]?.id ?? null,
  );
  const [selectedPageId, setSelectedPageId] = useState<string | null>(
    pages[0]?.id ?? null,
  );
  const [canvasInstance, setCanvasInstance] = useState(0);
  const [artworks, setArtworks] = useState(initialArtworks);
  const [loadedArtwork, setLoadedArtwork] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const refreshSequence = useRef(0);
  const profileMutationPending = useRef(false);

  useVisiblePolling(async (signal) => {
    if (!parentId || profileMutationPending.current) return;
    const requestId = ++refreshSequence.current;
    const supabase = createClient();
    const [profilesResult, artworkResult] = await Promise.all([
      supabase.from("kids_profiles").select("*").eq("parent_id", parentId)
        .order("created_at").abortSignal(signal),
      supabase.from("kids_artworks")
        .select("id, title, created_at, parent_id, kids_profile_id, coloring_page_id, is_public, public_approved_at, public_approved_by, public_child_age, public_child_name")
        .eq("parent_id", parentId).order("created_at", { ascending: false }).abortSignal(signal),
    ]);
    if (signal.aborted || requestId !== refreshSequence.current) return;
    const loadError = profilesResult.error ?? artworkResult.error;
    if (loadError) {
      setSyncError(loadError.message);
      return;
    }

    const metadata = artworkResult.data ?? [];
    const knownArtworks = new Map(artworks.map((artwork) => [artwork.id, artwork]));
    const missingIds = metadata.filter((item) => !knownArtworks.has(item.id)).map((item) => item.id);
    if (missingIds.length > 0) {
      const { data, error } = await supabase.from("kids_artworks").select("*")
        .eq("parent_id", parentId).in("id", missingIds).abortSignal(signal);
      if (signal.aborted || requestId !== refreshSequence.current) return;
      if (error) {
        setSyncError(error.message);
        return;
      }
      for (const artwork of data ?? []) knownArtworks.set(artwork.id, artwork);
    }

    setProfiles(profilesResult.data ?? []);
    setArtworks(metadata.flatMap((item) => {
      const existing = knownArtworks.get(item.id);
      return existing ? [{ ...existing, ...item }] : [];
    }));
    setSyncError(null);
  }, 30_000);

  const selectedProfile =
    profiles.find((profile) => profile.id === selectedProfileId) ?? null;
  const selectedPage =
    pages.find((page) => page.id === selectedPageId) ?? null;
  const profileArtworks = useMemo(
    () =>
      artworks.filter(
        (artwork) => artwork.kids_profile_id === selectedProfileId,
      ),
    [artworks, selectedProfileId],
  );

  function selectProfile(profileId: string | null) {
    setSelectedProfileId(profileId);
    setLoadedArtwork(null);
    setCanvasInstance((current) => current + 1);
  }

  function selectPage(pageId: string) {
    setSelectedPageId(pageId);
    setLoadedArtwork(null);
    setCanvasInstance((current) => current + 1);
  }

  function updateProfiles(nextProfiles: KidProfile[]) {
    setProfiles(nextProfiles);
    setArtworks((current) =>
      current.filter((artwork) =>
        nextProfiles.some((profile) => profile.id === artwork.kids_profile_id),
      ),
    );
  }

  function addArtwork(artwork: Artwork) {
    refreshSequence.current += 1;
    setArtworks((current) => [artwork, ...current]);
  }

  function openArtwork(artwork: Artwork) {
    setSelectedProfileId(artwork.kids_profile_id);
    if (artwork.coloring_page_id) {
      setSelectedPageId(artwork.coloring_page_id);
    }
    setLoadedArtwork(artwork.artwork_data);
    setCanvasInstance((current) => current + 1);
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      {syncError ? (
        <p className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-900" role="alert">
          {t("kids.refreshError")} {syncError}
        </p>
      ) : null}
      <div className="grid gap-6 lg:grid-cols-2">
        <header className="rounded-3xl border border-sage/15 bg-card p-6 shadow-sm sm:p-8">
          <p className="text-sm font-semibold tracking-wide text-sage uppercase">
            {t("kids.eyebrow")}
          </p>
          <h1 className="mt-2 font-serif text-3xl text-sage-deep sm:text-4xl">
            {t("kids.title")}
          </h1>
          <p className="mt-2 max-w-3xl text-sage-deep/75">
            {t("kids.subtitle")}
          </p>
          <Link
            href="/kids-gallery"
            className="mt-4 inline-flex items-center gap-2 rounded-full border border-sage/30 bg-white px-4 py-2 text-sm font-semibold text-sage-deep transition-colors hover:border-sage hover:bg-sage/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
          >
            {t("landing.kidsGalleryViewAll")}
            <span aria-hidden="true">→</span>
          </Link>
        </header>

        {parentId ? (
          <ParentKidsManager
            parentId={parentId}
            profiles={profiles}
            selectedProfileId={selectedProfileId}
            onSelect={selectProfile}
            onProfilesChange={updateProfiles}
            onPendingChange={(pending) => {
              profileMutationPending.current = pending;
              refreshSequence.current += 1;
            }}
          />
        ) : (
          <section className="rounded-3xl border border-sage/15 bg-card p-5 shadow-sm sm:p-6">
            <h2 className="font-serif text-2xl text-sage-deep">
              {t("kids.profilesTitle")}
            </h2>
            <p className="mt-3 text-sm text-sage-deep/70">
              {t("kids.guestNotice")}
            </p>
            <Link
              href="/login"
              className="mt-4 inline-flex items-center justify-center rounded-full bg-sage px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-sage-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
            >
              {t("auth.login")}
            </Link>
          </section>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
        <PrintableList
          pages={pages}
          selectedPageId={selectedPageId}
          isAuthenticated={parentId !== null}
          onSelect={selectPage}
        />
        <div className="space-y-6">
          {selectedPage ? (
            <KidsStoryNarrator
              key={`${selectedPage.story_key}-${currentLanguage}`}
              storyKey={selectedPage.story_key}
            />
          ) : null}
          <ColoringCanvas
            key={`${selectedPage?.id ?? "no-page"}-${canvasInstance}`}
            parentId={parentId}
            profile={selectedProfile}
            page={selectedPage}
            artworkData={loadedArtwork}
            onSaved={addArtwork}
          />
        </div>
      </div>

      {parentId ? (
        <section className="rounded-3xl border border-sage/15 bg-card p-5 shadow-sm sm:p-6">
          <h2 className="font-serif text-2xl text-sage-deep">
            {t("kids.savedArtworks")}
            {selectedProfile ? ` — ${selectedProfile.display_name}` : ""}
          </h2>
          {!selectedProfile ? (
            <p className="mt-3 text-sm text-sage-deep/70">{t("kids.noProfiles")}</p>
          ) : profileArtworks.length > 0 ? (
            <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {profileArtworks.map((artwork) => (
                <li
                  key={artwork.id}
                  className="overflow-hidden rounded-2xl border border-sage/15 bg-white"
                >
                  <button
                    type="button"
                    className="block w-full text-left"
                    onClick={() => openArtwork(artwork)}
                  >
                    <Image
                      className="max-h-72 w-full object-contain p-3"
                      src={artwork.artwork_data}
                      alt={artwork.title}
                      width={794}
                      height={1123}
                      unoptimized
                    />
                    <span className="block border-t border-sage/10 px-4 py-3 text-sm font-medium text-sage-deep">
                      {artwork.title}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-sage-deep/70">
              {t("kids.noArtworks")}
            </p>
          )}
        </section>
      ) : null}
    </div>
  );
}
