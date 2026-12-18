"use client";

import { createClient } from "@/lib/supabase/client";
import { SocialPostGraphicPreview } from "@/components/SocialPostGraphicPreview";
import { formatEventDateTime } from "@/lib/formatEventDateTime";
import type { Database } from "@/lib/database.types";
import { type FormEvent, useMemo, useRef, useState } from "react";
import { useVisiblePolling } from "@/lib/useVisiblePolling";

const sourceTypes = ["event", "verse", "announcement"] as const;
type SourceType = (typeof sourceTypes)[number];
type PostStatus = "draft" | "published";

export type SocialMediaChurch = {
  id: string;
  name: string;
  city: string | null;
};

export type SocialMediaEvent = {
  id: string | number;
  church_id: string;
  title: string;
  description: string | null;
  event_date: string;
  start_date?: string | null;
  starts_at?: string | null;
  end_date?: string | null;
  ends_at?: string | null;
  address?: string | null;
  city?: string | null;
  location?: string | null;
};

export type SocialMediaPost = {
  id: string;
  church_id: string;
  created_by: string;
  source_type: SourceType;
  source_title: string;
  source_content: string;
  source_event_id: string | null;
  event_id?: string | null;
  source_date: string | null;
  facebook_content: string;
  instagram_content: string;
  content_fb?: string | null;
  content_ig?: string | null;
  hashtags: string[];
  suggested_image_text: string;
  visual_title: string;
  status: PostStatus;
  created_at: string;
  published_at: string | null;
};

type SocialMediaPostRecord = Omit<
  Database["public"]["Tables"]["social_media_posts"]["Row"],
  "church_id"
> & { church_id: string };

type SocialMediaStudioProps = {
  churches: SocialMediaChurch[];
  events: SocialMediaEvent[];
  initialPosts: SocialMediaPostRecord[];
};

const fieldClassName =
  "w-full rounded-2xl border border-sage/25 bg-white px-4 py-3 text-sage-deep outline-none ring-sage/40 focus:ring-2";
const primaryButtonClassName =
  "inline-flex items-center justify-center rounded-full bg-sage-deep px-5 py-3 text-sm font-semibold text-cream transition-colors hover:bg-sage disabled:cursor-not-allowed disabled:opacity-60";

function formatDate(value: string | null) {
  if (!value) {
    return null;
  }

  return formatEventDateTime(value);
}

function getStatusLabel(status: PostStatus) {
  return status === "published" ? "Opublikowany" : "Szkic";
}

function getInstagramPostContent(post: SocialMediaPost) {
  return post.hashtags.length > 0
    ? `${post.instagram_content}\n\n${post.hashtags.join(" ")}`
    : post.instagram_content;
}

function normalizeSocialMediaPost(
  post: SocialMediaPostRecord,
): SocialMediaPost {
  const sourceTitle = post.source_title ?? post.suggested_image_text ?? "Post wspólnoty";
  const facebookContent = post.facebook_content ?? post.content_fb ?? "";
  const instagramContent = post.instagram_content ?? post.content_ig ?? "";
  const hashtags = post.hashtags?.trim();
  const sourceType =
    sourceTypes.find((type) => type === post.source_type) ?? "announcement";

  return {
    id: post.id,
    church_id: post.church_id,
    created_by: post.created_by ?? "",
    source_type: sourceType,
    source_title: sourceTitle,
    source_content: post.source_content ?? facebookContent,
    source_event_id: post.source_event_id ?? post.event_id ?? null,
    event_id: post.event_id ?? null,
    source_date: post.source_date ?? null,
    facebook_content: facebookContent,
    instagram_content: instagramContent,
    content_fb: post.content_fb ?? facebookContent,
    content_ig: post.content_ig ?? instagramContent,
    hashtags: hashtags ? hashtags.split(/\s+/) : [],
    suggested_image_text: post.suggested_image_text ?? sourceTitle,
    visual_title: sourceTitle,
    status: post.status === "published" ? "published" : "draft",
    created_at: post.created_at ?? "",
    published_at: post.published_at ?? null,
  };
}

export function SocialMediaStudio({
  churches,
  events: initialEvents,
  initialPosts,
}: SocialMediaStudioProps) {
  const [sourceType, setSourceType] = useState<SourceType>("event");
  const [selectedChurchId, setSelectedChurchId] = useState(
    churches[0]?.id ?? "",
  );
  const [selectedEventId, setSelectedEventId] = useState("");
  const [verseReference, setVerseReference] = useState("");
  const [verseText, setVerseText] = useState("");
  const [announcementTitle, setAnnouncementTitle] = useState("");
  const [announcementText, setAnnouncementText] = useState("");
  const [posts, setPosts] = useState(
    initialPosts.map(normalizeSocialMediaPost),
  );
  const [events, setEvents] = useState(initialEvents);
  const [activePostId, setActivePostId] = useState<string | null>(null);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const refreshSequence = useRef(0);
  const [copiedChannel, setCopiedChannel] = useState<
    "facebook" | "instagram" | null
  >(null);
  const [facebookPreviewOpen, setFacebookPreviewOpen] = useState(true);
  const [instagramPreviewOpen, setInstagramPreviewOpen] = useState(true);

  useVisiblePolling(async (signal) => {
    if (working) return;
    const requestId = ++refreshSequence.current;
    const supabase = createClient();
    const churchIds = churches.map((church) => church.id);
    if (churchIds.length === 0) return;
    const [eventsResult, postsResult] = await Promise.all([
      supabase.from("events")
        .select("id, church_id, title, description, event_date, end_date, address, city")
        .in("church_id", churchIds).gte("event_date", new Date().toISOString())
        .order("event_date", { ascending: true }).abortSignal(signal),
      supabase.from("social_media_posts").select("*")
        .in("church_id", churchIds).order("created_at", { ascending: false })
        .limit(30).abortSignal(signal),
    ]);
    if (signal.aborted || requestId !== refreshSequence.current) return;
    const loadError = eventsResult.error ?? postsResult.error;
    if (loadError) {
      setSyncError(loadError.message);
      return;
    }
    setEvents((eventsResult.data ?? []).map((event) => ({
      ...event,
      start_date: event.event_date,
      starts_at: event.event_date,
      location: event.address,
    })) as SocialMediaEvent[]);
    setPosts((postsResult.data ?? [])
      .filter((post): post is SocialMediaPostRecord => post.church_id !== null)
      .map(normalizeSocialMediaPost));
    setSyncError(null);
  });

  const selectedChurch = churches.find(
    (church) => church.id === selectedChurchId,
  );
  const selectedEvent = events.find(
    (event) => String(event.id) === selectedEventId,
  );
  const activePost = posts.find((post) => post.id === activePostId) ?? null;
  const activeChurch = activePost
    ? churches.find((church) => church.id === activePost.church_id)
    : null;
  const churchEvents = useMemo(
    () => events.filter((event) => event.church_id === selectedChurchId),
    [events, selectedChurchId],
  );

  function selectEvent(eventId: string) {
    setSelectedEventId(eventId);
    const event = events.find((item) => String(item.id) === eventId);

    if (event) {
      setSelectedChurchId(event.church_id);
    }
  }

  async function handleGenerate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setCopiedChannel(null);

    if (!selectedChurch) {
      setError("Wybierz kościół, dla którego przygotowujesz post.");
      return;
    }

    let sourceTitle = "";
    let sourceContent = "";
    let announcementContent = "";
    let eventDescription = "";
    let selectedEventTitle = "";

    if (sourceType === "event") {
      if (!selectedEvent) {
        setError("Wybierz nadchodzące wydarzenie.");
        return;
      }

      selectedEventTitle = selectedEvent.title.trim();
      sourceTitle = selectedEventTitle;
      eventDescription =
        selectedEvent.description?.trim() ||
        `Zapraszamy na wydarzenie „${selectedEvent.title}”.`;
      sourceContent = eventDescription;
    } else if (sourceType === "verse") {
      sourceTitle = verseReference.trim() || "Werset biblijny";
      sourceContent = verseText.trim();

      if (!sourceContent) {
        setError("Wpisz treść wersetu biblijnego.");
        return;
      }
    } else {
      sourceTitle = announcementTitle.trim();
      announcementContent = announcementText.trim();
      sourceContent = announcementContent;

      if (!sourceContent) {
        setError("Uzupełnij treść ogłoszenia.");
        return;
      }
    }

    sourceTitle =
      sourceTitle ||
      announcementTitle.trim() ||
      selectedEventTitle ||
      "Szkic posta AI";

    refreshSequence.current += 1;
    setWorking(true);

    try {
      const response = await fetch("/api/generate-social-post", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          churchId: selectedChurch.id,
          title: sourceTitle,
          announcementTitle: announcementTitle.trim(),
          selectedEventTitle,
          description: sourceContent,
          announcementText: announcementContent,
          eventDescription,
          sourceType: sourceType || "announcement",
          selectedEventId:
            sourceType === "event" ? selectedEventId || null : null,
        }),
      });
      const result = (await response.json()) as {
        error?: string;
        post?: SocialMediaPostRecord;
      };

      if (!response.ok || !result.post) {
        throw new Error(
          result.error ?? "Nie udało się wygenerować i zapisać propozycji.",
        );
      }

      const post = normalizeSocialMediaPost(result.post);
      setPosts((current) => [post, ...current]);
      setActivePostId(post.id);
      setFacebookPreviewOpen(true);
      setInstagramPreviewOpen(true);
      setNotice("Propozycje zostały zapisane w historii jako szkic.");
    } catch (generateError) {
      setError(
        generateError instanceof Error
          ? generateError.message
          : "Nie udało się wygenerować i zapisać propozycji.",
      );
    } finally {
      setWorking(false);
    }
  }

  async function publishPost(post: SocialMediaPost) {
    setError(null);
    setNotice(null);
    refreshSequence.current += 1;
    setWorking(true);

    try {
      const { data, error: publishError } = await createClient().rpc(
        "publish_church_social_media_post",
        { target_post_id: post.id },
      );

      if (publishError) {
        throw new Error(publishError.message);
      }

      const publishedAt =
        typeof data === "string" ? data : new Date().toISOString();
      setPosts((current) =>
        current.map((item) =>
          item.id === post.id
            ? { ...item, status: "published", published_at: publishedAt }
            : item,
        ),
      );
      setNotice(
        "Post został zatwierdzony i zapisany jako opublikowany. Wysyłka do Facebooka i Instagrama wymaga podłączenia integracji.",
      );
    } catch (publishError) {
      setError(
        publishError instanceof Error
          ? publishError.message
          : "Nie udało się zatwierdzić posta.",
      );
    } finally {
      setWorking(false);
    }
  }

  async function deleteDraft(post: SocialMediaPost) {
    if (
      post.status !== "draft" ||
      !window.confirm("Czy na pewno chcesz usunąć ten szkic?")
    ) {
      return;
    }

    setError(null);
    setNotice(null);
    refreshSequence.current += 1;
    setWorking(true);

    try {
      const { data, error: deleteError } = await createClient()
        .from("social_media_posts")
        .delete()
        .eq("id", post.id)
        .eq("status", "draft")
        .select("id")
        .maybeSingle();

      if (deleteError) {
        throw new Error(deleteError.message);
      }

      if (!data) {
        throw new Error(
          "Nie znaleziono szkicu lub brakuje uprawnień do jego usunięcia.",
        );
      }

      setPosts((current) => current.filter((item) => item.id !== post.id));
      setActivePostId((current) => (current === post.id ? null : current));
      setNotice("Szkic został usunięty");
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "Nie udało się usunąć szkicu.",
      );
    } finally {
      setWorking(false);
    }
  }

  async function copyPost(
    channel: "facebook" | "instagram",
    content: string,
  ) {
    setError(null);
    setNotice(null);

    try {
      await navigator.clipboard.writeText(content);
      setCopiedChannel(channel);
      setNotice(
        channel === "facebook"
          ? "Treść posta na Facebooka została skopiowana."
          : "Treść posta na Instagram została skopiowana.",
      );
    } catch {
      setError("Nie udało się skopiować tekstu. Sprawdź uprawnienia schowka.");
    }
  }

  return (
    <div className="space-y-10">
      {syncError ? (
        <p className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-900" role="alert">
          Nie udało się odświeżyć danych: {syncError}
        </p>
      ) : null}
      <section className="rounded-3xl border border-sage/15 bg-card p-5 shadow-sm sm:p-8">
        <div className="max-w-3xl">
          <p className="text-sm font-semibold tracking-wide text-sage uppercase">
            Generator nowego posta
          </p>
          <h2 className="mt-2 font-serif text-3xl text-sage-deep">
            Zacznij od dobrego źródła
          </h2>
          <p className="mt-3 text-sm leading-6 text-sage-deep/70">
            Wybierz wydarzenie, werset lub własne ogłoszenie i przygotuj
            propozycje tekstów dla dwóch kanałów.
          </p>
        </div>

        <div className="mt-6 grid gap-2 sm:grid-cols-3" role="tablist">
          {[
            { value: "event", label: "📅 Z Wydarzenia" },
            { value: "verse", label: "📖 Z Wersetu Biblijnego" },
            { value: "announcement", label: "✍️ Własne Ogłoszenie" },
          ].map((tab) => (
            <button
              key={tab.value}
              type="button"
              aria-pressed={sourceType === tab.value}
              onClick={() => setSourceType(tab.value as SourceType)}
              className={`rounded-2xl border px-4 py-3 text-sm font-medium transition-colors ${
                sourceType === tab.value
                  ? "border-sage-deep bg-sage-deep text-cream"
                  : "border-sage/20 bg-white text-sage-deep hover:bg-sage/10"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleGenerate} className="mt-6 space-y-5">
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label
                htmlFor="social-media-church"
                className="mb-2 block text-sm font-medium text-sage-deep"
              >
                Kościół
              </label>
              <select
                id="social-media-church"
                value={selectedChurchId}
                onChange={(event) => {
                  setSelectedChurchId(event.target.value);
                  setSelectedEventId("");
                }}
                className={fieldClassName}
                required
              >
                {churches.map((church) => (
                  <option key={church.id} value={church.id}>
                    {church.name}
                    {church.city ? ` · ${church.city}` : ""}
                  </option>
                ))}
              </select>
            </div>

            {sourceType === "event" ? (
              <div>
                <label
                  htmlFor="social-media-event"
                  className="mb-2 block text-sm font-medium text-sage-deep"
                >
                  Nadchodzące wydarzenie
                </label>
                <select
                  id="social-media-event"
                  value={selectedEventId}
                  onChange={(event) => selectEvent(event.target.value)}
                  className={fieldClassName}
                  required
                >
                  <option value="">Wybierz wydarzenie</option>
                  {churchEvents.map((item) => (
                    <option key={item.id} value={String(item.id)}>
                      {item.title} · {formatDate(item.event_date)}
                    </option>
                  ))}
                </select>
                {churchEvents.length === 0 ? (
                  <p className="mt-2 text-sm text-sage-deep/65">
                    Brak nadchodzących wydarzeń dla wybranego kościoła.
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>

          {sourceType === "verse" ? (
            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label
                  htmlFor="social-media-verse-reference"
                  className="mb-2 block text-sm font-medium text-sage-deep"
                >
                  Siglum (opcjonalnie)
                </label>
                <input
                  id="social-media-verse-reference"
                  value={verseReference}
                  onChange={(event) => setVerseReference(event.target.value)}
                  maxLength={160}
                  placeholder="np. Ewangelia Jana 3:16"
                  className={fieldClassName}
                />
              </div>
              <div>
                <label
                  htmlFor="social-media-verse-text"
                  className="mb-2 block text-sm font-medium text-sage-deep"
                >
                  Treść wersetu
                </label>
                <textarea
                  id="social-media-verse-text"
                  value={verseText}
                  onChange={(event) => setVerseText(event.target.value)}
                  maxLength={3000}
                  rows={3}
                  required
                  className={fieldClassName}
                  placeholder="Wpisz lub wklej treść wersetu"
                />
              </div>
            </div>
          ) : null}

          {sourceType === "announcement" ? (
            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label
                  htmlFor="social-media-announcement-title"
                  className="mb-2 block text-sm font-medium text-sage-deep"
                >
                  Tytuł ogłoszenia
                </label>
                <input
                  id="social-media-announcement-title"
                  value={announcementTitle}
                  onChange={(event) =>
                    setAnnouncementTitle(event.target.value)
                  }
                  maxLength={160}
                  className={fieldClassName}
                  placeholder="np. Zapraszamy na spotkanie"
                />
              </div>
              <div>
                <label
                  htmlFor="social-media-announcement-text"
                  className="mb-2 block text-sm font-medium text-sage-deep"
                >
                  Treść ogłoszenia
                </label>
                <textarea
                  id="social-media-announcement-text"
                  value={announcementText}
                  onChange={(event) => setAnnouncementText(event.target.value)}
                  maxLength={3000}
                  rows={3}
                  required
                  className={fieldClassName}
                  placeholder="Podaj najważniejsze informacje"
                />
              </div>
            </div>
          ) : null}

          <button type="submit" disabled={working} className={primaryButtonClassName}>
            {working ? "Przygotowywanie…" : "✨ Wygeneruj Posty z AI"}
          </button>
          <p className="text-xs leading-5 text-sage-deep/60">
            Generator tworzy szablonowe propozycje na podstawie podanych
            treści. Nie korzysta jeszcze z zewnętrznego modelu AI.
          </p>
        </form>
      </section>

      {error ? (
        <p
          className="fixed left-4 right-4 top-4 z-[60] rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 shadow-lg sm:left-auto sm:right-6 sm:max-w-md"
          role="alert"
          aria-live="assertive"
        >
          {error}
        </p>
      ) : null}
      {notice ? (
        <p
          className="fixed left-4 right-4 top-4 z-[60] rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 shadow-lg sm:left-auto sm:right-6 sm:max-w-md"
          role="status"
          aria-live="polite"
        >
          {notice}
        </p>
      ) : null}

      {activePost ? (
        <section className="space-y-5" aria-labelledby="social-media-preview">
          <div>
            <p className="text-sm font-semibold tracking-wide text-sage uppercase">
              Podgląd i akceptacja
            </p>
            <h2
              id="social-media-preview"
              className="mt-2 font-serif text-3xl text-sage-deep"
            >
              Sprawdź propozycje przed zatwierdzeniem
            </h2>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <article className="rounded-3xl border border-blue-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-semibold text-sage-deep">Facebook</h3>
                <button
                  type="button"
                  aria-expanded={facebookPreviewOpen}
                  onClick={() => setFacebookPreviewOpen((open) => !open)}
                  className="rounded-full border border-sage/25 px-3 py-1.5 text-xs font-medium text-sage-deep hover:bg-sage/10"
                >
                  {facebookPreviewOpen ? "Ukryj podgląd" : "Podgląd"}
                </button>
              </div>
              {facebookPreviewOpen ? (
                <div className="mt-4 whitespace-pre-wrap rounded-2xl bg-slate-50 p-4 text-sm leading-6 text-slate-800">
                  {activePost.facebook_content}
                </div>
              ) : null}
              <button
                type="button"
                onClick={() =>
                  void copyPost("facebook", activePost.facebook_content)
                }
                className="mt-4 rounded-full border border-sage/25 px-4 py-2 text-sm font-medium text-sage-deep hover:bg-sage/10"
              >
                {copiedChannel === "facebook"
                  ? "✓ Skopiowano"
                  : "Kopiuj Treść FB"}
              </button>
            </article>

            <article className="rounded-3xl border border-fuchsia-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-semibold text-sage-deep">Instagram</h3>
                <button
                  type="button"
                  aria-expanded={instagramPreviewOpen}
                  onClick={() => setInstagramPreviewOpen((open) => !open)}
                  className="rounded-full border border-sage/25 px-3 py-1.5 text-xs font-medium text-sage-deep hover:bg-sage/10"
                >
                  {instagramPreviewOpen ? "Ukryj podgląd" : "Podgląd"}
                </button>
              </div>
              {instagramPreviewOpen ? (
                <div className="mt-4 whitespace-pre-wrap rounded-2xl bg-gradient-to-br from-amber-50 via-rose-50 to-fuchsia-50 p-4 text-sm leading-6 text-slate-800">
                  {getInstagramPostContent(activePost)}
                </div>
              ) : null}
              <button
                type="button"
                onClick={() =>
                  void copyPost(
                    "instagram",
                    getInstagramPostContent(activePost),
                  )
                }
                className="mt-4 rounded-full border border-sage/25 px-4 py-2 text-sm font-medium text-sage-deep hover:bg-sage/10"
              >
                {copiedChannel === "instagram"
                  ? "✓ Skopiowano"
                  : "Kopiuj Treść Instagram"}
              </button>
            </article>
          </div>

          <SocialPostGraphicPreview
            post={activePost}
            churchName={activeChurch?.name ?? "Wspólnota"}
          />

          {activePost.status === "draft" ? (
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={working}
                onClick={() => void publishPost(activePost)}
                className={primaryButtonClassName}
              >
                {working
                  ? "Zapisywanie…"
                  : "🚀 Zatwierdź i Wyślij (1-Kliknięciem)"}
              </button>
              <button
                type="button"
                disabled={working}
                onClick={() => void deleteDraft(activePost)}
                className="inline-flex items-center justify-center rounded-full border border-red-300 bg-red-50 px-5 py-3 text-sm font-semibold text-red-800 transition-colors hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
              >
                🗑️ Usuń szkic
              </button>
            </div>
          ) : (
            <p className="inline-flex rounded-full bg-emerald-100 px-4 py-2 text-sm font-semibold text-emerald-900">
              ✓ Post zatwierdzony · Opublikowany w historii Ecclesia
            </p>
          )}

          <p className="text-xs leading-5 text-sage-deep/60">
            Zatwierdzenie zapisuje post ze statusem „Opublikowany” w Ecclesia.
            Wysyłka do Facebooka lub Instagrama nie jest jeszcze podłączona.
          </p>
        </section>
      ) : null}

      <section className="space-y-5" aria-labelledby="social-media-history">
        <div>
          <p className="text-sm font-semibold tracking-wide text-sage uppercase">
            Archiwum
          </p>
          <h2
            id="social-media-history"
            className="mt-2 font-serif text-3xl text-sage-deep"
          >
            Historia postów
          </h2>
        </div>

        {posts.length === 0 ? (
          <p className="rounded-3xl border border-sage/15 bg-card p-6 text-sm text-sage-deep/70">
            Nie ma jeszcze szkiców ani zatwierdzonych postów.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-3xl border border-sage/15 bg-card shadow-sm">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-sage/15 text-sage-deep/70">
                <tr>
                  <th scope="col" className="px-5 py-4 font-medium">
                    Post
                  </th>
                  <th scope="col" className="px-5 py-4 font-medium">
                    Kościół
                  </th>
                  <th scope="col" className="px-5 py-4 font-medium">
                    Data
                  </th>
                  <th scope="col" className="px-5 py-4 font-medium">
                    Status
                  </th>
                  <th scope="col" className="px-5 py-4 font-medium">
                    Akcja
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sage/10">
                {posts.map((post) => (
                  <tr key={post.id}>
                    <td className="px-5 py-4 font-medium text-sage-deep">
                      {post.source_title}
                    </td>
                    <td className="px-5 py-4 text-sage-deep/75">
                      {churches.find((church) => church.id === post.church_id)
                        ?.name ?? "Kościół"}
                    </td>
                    <td className="px-5 py-4 text-sage-deep/75">
                      {formatDate(post.published_at ?? post.created_at)}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                          post.status === "published"
                            ? "bg-emerald-100 text-emerald-900"
                            : "bg-amber-100 text-amber-900"
                        }`}
                      >
                        {getStatusLabel(post.status)}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            setActivePostId(post.id);
                            setFacebookPreviewOpen(true);
                            setInstagramPreviewOpen(true);
                            setNotice(null);
                            setError(null);
                            window.scrollTo({ top: 0, behavior: "smooth" });
                          }}
                          className="font-medium text-sage-deep underline-offset-4 hover:underline"
                        >
                          Podgląd
                        </button>
                        {post.status === "draft" ? (
                          <button
                            type="button"
                            disabled={working}
                            onClick={() => void deleteDraft(post)}
                            className="font-medium text-red-700 underline-offset-4 hover:underline disabled:opacity-60"
                          >
                            🗑️ Usuń
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
