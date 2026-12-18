"use client";

import { io } from "next/cache";
import { type FormEvent, use, useEffect, useEffectEvent, useRef, useState } from "react";
import { CollapsibleForm } from "@/components/CollapsibleForm";
import { ContentTranslator } from "@/components/ContentTranslator";
import { createClient } from "@/lib/supabase/client";
import { getLanguage, languages } from "@/lib/languages";
import { useLanguage } from "@/context/LanguageContext";
import { ChatContextButton } from "@/components/ChatContextButton";

type Prayer = {
  id: string;
  title: string;
  content: string;
  author_name: string | null;
  is_anonymous: boolean;
  created_at: string;
  prayer_count: number;
  church_id: string | null;
  is_public: boolean;
  status: "active" | "answered";
  expires_at: string;
  language_code: string;
  is_owner: boolean;
  is_approved: boolean;
};

type PrayerRecord = Omit<Prayer, "is_owner">;
type PrayerTab = "active" | "mine" | "answered";
type PrayerUpdate = Partial<Pick<Prayer, "status" | "expires_at">>;
const rejectionReasons = ["profanity", "offensive", "personal_data", "safety", "other"] as const;
type RejectionReason = (typeof rejectionReasons)[number];
type PrayerRejection = { prayer_id: string; reason: RejectionReason; note: string | null };
export type PendingPublicPrayer = Pick<
  Prayer,
  "id" | "title" | "content" | "author_name" | "is_anonymous"
>;

type PrayerWallProps = {
  initialPrayers: Prayer[];
  userId: string | null;
  churchId: string | null;
  moderatedChurchIds: string[];
  isPlatformAdmin: boolean;
  initialPendingPublicPrayers: PendingPublicPrayer[];
  moderationLoadError: string | null;
  mySupportedPrayerIds: string[];
  prayerSupportError: string | null;
  prayerLoadError: string | null;
  authorName: string | null;
  profileWarning: string | null;
  ownerWarning: boolean;
  authWarning: string | null;
  initialContactablePrayerIds: string[];
  initialContactAvailabilityError: boolean;
};

function formatCreatedAt(value: string, locale: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  const supportedLocale =
    Intl.DateTimeFormat.supportedLocalesOf([locale])[0] ?? "pl-PL";

  return new Intl.DateTimeFormat(supportedLocale, {
    timeZone: "Europe/Warsaw",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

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

function getPrayerAuthorLabel(
  prayer: Pick<Prayer, "is_anonymous" | "author_name">,
  t: (key: string) => string,
) {
  return prayer.is_anonymous
    ? t("prayerWall.anonymousName")
    : prayer.author_name || t("prayerWall.userName");
}

function isRejectionReason(value: string): value is RejectionReason {
  return rejectionReasons.some((reason) => reason === value);
}

function getExpirationDate(expirationDays: string) {
  return new Date(
    Date.now() + Number(expirationDays) * 24 * 60 * 60 * 1000,
  ).toISOString();
}

function parsePrayerRecord(value: unknown): PrayerRecord {
  if (typeof value !== "object" || value === null) {
    throw new Error("Intencja ma nieprawidłowy format.");
  }

  const record = value as Record<string, unknown>;
  if (
    typeof record.id !== "string" ||
    typeof record.title !== "string" ||
    typeof record.content !== "string" ||
    (record.author_name !== null && typeof record.author_name !== "string") ||
    typeof record.is_anonymous !== "boolean" ||
    typeof record.created_at !== "string" ||
    (typeof record.prayer_count !== "number" &&
      record.prayer_count !== null) ||
    (record.church_id !== null && typeof record.church_id !== "string") ||
    typeof record.is_public !== "boolean" ||
    typeof record.is_approved !== "boolean" ||
    (record.status !== "active" && record.status !== "answered") ||
    typeof record.expires_at !== "string" ||
    (record.language_code !== undefined &&
      record.language_code !== null &&
      typeof record.language_code !== "string")
  ) {
    throw new Error("Intencja ma nieprawidłowy format.");
  }

  return {
    ...record,
    language_code:
      typeof record.language_code === "string" ? record.language_code : "PL",
  } as PrayerRecord;
}

function parsePrayerRecords(value: unknown) {
  if (!Array.isArray(value)) {
    throw new Error("Nieprawidłowa odpowiedź listy intencji.");
  }

  return value.map((record: unknown) => parsePrayerRecord(record));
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

export function PrayerWall({
  initialPrayers,
  userId,
  churchId,
  moderatedChurchIds,
  isPlatformAdmin,
  initialPendingPublicPrayers,
  moderationLoadError,
  mySupportedPrayerIds: initialSupportedPrayerIds,
  prayerSupportError,
  prayerLoadError,
  authorName,
  profileWarning,
  ownerWarning,
  authWarning,
  initialContactablePrayerIds,
  initialContactAvailabilityError,
}: PrayerWallProps) {
  const { currentLanguage, t } = useLanguage();
  use(io());
  const [prayers, setPrayers] = useState(initialPrayers);
  const [contactablePrayerIds, setContactablePrayerIds] = useState(
    () => new Set(initialContactablePrayerIds),
  );
  const [contactAvailabilityError, setContactAvailabilityError] = useState(
    initialContactAvailabilityError,
  );
  const [pendingPublicPrayers, setPendingPublicPrayers] = useState(initialPendingPublicPrayers);
  const [moderatingPrayerId, setModeratingPrayerId] = useState<string | null>(null);
  const [moderationError, setModerationError] = useState<string | null>(null);
  const [myRejections, setMyRejections] = useState<Map<string, PrayerRejection>>(() => new Map());
  const [currentTime, setCurrentTime] = useState(0);
  const [activeTab, setActiveTab] = useState<PrayerTab>("active");
  const [loadingPrayers, setLoadingPrayers] = useState(false);
  const [prayerListError, setPrayerListError] = useState(prayerLoadError);
  const [mySupportedPrayerIds, setMySupportedPrayerIds] = useState(
    () => new Set(initialSupportedPrayerIds),
  );
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [expirationDays, setExpirationDays] = useState("30");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [prayingFor, setPrayingFor] = useState<Set<string>>(() => new Set());
  const [updatingPrayerIds, setUpdatingPrayerIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [prayerError, setPrayerError] = useState<string | null>(
    prayerSupportError,
  );
  const [notice, setNotice] = useState<string | null>(null);
  const prayerFetchSequence = useRef(0);
  const moderationFetchSequence = useRef(0);
  const prayerBackgroundPending = useRef(false);
  const moderationBackgroundPending = useRef(false);

  useEffect(() => {
    const updateCurrentTime = () => setCurrentTime(Date.now());
    updateCurrentTime();
    const intervalId = window.setInterval(updateCurrentTime, 60_000);
    return () => window.clearInterval(intervalId);
  }, []);

  async function handleTabSelect(tab: PrayerTab, background = false) {
    if (tab === "mine" && !userId) {
      setNotice(t("prayerWall.loginToMine"));
      return;
    }

    const requestId = ++prayerFetchSequence.current;
    if (!background) {
      setActiveTab(tab);
      setLoadingPrayers(true);
      setPrayerListError(null);
      setNotice(null);
    }

    try {
      const supabase = createClient();
      let rows: PrayerRecord[] = [];
      let ownedPrayerIds = new Set<string>();
      let availableContactIds = new Set<string>();
      let availabilityError = false;
      let supportedIds: Set<string> | null = null;
      const rejections = new Map<string, PrayerRejection>();

      if (userId) {
        const { data, error } = await supabase.from("prayer_supports")
          .select("prayer_request_id").eq("user_id", userId);
        if (error) throw error;
        supportedIds = new Set((data ?? [])
          .map((support) => support.prayer_request_id)
          .filter((id): id is string => id !== null));
      }

      if (tab === "mine") {
        const [prayersResult, rejectionsResult] = await Promise.all([
          supabase.rpc("get_my_prayers"),
          supabase.rpc("get_my_prayer_rejections"),
        ]);
        if (prayersResult.error) throw prayersResult.error;
        if (rejectionsResult.error) throw rejectionsResult.error;
        if (!rejectionsResult.data) throw new Error(t("prayerWall.rejectionLoadError"));
        rows = parsePrayerRecords(prayersResult.data ?? []);
        for (const rejection of rejectionsResult.data) {
          if (!isRejectionReason(rejection.reason)) {
            throw new Error(t("prayerWall.rejectionLoadError"));
          }
          rejections.set(rejection.prayer_id, { ...rejection, reason: rejection.reason });
        }
        ownedPrayerIds = new Set(rows.map((prayer) => prayer.id));
      } else {
        let request = supabase
          .from("prayers")
          .select(
            "id, title, content, author_name, is_anonymous, created_at, prayer_count, church_id, is_public, status, expires_at, language_code, is_approved",
          )
          .order("created_at", { ascending: false });

        if (tab === "active") {
          request = request
            .eq("status", "active")
            .gt("expires_at", new Date().toISOString());
        } else {
          request = request.eq("status", "answered");
        }

        const { data, error } = await request;
        if (error) {
          throw error;
        }
        rows = parsePrayerRecords(data ?? []).filter(
          (prayer) => prayer.church_id !== null || prayer.is_approved,
        );

        if (tab === "active" && userId && rows.length > 0) {
          const { data: ownedRows, error: ownershipError } =
            await supabase.rpc("get_my_prayer_ids");

          if (ownershipError) {
            throw ownershipError;
          }

          const allOwnedPrayerIds = new Set(parsePrayerIds(ownedRows ?? []));
          ownedPrayerIds = new Set(
            rows
              .filter((prayer) => allOwnedPrayerIds.has(prayer.id))
              .map((prayer) => prayer.id),
          );
        }
      }

      if (userId && tab === "active" && rows.length > 0) {
        const { data, error } = await supabase.rpc("get_contactable_prayer_ids", {
          prayer_ids: rows.map((prayer) => prayer.id),
        });
        if (error) {
          console.error("Failed to load contactable prayer IDs.", error);
          availabilityError = true;
        } else {
          try {
            availableContactIds = new Set(parsePrayerIds(data));
          } catch (error) {
            console.error("Failed to parse contactable prayer IDs.", error);
            availabilityError = true;
          }
        }
      }
      if (requestId !== prayerFetchSequence.current) return;
      setPrayerListError(null);
      if (supportedIds) setMySupportedPrayerIds(supportedIds);
      setContactAvailabilityError(availabilityError);
      setContactablePrayerIds(availableContactIds);
      setMyRejections(rejections);
      setPrayers(
        rows.map((prayer) => ({
          ...prayer,
          prayer_count: prayer.prayer_count ?? 0,
          is_owner: ownedPrayerIds.has(prayer.id),
        })),
      );
    } catch (error) {
      if (requestId !== prayerFetchSequence.current) return;
      console.error(`Failed to load ${tab} prayer requests.`, error);
      setPrayerListError(getErrorMessage(error));
      if (!background) {
        setMyRejections(new Map());
        setPrayers([]);
      }
    } finally {
      if (requestId === prayerFetchSequence.current) setLoadingPrayers(false);
    }
  }

  const refreshVisiblePrayers = useEffectEvent(() => {
    if (document.visibilityState !== "visible" || loadingPrayers || submitting ||
      moderatingPrayerId || prayingFor.size || updatingPrayerIds.size) return;
    if (!prayerBackgroundPending.current) {
      prayerBackgroundPending.current = true;
      void handleTabSelect(activeTab, true).finally(() => {
        prayerBackgroundPending.current = false;
      });
    }
    if (isPlatformAdmin && !moderationBackgroundPending.current) {
      moderationBackgroundPending.current = true;
      const requestId = ++moderationFetchSequence.current;
      void (async () => {
        try {
          const { data, error } = await createClient().rpc("list_pending_public_prayers");
          if (requestId !== moderationFetchSequence.current) return;
          if (error) {
            setModerationError(error.message);
          } else {
            setPendingPublicPrayers(data ?? []);
            setModerationError(null);
          }
        } catch (error) {
          if (requestId === moderationFetchSequence.current) {
            setModerationError(getErrorMessage(error));
          }
        } finally {
          moderationBackgroundPending.current = false;
        }
      })();
    }
  });

  useEffect(() => {
    const intervalId = window.setInterval(() => refreshVisiblePrayers(), 15_000);
    const onVisibilityChange = () => refreshVisiblePrayers();
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      prayerFetchSequence.current += 1;
      moderationFetchSequence.current += 1;
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  function invalidatePrayerRefresh() {
    prayerFetchSequence.current += 1;
    setLoadingPrayers(false);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    invalidatePrayerRefresh();
    moderationFetchSequence.current += 1;
    setFormError(null);
    setNotice(null);

    setSubmitting(true);

    try {
      const supabase = createClient();
      const expiresAt = getExpirationDate(expirationDays);
      const { error: insertError } = await supabase
        .from("prayers")
        .insert({
          title: title.trim(),
          content: content.trim(),
          author_name: isAnonymous || !userId ? "Anonim" : authorName || "Użytkownik",
          is_anonymous: isAnonymous || !userId,
          prayer_count: 0,
          church_id: churchId,
          is_public: true,
          status: "active",
          expires_at: expiresAt,
          language_code: currentLanguage,
          user_id: userId,
        });

      if (insertError) {
        setFormError(insertError.message);
        return;
      }

      if (!churchId && isPlatformAdmin) {
        const { data, error } = await supabase.rpc("list_pending_public_prayers");
        if (error) {
          setPrayerError(error.message);
        } else {
          setPendingPublicPrayers(data ?? []);
        }
      }

      await handleTabSelect(!churchId && userId ? "mine" : "active");
      setTitle("");
      setContent("");
      setExpirationDays("30");
      setIsAnonymous(false);
      setNotice(churchId ? t("prayerWall.publishedNotice") : t("prayerWall.moderationNotice"));
      setIsFormOpen(false);
    } catch (caughtError) {
      setFormError(
        caughtError instanceof Error
          ? caughtError.message
          : t("prayerWall.submitError"),
      );
    } finally {
      setSubmitting(false);
    }
  }

  function canModerate(prayer: Prayer) {
    return prayer.church_id === null
      ? isPlatformAdmin
      : moderatedChurchIds.includes(prayer.church_id);
  }

  async function approvePublicPrayer(id: string) {
    invalidatePrayerRefresh();
    moderationFetchSequence.current += 1;
    setModerationError(null);
    setModeratingPrayerId(id);
    try {
      const { error } = await createClient().rpc("moderate_public_prayer", {
        target_prayer_id: id,
        approve: true,
      });
      if (error) throw error;
      setPendingPublicPrayers((current) => current.filter((prayer) => prayer.id !== id));
      await handleTabSelect("active");
      setNotice(t("prayerWall.moderationApproved"));
    } catch (error) {
      setModerationError(getErrorMessage(error));
    } finally {
      setModeratingPrayerId(null);
    }
  }

  async function rejectPublicPrayer(event: FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const reason = formData.get("reason");
    const note = formData.get("note");
    if (typeof reason !== "string" || !isRejectionReason(reason) || typeof note !== "string" || note.length > 500) {
      setModerationError(t("prayerWall.rejectionInvalid"));
      return;
    }

    invalidatePrayerRefresh();
    moderationFetchSequence.current += 1;
    setModerationError(null);
    setModeratingPrayerId(id);
    try {
      const { error } = await createClient().rpc("reject_public_prayer", {
        target_prayer_id: id,
        rejection_reason: reason,
        rejection_note: note,
      });
      if (error) throw error;
      setPendingPublicPrayers((current) => current.filter((prayer) => prayer.id !== id));
      setNotice(t("prayerWall.rejectionSent"));
    } catch (error) {
      setModerationError(getErrorMessage(error));
    } finally {
      setModeratingPrayerId(null);
    }
  }

  async function updateOwnPrayer(
    prayerId: string,
    updates: PrayerUpdate,
    successMessage: string,
  ) {
    const prayer = prayers.find((item) => item.id === prayerId);
    if (
      !prayer ||
      (!prayer.is_owner && !canModerate(prayer)) ||
      updatingPrayerIds.has(prayerId)
    ) {
      return;
    }

    invalidatePrayerRefresh();
    setUpdatingPrayerIds((current) => new Set(current).add(prayerId));
    setPrayerError(null);
    setNotice(null);

    try {
      const supabase = createClient();
      const action = updates.status === "answered" ? "answered" : "extend";
      let expiresAt = updates.expires_at ?? prayer.expires_at;

      if (prayer.is_owner) {
        const { data, error } = await supabase.rpc("manage_own_prayer", {
          target_prayer_id: prayerId,
          action,
        }).single();
        if (error) throw error;
        if (data.updated_expires_at !== null) {
          expiresAt = data.updated_expires_at;
        } else if (action === "extend") {
          throw new Error("Nie udało się potwierdzić nowego terminu intencji.");
        }
      } else {
        const { data, error } = await supabase
          .from("prayers")
          .update(updates)
          .eq("id", prayerId)
          .select("id")
          .maybeSingle();
        if (error) throw error;
        if (!data) {
          throw new Error("Nie udało się zaktualizować tej intencji.");
        }
      }

      setPrayers((current) => {
        if (action === "answered" && activeTab === "active") {
          return current.filter((item) => item.id !== prayerId);
        }
        return current.map((item) =>
          item.id === prayerId
            ? { ...item, status: action === "answered" ? "answered" : item.status, expires_at: expiresAt }
            : item,
        );
      });
      setNotice(successMessage);
    } catch (error) {
      console.error("Failed to update prayer request.", error);
      setPrayerError(getErrorMessage(error));
    } finally {
      setUpdatingPrayerIds((current) => {
        const next = new Set(current);
        next.delete(prayerId);
        return next;
      });
    }
  }

  async function handlePray(prayerId: string) {
    const prayer = prayers.find((item) => item.id === prayerId);

    if (!userId || !prayer || prayingFor.has(prayerId)) {
      return;
    }

    invalidatePrayerRefresh();
    const hasSupported = mySupportedPrayerIds.has(prayerId);
    const previousCount = prayer.prayer_count;
    const nextCount = hasSupported
      ? Math.max(0, previousCount - 1)
      : previousCount + 1;
    setPrayingFor((current) => new Set(current).add(prayerId));
    setPrayers((current) =>
      current.map((item) =>
        item.id === prayerId
          ? { ...item, prayer_count: nextCount }
          : item,
      ),
    );
    setMySupportedPrayerIds((current) => {
      const next = new Set(current);
      if (hasSupported) {
        next.delete(prayerId);
      } else {
        next.add(prayerId);
      }
      return next;
    });
    setPrayerError(null);

    try {
      const supabase = createClient();
      if (hasSupported) {
        const { data: deletedSupport, error: supportError } = await supabase
          .from("prayer_supports")
          .delete()
          .eq("prayer_id", prayerId)
          .eq("user_id", userId)
          .select("id")
          .maybeSingle();

        if (supportError) {
          throw new Error(supportError.message);
        }
        if (!deletedSupport) {
          throw new Error("Nie znaleziono zapisanego wsparcia modlitewnego.");
        }
      } else {
        const { error: supportError } = await supabase
          .from("prayer_supports")
          .insert({ prayer_id: prayerId, user_id: userId });

        if (supportError) {
          throw new Error(supportError.message);
        }
      }
    } catch (caughtError) {
      setPrayers((current) =>
        current.map((item) =>
          item.id === prayerId
            ? { ...item, prayer_count: previousCount }
            : item,
        ),
      );
      setMySupportedPrayerIds((current) => {
        const next = new Set(current);
        if (hasSupported) {
          next.add(prayerId);
        } else {
          next.delete(prayerId);
        }
        return next;
      });
      console.error("Failed to toggle prayer support.", caughtError);
      setPrayerError(
        caughtError instanceof Error
          ? caughtError.message
          : "Nie udało się zaktualizować licznika modlitw.",
      );
    } finally {
      setPrayingFor((current) => {
        const next = new Set(current);
        next.delete(prayerId);
        return next;
      });
    }
  }

  const inputClassName =
    "w-full rounded-2xl border border-sage/25 bg-white px-4 py-3 text-sage-deep outline-none ring-sage/40 focus:ring-2";
  const visiblePrayers =
    activeTab === "active" && currentTime > 0
      ? prayers.filter(
          (prayer) =>
            prayer.status !== "active" ||
            new Date(prayer.expires_at).getTime() > currentTime,
        )
      : prayers;

  return (
    <div>
      {authWarning ? (
        <p className="mb-5 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900" role="alert">
          {authWarning}
        </p>
      ) : null}
      {profileWarning ? (
        <p className="mb-5 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900" role="status">
          {profileWarning}
        </p>
      ) : null}
      {ownerWarning ? (
        <p
          className="mb-5 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900"
          role="status"
        >
          {t("prayerWall.ownerError")}
        </p>
      ) : null}
      {contactAvailabilityError ? (
        <p
          className="mb-5 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900"
          role="alert"
        >
          {t("chat.contactCheckError")}
        </p>
      ) : null}
      {prayerListError ? (
        <p
          className="mb-5 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900"
          role="alert"
        >
          Nie udało się pobrać intencji: {prayerListError}
        </p>
      ) : null}

        <CollapsibleForm
          id="prayer-create-panel"
          label={t("prayerWall.addPrayer")}
          closeLabel={t("common.close")}
          isOpen={isFormOpen}
          onToggle={() => {
            setIsFormOpen((current) => !current);
            setFormError(null);
            setNotice(null);
          }}
        >
          <form
            className="rounded-3xl border border-sage/15 bg-card p-5 shadow-sm sm:p-7"
            onSubmit={handleSubmit}
          >
            <h2 className="font-serif text-2xl text-sage-deep">
              {t("prayerWall.formTitle")}
            </h2>
            <p className="mt-2 text-sm leading-6 text-sage-deep/70">
              {t("prayerWall.formDescription")}
            </p>
            {!churchId ? (
              <p className="mt-3 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
                {t("prayerWall.moderationInfo")}
                {!userId ? ` ${t("prayerWall.guestModerationInfo")}` : null}
              </p>
            ) : null}

            <div className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="prayer-title"
                  className="mb-1 block text-sm font-medium text-sage-deep"
                >
                  {t("prayerWall.titleLabel")}
                </label>
                <input
                  id="prayer-title"
                  name="title"
                  required
                  maxLength={120}
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  className={inputClassName}
                />
              </div>
              <div>
                <label
                  htmlFor="prayer-content"
                  className="mb-1 block text-sm font-medium text-sage-deep"
                >
                  {t("prayerWall.contentLabel")}
                </label>
                <textarea
                  id="prayer-content"
                  name="content"
                  required
                  rows={4}
                  value={content}
                  onChange={(event) => setContent(event.target.value)}
                  className={`${inputClassName} resize-y`}
                />
              </div>
              <div>
                <label
                  htmlFor="prayer-expiration"
                  className="mb-1 block text-sm font-medium text-sage-deep"
                >
                  {t("prayerWall.expiration")}
                </label>
                <select
                  id="prayer-expiration"
                  name="expiration-days"
                  value={expirationDays}
                  onChange={(event) => setExpirationDays(event.target.value)}
                  className={inputClassName}
                >
                  <option value="2">{t("prayerWall.urgent")}</option>
                  <option value="7">{t("prayerWall.oneWeek")}</option>
                  <option value="30">{t("prayerWall.standard")}</option>
                  <option value="90">{t("prayerWall.longTerm")}</option>
                </select>
              </div>
              <label className="flex items-center gap-3 text-sm text-sage-deep">
                <input
                  type="checkbox"
                  checked={isAnonymous}
                  onChange={(event) => setIsAnonymous(event.target.checked)}
                  className="h-4 w-4 rounded border-sage/40 accent-sage-deep"
                />
                {t("prayerWall.anonymous")}
              </label>
            </div>

            {formError ? (
              <p
                className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800"
                role="alert"
              >
                {formError}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={submitting}
              className="mt-5 rounded-full bg-sage-deep px-5 py-3 text-sm font-medium text-cream transition-colors hover:bg-sage disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? t("prayerWall.publishing") : t("prayerWall.publish")}
            </button>
          </form>
        </CollapsibleForm>

      {isPlatformAdmin ? (
        <section className="mt-8 rounded-3xl border border-sage/15 bg-card p-5">
          <h2 className="font-serif text-2xl text-sage-deep">{t("prayerWall.moderationTitle")}</h2>
          {moderationLoadError ? (
            <p role="alert" className="mt-3 text-sm text-red-800">
              {t("prayerWall.moderationLoadError")} {moderationLoadError}
            </p>
          ) : pendingPublicPrayers.length === 0 ? (
            <p className="mt-3 text-sm text-sage-deep/70">{t("prayerWall.moderationEmpty")}</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {pendingPublicPrayers.map((prayer) => (
                <li key={prayer.id} className="rounded-2xl bg-white p-4">
                  <p className="font-medium text-sage-deep">{prayer.title}</p>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-sage-deep/75">{prayer.content}</p>
                  <p className="mt-2 whitespace-pre-wrap break-words text-sm text-sage-deep/75">
                    {t("prayerWall.moderationAuthor")}: {getPrayerAuthorLabel(prayer, t)}
                  </p>
                  <button type="button" disabled={moderatingPrayerId !== null}
                    onClick={() => void approvePublicPrayer(prayer.id)}
                    className="mt-3 rounded-full bg-sage-deep px-4 py-2 text-sm text-white disabled:opacity-60">
                    {moderatingPrayerId === prayer.id ? t("prayerWall.moderationWorking") : t("prayerWall.moderationApprove")}
                  </button>
                  <form className="mt-4 border-t border-sage/15 pt-4" onSubmit={(event) => void rejectPublicPrayer(event, prayer.id)}>
                    <label htmlFor={`rejection-reason-${prayer.id}`} className="block text-sm font-medium text-sage-deep">
                      {t("prayerWall.rejectionReason")}
                    </label>
                    <select id={`rejection-reason-${prayer.id}`} name="reason" required defaultValue=""
                      disabled={moderatingPrayerId !== null}
                      className="mt-1 w-full rounded-xl border border-sage/25 bg-white px-3 py-2 text-sm text-sage-deep">
                      <option value="" disabled>{t("prayerWall.rejectionChoose")}</option>
                      {rejectionReasons.map((reason) => (
                        <option key={reason} value={reason}>{t(`prayerWall.rejectionReasons.${reason}`)}</option>
                      ))}
                    </select>
                    <label htmlFor={`rejection-note-${prayer.id}`} className="mt-3 block text-sm font-medium text-sage-deep">
                      {t("prayerWall.rejectionNote")}
                    </label>
                    <textarea id={`rejection-note-${prayer.id}`} name="note" maxLength={500} rows={2}
                      disabled={moderatingPrayerId !== null}
                      className="mt-1 w-full rounded-xl border border-sage/25 bg-white px-3 py-2 text-sm text-sage-deep" />
                    <p className="mt-1 text-xs text-sage-deep/70">{t("prayerWall.rejectionNoteHint")}</p>
                    <button type="submit" disabled={moderatingPrayerId !== null}
                      className="mt-3 rounded-full border border-red-300 px-4 py-2 text-sm font-medium text-red-800 disabled:cursor-wait disabled:opacity-60">
                      {moderatingPrayerId === prayer.id ? t("prayerWall.moderationWorking") : t("prayerWall.rejectionAction")}
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          )}
          {moderationError ? (
            <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
              {t("prayerWall.moderationActionError")} {moderationError}
            </p>
          ) : null}
        </section>
      ) : null}

      {notice ? (
        <p
          className="mt-4 rounded-2xl bg-sage/10 px-4 py-3 text-sm text-sage-deep"
          role="status"
        >
          {notice}
        </p>
      ) : null}

      <nav
        className="mt-8 flex flex-wrap gap-2"
        aria-label="Filtrowanie intencji modlitewnych"
      >
        {(
          [
            ["active", `🙏 ${t("prayerWall.tabs.active")}`],
            ["mine", `👤 ${t("prayerWall.tabs.myPrayers")}`],
            ["answered", `🙌 ${t("prayerWall.tabs.answered")}`],
          ] as const
        ).map(([tab, label]) => (
          <button
            key={tab}
            type="button"
            aria-pressed={activeTab === tab}
            disabled={loadingPrayers}
            onClick={() => void handleTabSelect(tab)}
            className={`rounded-full px-4 py-2 text-sm font-medium transition-colors disabled:cursor-wait disabled:opacity-60 ${
              activeTab === tab
                ? "bg-sage-deep text-cream"
                : "border border-sage/25 bg-white text-sage-deep hover:bg-sage/10"
            }`}
          >
            {label}
          </button>
        ))}
      </nav>

      {loadingPrayers ? (
        <p className="mt-8 rounded-3xl border border-sage/15 bg-card p-8 text-center text-sage-deep/75">
          {t("prayerWall.loading")}
        </p>
      ) : (
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {visiblePrayers.length === 0 ? (
            <div className="rounded-3xl border border-sage/15 bg-card p-8 text-center text-sage-deep/75 md:col-span-2">
              <p>
                {prayerListError
                  ? t("prayerWall.emptyAfterError")
                  : t("prayerWall.empty")}
              </p>
              <button
                type="button"
                onClick={() => {
                  setIsFormOpen(true);
                  setFormError(null);
                }}
                className="mt-5 rounded-full bg-sage-deep px-5 py-3 text-sm font-medium text-cream transition-colors hover:bg-sage"
              >
                {t("prayerWall.addFirst")}
              </button>
            </div>
          ) : (
            visiblePrayers.map((prayer) => {
              const totalPrayersCount = prayer.prayer_count ?? 0;
              const languageCode = prayer.language_code?.trim() || "PL";
              const prayerLanguage = languages.find(
                (language) => language.code === languageCode.toUpperCase(),
              );
              const hasCurrentUserSupportedPrayer =
                mySupportedPrayerIds.has(prayer.id);
              const hasExpired =
                currentTime > 0 &&
                new Date(prayer.expires_at).getTime() <= currentTime;
              const rejection = myRejections.get(prayer.id);
              const isPendingModeration =
                prayer.church_id === null && !prayer.is_approved && !rejection;
              const isActive = prayer.status === "active" && !hasExpired && !rejection;
              const statusLabel =
                rejection
                  ? t("prayerWall.rejectedStatus")
                  : prayer.status === "answered"
                  ? t("prayerWall.answeredStatus")
                  : hasExpired
                    ? t("prayerWall.expiredStatus")
                    : t("prayerWall.activeStatus");
              return (
                <article
                  key={prayer.id}
                  className="rounded-3xl border border-sage/15 bg-card p-5 shadow-sm sm:p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-sage/15 px-3 py-1 text-xs font-medium text-sage-deep">
                        {statusLabel}
                      </span>
                      {isPendingModeration && prayer.is_owner ? (
                        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-900">
                          {t("prayerWall.moderationNotice")}
                        </span>
                      ) : null}
                      {prayer.is_anonymous ? (
                        <span className="rounded-full bg-sage/15 px-3 py-1 text-xs font-medium text-sage-deep">
                          {getPrayerAuthorLabel(prayer, t)}
                        </span>
                      ) : (
                        <span className="text-sm font-medium text-sage-deep">
                          {getPrayerAuthorLabel(prayer, t)}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-sage/10 px-3 py-1 text-xs font-medium text-sage-deep">
                        <span aria-hidden="true">
                          {prayerLanguage?.flag ?? "🌐"}
                        </span>
                        {prayerLanguage?.label ?? languageCode}
                      </span>
                    </div>
                    <time
                      dateTime={prayer.created_at}
                      className="text-xs text-sage-deep/60"
                    >
                      {formatCreatedAt(
                        prayer.created_at,
                        getLanguage(currentLanguage).htmlLang,
                      )}
                    </time>
                  </div>

                  <ContentTranslator
                    content={{ title: prayer.title, content: prayer.content }}
                    sourceLang={prayer.language_code}
                    targetLang={currentLanguage}
                  >
                    {({ values, button, error }) => (
                      <>
                        <h2 className="mt-4 font-serif text-2xl leading-snug text-sage-deep">
                          {values.title}
                        </h2>
                        <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-sage-deep/80">
                          {values.content}
                        </p>
                        {button || error ? (
                          <div className="mt-2">
                            {button}
                            {error ? (
                              <p
                                className="mt-2 text-xs text-red-700"
                                role="alert"
                              >
                                {error}
                              </p>
                            ) : null}
                          </div>
                        ) : null}
                      </>
                    )}
                  </ContentTranslator>
                  {rejection ? (
                    <div className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-900">
                      <p><strong>{t("prayerWall.rejectionReason")}:</strong> {t(`prayerWall.rejectionReasons.${rejection.reason}`)}</p>
                      {rejection.note ? (
                        <p className="mt-2 whitespace-pre-wrap break-words"><strong>{t("prayerWall.rejectionNote")}:</strong> {rejection.note}</p>
                      ) : null}
                      <p className="mt-2">{t("prayerWall.rejectedHelp")}</p>
                    </div>
                  ) : null}
                  <p className="mt-3 text-xs text-sage-deep/60">
                    {t("prayerWall.expiresAt")}{" "}
                    {formatCreatedAt(
                      prayer.expires_at,
                      getLanguage(currentLanguage).htmlLang,
                    )}
                  </p>

                  <button
                    type="button"
                    disabled={
                      !userId ||
                      !isActive ||
                      isPendingModeration ||
                      Boolean(prayerSupportError) ||
                      prayingFor.has(prayer.id)
                    }
                    onClick={() => handlePray(prayer.id)}
                    className={`mt-5 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm transition-colors disabled:cursor-not-allowed ${
                      hasCurrentUserSupportedPrayer
                        ? "bg-emerald-600 font-medium text-white shadow-sm"
                        : "border border-emerald-200 text-emerald-800 hover:bg-emerald-50 disabled:opacity-60"
                    }`}
                    title={
                      !isActive
                        ? t("prayerWall.inactivePrayer")
                        : isPendingModeration
                          ? t("prayerWall.moderationNotice")
                          : !userId
                            ? t("prayerWall.loginToPray")
                            : prayerSupportError
                              ? t("prayerWall.supportLoadFailed")
                              : undefined
                    }
                  >
                    {!isActive
                      ? `🙏 ${statusLabel}`
                      : hasCurrentUserSupportedPrayer
                        ? `🙏 ${t("prayerWall.prayedBtn")} (${totalPrayersCount})`
                        : userId
                          ? `🙏 ${t("prayerWall.prayBtn")} (${totalPrayersCount})`
                          : `🔒 ${t("prayerWall.loginToHelp")} (${totalPrayersCount})`}
                  </button>

                  {userId &&
                  !prayer.is_owner &&
                  contactablePrayerIds.has(prayer.id) &&
                  !prayer.is_anonymous &&
                  prayer.is_public &&
                  prayer.is_approved &&
                  isActive ? (
                    <ChatContextButton
                      contextType="prayer_intention"
                      contextId={prayer.id}
                    />
                  ) : null}

                  {!rejection && (prayer.is_owner || canModerate(prayer)) && prayer.status === "active" ? (
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={updatingPrayerIds.has(prayer.id)}
                        onClick={() =>
                          void updateOwnPrayer(
                            prayer.id,
                            { status: "answered" },
                            t("prayerWall.answeredNotice"),
                          )
                        }
                        className="rounded-full border border-emerald-200 px-4 py-2 text-sm font-medium text-emerald-800 transition-colors hover:bg-emerald-50 disabled:cursor-wait disabled:opacity-60"
                      >
                        {t("prayerWall.answeredAction")}
                      </button>
                      <button
                        type="button"
                        disabled={updatingPrayerIds.has(prayer.id)}
                        onClick={() =>
                          void updateOwnPrayer(
                            prayer.id,
                            {
                              expires_at: new Date(
                                Date.now() + 30 * 24 * 60 * 60 * 1000,
                              ).toISOString(),
                            },
                            t("prayerWall.extendedNotice"),
                          )
                        }
                        className="rounded-full border border-sage/25 px-4 py-2 text-sm font-medium text-sage-deep transition-colors hover:bg-sage/10 disabled:cursor-wait disabled:opacity-60"
                      >
                        {t("prayerWall.extendAction")}
                      </button>
                    </div>
                  ) : null}
                </article>
              );
            })
          )}
        </div>
      )}

      {prayerError ? (
        <p className="mt-5 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
          {prayerError}
        </p>
      ) : null}
    </div>
  );
}
