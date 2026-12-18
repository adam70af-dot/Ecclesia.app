"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import type { Database } from "@/lib/database.types";
import { createClient } from "@/lib/supabase/client";
import { useVisiblePolling } from "@/lib/useVisiblePolling";

type Artwork = Database["public"]["Tables"]["kids_artworks"]["Row"];
type GalleryItem = Pick<
  Artwork,
  "id" | "title" | "public_child_name" | "public_child_age"
> & {
  demoImage?: string;
  isDemo?: boolean;
};
type GalleryArtwork = GalleryItem & { artwork_data: string };

const FEATURED_STORAGE_KEY = "kids-gallery-last-featured";
const PAGE_SIZE = 12;

function createDemoArtworks(t: (key: string) => string): GalleryItem[] {
  if (process.env.NODE_ENV === "production") {
    return [];
  }

  return [
    {
      id: "demo-noah-ark",
      title: t("kids.galleryDemoArkTitle"),
      public_child_name: t("kids.galleryDemoName"),
      public_child_age: 7,
      demoImage: "/kids/gallery/demo-noah-ark.svg",
      isDemo: true,
    },
    {
      id: "demo-david-lion",
      title: t("kids.galleryDemoDavidTitle"),
      public_child_name: null,
      public_child_age: null,
      demoImage: "/kids/gallery/demo-david-lion.svg",
      isDemo: true,
    },
  ];
}

function getCaption(item: GalleryItem, t: (key: string) => string) {
  const caption = item.public_child_name ? [item.public_child_name] : [];
  if (item.public_child_age !== null) {
    caption.push(`${t("kids.galleryAgePrefix")} ${item.public_child_age}`);
  }
  return caption.join(" · ");
}

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? `${fallback} ${error.message}` : fallback;
}

export function KidsGalleryFeatured() {
  const { t } = useLanguage();
  const [artwork, setArtwork] = useState<GalleryArtwork | null>(() => {
    const sample = createDemoArtworks(t)[0];
    return sample?.demoImage
      ? { ...sample, artwork_data: sample.demoImage }
      : null;
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadFeaturedArtwork() {
      setLoading(true);
      setError(null);

      const demoArtworks = createDemoArtworks(t);
      let candidates = demoArtworks;
      let queryError: unknown = null;

      try {
        const { data, error: queryFailure } = await createClient()
          .from("kids_artworks")
          .select("id,title,public_child_name,public_child_age")
          .eq("is_public", true)
          .limit(100);

        if (queryFailure) {
          throw queryFailure;
        }
        candidates = [...(data ?? []), ...demoArtworks];
      } catch (caughtError) {
        queryError = caughtError;
      }

      if (!active) {
        return;
      }

      if (candidates.length === 0) {
        setError(
          queryError
            ? getErrorMessage(queryError, t("kids.galleryLoadError"))
            : null,
        );
        setLoading(false);
        return;
      }

      let previousId: string | null = null;
      try {
        previousId = window.localStorage.getItem(FEATURED_STORAGE_KEY);
      } catch {
        previousId = null;
      }

      const alternatives = candidates.filter(
        (candidate) => candidate.id !== previousId,
      );
      const pool = alternatives.length > 0 ? alternatives : candidates;
      const selected = pool[Math.floor(Math.random() * pool.length)];

      try {
        let artworkData = selected.demoImage;
        if (!artworkData) {
          const { data, error: artworkFailure } = await createClient()
            .from("kids_artworks")
            .select("artwork_data")
            .eq("id", selected.id)
            .eq("is_public", true)
            .single();

          if (artworkFailure) {
            throw artworkFailure;
          }
          artworkData = data.artwork_data;
        }

        if (!active) {
          return;
        }

        try {
          window.localStorage.setItem(FEATURED_STORAGE_KEY, selected.id);
        } catch {
          // Random selection still works when browser storage is unavailable.
        }

        setArtwork({ ...selected, artwork_data: artworkData });
        if (queryError) {
          setError(getErrorMessage(queryError, t("kids.galleryLoadError")));
        }
      } catch (caughtError) {
        if (active) {
          setError(getErrorMessage(caughtError, t("kids.galleryLoadError")));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadFeaturedArtwork();
    return () => {
      active = false;
    };
  }, [t]);

  return (
    <section
      aria-labelledby="kids-gallery-featured-title"
      className="mx-auto max-w-6xl px-4 pb-14 sm:px-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2
            id="kids-gallery-featured-title"
            className="font-serif text-3xl text-sage-deep"
          >
            {t("landing.kidsGalleryTitle")}
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-sage-deep/70">
            {t("landing.kidsGalleryDescription")}
          </p>
        </div>
        <Link
          href="/kids-gallery"
          className="rounded-xl border border-sage/25 px-4 py-2 text-sm font-semibold text-sage-deep hover:bg-sage/10"
        >
          {t("landing.kidsGalleryViewAll")}
        </Link>
      </div>

      {error ? (
        <p className="mt-4 text-sm text-red-700" role="alert">
          {error}
        </p>
      ) : null}
      {artwork ? (
        <Link
          href="/kids-gallery"
          className="mt-5 block max-w-sm overflow-hidden rounded-3xl border border-sage/15 bg-card shadow-sm transition hover:border-sage/40"
        >
          <Image
            src={artwork.artwork_data}
            alt={artwork.title}
            width={794}
            height={1123}
            unoptimized
            className="max-h-[34rem] w-full bg-white object-contain p-3"
          />
          {getCaption(artwork, t) ? (
            <span className="block border-t border-sage/10 px-4 py-3 text-sm font-medium text-sage-deep">
              {getCaption(artwork, t)}
            </span>
          ) : null}
          {artwork.isDemo ? (
            <span className="block px-4 pb-3 text-xs text-sage-deep/60">
              {t("kids.galleryExample")}
            </span>
          ) : null}
        </Link>
      ) : loading ? (
        <p className="mt-4 text-sm text-sage-deep/70" role="status">
          {t("kids.galleryLoading")}
        </p>
      ) : (
        <p className="mt-5 text-sm text-sage-deep/70">
          {t("landing.kidsGalleryEmpty")}
        </p>
      )}
    </section>
  );
}

function GalleryArtworkCard({ artwork }: { artwork: GalleryItem }) {
  const { t } = useLanguage();
  const cardRef = useRef<HTMLLIElement>(null);
  const [shouldLoad, setShouldLoad] = useState(Boolean(artwork.demoImage));
  const [imageData, setImageData] = useState<string | null>(
    artwork.demoImage ?? null,
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (artwork.demoImage) {
      return;
    }

    const element = cardRef.current;
    if (!element || !("IntersectionObserver" in window)) {
      setShouldLoad(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShouldLoad(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [artwork.demoImage]);

  useEffect(() => {
    if (!shouldLoad || artwork.demoImage) {
      return;
    }

    let active = true;
    async function loadImage() {
      try {
        const { data, error: queryError } = await createClient()
          .from("kids_artworks")
          .select("artwork_data")
          .eq("id", artwork.id)
          .eq("is_public", true)
          .single();

        if (queryError) {
          throw queryError;
        }
        if (active) {
          setImageData(data.artwork_data);
        }
      } catch (caughtError) {
        if (active) {
          setError(getErrorMessage(caughtError, t("kids.galleryLoadError")));
        }
      }
    }

    void loadImage();
    return () => {
      active = false;
    };
  }, [artwork.demoImage, artwork.id, shouldLoad, t]);

  const caption = getCaption(artwork, t);

  return (
    <li
      ref={cardRef}
      className="overflow-hidden rounded-2xl border border-sage/15 bg-card"
    >
      {artwork.isDemo ? (
        <p className="px-4 pt-3 text-xs font-medium text-sage-deep/60">
          {t("kids.galleryExample")}
        </p>
      ) : null}
      {imageData ? (
        <Image
          src={imageData}
          alt={artwork.title}
          width={794}
          height={1123}
          unoptimized
          loading="lazy"
          className="max-h-[30rem] w-full bg-white object-contain p-3"
        />
      ) : error ? (
        <p className="p-4 text-sm text-red-700" role="alert">
          {error}
        </p>
      ) : (
        <div
          className="flex aspect-[794/1123] items-center justify-center bg-white p-4 text-sm text-sage-deep/60"
          role="status"
        >
          {t("kids.galleryLoading")}
        </div>
      )}
      {caption ? (
        <p className="border-t border-sage/10 px-4 py-3 text-sm font-medium text-sage-deep">
          {caption}
        </p>
      ) : null}
    </li>
  );
}

export function KidsGallery() {
  const { t } = useLanguage();
  const demoArtworks = useMemo(() => createDemoArtworks(t), [t]);
  const [artworks, setArtworks] = useState<GalleryItem[]>(demoArtworks);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [nextOffset, setNextOffset] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const refreshSequence = useRef(0);

  const loadPage = useCallback(
    async (offset: number, replace: boolean) => {
      const requestId = ++refreshSequence.current;
      try {
        const { data, error: queryError } = await createClient()
          .from("kids_artworks")
          .select("id,title,public_child_name,public_child_age")
          .eq("is_public", true)
          .order("id", { ascending: false })
          .range(offset, offset + PAGE_SIZE - 1);

        if (queryError) {
          throw queryError;
        }

        if (requestId !== refreshSequence.current) return;
        const page = data ?? [];
        setError(null);
        setArtworks((current) =>
          replace ? [...demoArtworks, ...page] : [...current, ...page],
        );
        setNextOffset(offset + page.length);
        setHasMore(page.length === PAGE_SIZE);
      } catch (caughtError) {
        if (requestId !== refreshSequence.current) return;
        setError(getErrorMessage(caughtError, t("kids.galleryLoadError")));
        if (replace) {
          setArtworks(demoArtworks);
        }
      } finally {
        if (requestId === refreshSequence.current) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [demoArtworks, t],
  );

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active) {
        return loadPage(0, true);
      }
    });

    return () => {
      active = false;
    };
  }, [loadPage]);

  useVisiblePolling(async (signal) => {
    if (loading || loadingMore) return;
    const requestId = ++refreshSequence.current;
    const limit = Math.max(nextOffset, PAGE_SIZE);
    const { data, error: queryError } = await createClient()
      .from("kids_artworks").select("id,title,public_child_name,public_child_age")
      .eq("is_public", true).order("id", { ascending: false })
      .range(0, limit).abortSignal(signal);
    if (signal.aborted || requestId !== refreshSequence.current) return;
    if (queryError) {
      setError(getErrorMessage(queryError, t("kids.galleryLoadError")));
      return;
    }
    const page = data ?? [];
    setArtworks([...demoArtworks, ...page.slice(0, limit)]);
    setNextOffset(Math.min(page.length, limit));
    setHasMore(page.length > limit);
    setError(null);
  }, 30_000);

  return (
    <section className="mx-auto w-full max-w-6xl">
      <header className="rounded-3xl border border-sage/15 bg-card p-6 shadow-sm sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="font-serif text-3xl text-sage-deep sm:text-4xl">
              {t("kids.galleryTitle")}
            </h1>
            <p className="mt-3 max-w-3xl text-sage-deep/75">
              {t("kids.galleryDescription")}
            </p>
          </div>
          <Link
            href="/kid-zone"
            className="inline-flex shrink-0 items-center justify-center rounded-full border border-sage/30 bg-white px-4 py-2 text-sm font-semibold text-sage-deep transition-colors hover:border-sage hover:bg-sage/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
          >
            {t("kids.backToKidsZone")}
          </Link>
        </div>
      </header>

      {error ? (
        <p className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-800" role="alert">
          {error}
        </p>
      ) : null}
      {loading && artworks.length === 0 ? (
        <p className="mt-5 text-sm text-sage-deep/70" role="status">
          {t("kids.galleryLoading")}
        </p>
      ) : artworks.length > 0 ? (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {artworks.map((artwork) => (
            <GalleryArtworkCard key={artwork.id} artwork={artwork} />
          ))}
        </ul>
      ) : (
        <p className="mt-5 text-sm text-sage-deep/70">
          {t("kids.galleryEmpty")}
        </p>
      )}

      {hasMore ? (
        <button
          type="button"
          className="mt-6 rounded-xl border border-sage/25 px-5 py-3 text-sm font-semibold text-sage-deep hover:bg-sage/10 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={loadingMore}
          onClick={() => {
            setLoadingMore(true);
            void loadPage(nextOffset, false);
          }}
        >
          {loadingMore ? t("kids.galleryLoading") : t("kids.galleryLoadMore")}
        </button>
      ) : null}
    </section>
  );
}
