"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { getLanguage, type LanguageCode } from "@/lib/languages";
import { useLanguage } from "@/context/LanguageContext";
import { ChatContextButton } from "@/components/ChatContextButton";
import { useVisiblePolling } from "@/lib/useVisiblePolling";

export type CalendarEvent = {
  id: string | number;
  church_id: string | null;
  title: string;
  description: string | null;
  category: string | null;
  event_date: string;
  end_date: string | null;
  start_date?: string | null;
  starts_at?: string | null;
  ends_at?: string | null;
  city: string | null;
  visibility?: "global" | "internal" | null;
  formatted_event_date: string;
  formatted_end_date: string;
  address: string | null;
  location?: string | null;
  language_code?: LanguageCode | string | null;
  has_translation?: boolean | null;
  translation_languages?: string[] | null;
  can_contact_organizer?: boolean;
  churches: {
    name: string | null;
    city: string | null;
  } | null;
};

const categories = [
  "Uwielbienie",
  "Konferencja",
  "Akcja Charytatywna",
  "Nabożeństwo",
  "Inne",
] as const;

const categoryStyles: Record<(typeof categories)[number], string> = {
  Uwielbienie: "bg-sage/15 text-sage-deep",
  Konferencja: "bg-amber-100 text-amber-900",
  "Akcja Charytatywna": "bg-rose-100 text-rose-900",
  Nabożeństwo: "bg-blue-100 text-blue-900",
  Inne: "bg-stone-100 text-stone-800",
};

type CalendarExplorerProps = {
  events: CalendarEvent[];
};

function getCategory(category: string | null): (typeof categories)[number] {
  return categories.find((knownCategory) => knownCategory === category) ?? "Inne";
}

function isCalendarEvent(value: unknown): value is CalendarEvent {
  if (typeof value !== "object" || value === null) return false;
  const event = value as Record<string, unknown>;
  const nullableString = (item: unknown) => item === null || typeof item === "string";
  const church = event.churches;
  return (typeof event.id === "string" || typeof event.id === "number") &&
    nullableString(event.church_id) && typeof event.title === "string" &&
    nullableString(event.description) && nullableString(event.category) &&
    typeof event.event_date === "string" && nullableString(event.end_date) &&
    nullableString(event.city) && nullableString(event.address) &&
    (event.language_code == null || typeof event.language_code === "string") &&
    (event.has_translation == null || typeof event.has_translation === "boolean") &&
    (event.visibility == null || event.visibility === "global" || event.visibility === "internal") &&
    typeof event.formatted_event_date === "string" &&
    typeof event.formatted_end_date === "string" &&
    (event.translation_languages == null ||
      (Array.isArray(event.translation_languages) &&
        event.translation_languages.every((language: unknown) => typeof language === "string"))) &&
    (church === null || (typeof church === "object" && church !== null &&
      "name" in church && nullableString(church.name) &&
      "city" in church && nullableString(church.city)));
}

export function CalendarExplorer({ events: initialEvents }: CalendarExplorerProps) {
  const { currentLanguage, t } = useLanguage();
  const [events, setEvents] = useState(initialEvents);
  const [refreshError, setRefreshError] = useState(false);
  const refreshSequence = useRef(0);
  const [search, setSearch] = useState("");
  const [selectedCity, setSelectedCity] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");

  useEffect(() => {
    let active = true;
    refreshSequence.current += 1;
    queueMicrotask(() => {
      if (active) setEvents(initialEvents);
    });
    return () => { active = false; };
  }, [initialEvents]);

  useVisiblePolling(async (signal) => {
    const requestId = ++refreshSequence.current;
    try {
      const response = await fetch("/api/calendar/updates", { signal, cache: "no-store" });
      if (!response.ok) throw new Error(`Calendar refresh failed (${response.status}).`);
      const payload: unknown = await response.json();
      if (typeof payload !== "object" || payload === null || !("events" in payload) ||
        !Array.isArray(payload.events) || !payload.events.every(isCalendarEvent)) {
        throw new Error("Invalid calendar response.");
      }
      if (signal.aborted || requestId !== refreshSequence.current) return;
      setEvents(payload.events);
      setRefreshError(false);
    } catch (error) {
      if (signal.aborted || requestId !== refreshSequence.current) return;
      console.error("Failed to refresh calendar.", error);
      setRefreshError(true);
    }
  }, 30_000);

  const cities = useMemo(
    () =>
      Array.from(
        new Set(
          events
            .map((event) => (event.city || event.churches?.city)?.trim())
            .filter((city): city is string => Boolean(city)),
        ),
      ).sort((first, second) =>
        first.localeCompare(second, getLanguage(currentLanguage).htmlLang),
      ),
    [currentLanguage, events],
  );

  const filteredEvents = useMemo(() => {
    const locale = getLanguage(currentLanguage).htmlLang;
    const normalizedSearch = search.trim().toLocaleLowerCase(locale);

    return events.filter((event) => {
      const eventCategory = getCategory(event.category);
      const eventCity = (event.city || event.churches?.city)?.trim() ?? "";
      const searchableText = `${event.title} ${event.description ?? ""}`.toLocaleLowerCase(
        locale,
      );

      return (
        (!normalizedSearch || searchableText.includes(normalizedSearch)) &&
        (!selectedCity || eventCity === selectedCity) &&
        (!selectedCategory || eventCategory === selectedCategory)
      );
    });
  }, [currentLanguage, events, search, selectedCategory, selectedCity]);

  const inputClassName =
    "w-full rounded-2xl border border-sage/25 bg-white px-4 py-3 text-sage-deep outline-none ring-sage/40 focus:ring-2";

  return (
    <div>
      {refreshError ? (
        <p className="mb-4 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900" role="alert">
          {t("calendar.refreshError")}
        </p>
      ) : null}
      <div className="grid gap-3 rounded-3xl border border-sage/15 bg-card p-4 shadow-sm md:grid-cols-3 md:p-5">
        <div>
          <label htmlFor="event-search" className="sr-only">
            {t("calendar.searchLabel")}
          </label>
          <input
            id="event-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t("calendar.search")}
            className={inputClassName}
          />
        </div>
        <div>
          <label htmlFor="event-city" className="sr-only">
            {t("calendar.allCities")}
          </label>
          <select
            id="event-city"
            value={selectedCity}
            onChange={(event) => setSelectedCity(event.target.value)}
            className={inputClassName}
          >
            <option value="">{t("calendar.allCities")}</option>
            {cities.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="event-category" className="sr-only">
            {t("calendar.allCategories")}
          </label>
          <select
            id="event-category"
            value={selectedCategory}
            onChange={(event) => setSelectedCategory(event.target.value)}
            className={inputClassName}
          >
            <option value="">{t("calendar.allCategories")}</option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {t(`calendar.categories.${category}`)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {filteredEvents.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-sage/15 bg-card px-6 py-12 text-center">
          <h2 className="font-serif text-2xl text-sage-deep">
            {t("calendar.noEvents")}
          </h2>
          <p className="mt-2 text-sm text-sage-deep/70">
            {t("calendar.changeFilters")}
          </p>
        </div>
      ) : (
        <ul className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredEvents.map((event) => {
            const category = getCategory(event.category);
            const eventVisibility = event.visibility || "global";
            const startDate =
              event.start_date || event.starts_at || event.event_date;
            const endDate =
              event.end_date ||
              event.ends_at ||
              event.start_date ||
              event.starts_at ||
              event.event_date;
            const location = [
              event.city || event.churches?.city,
              event.location || event.address,
            ]
              .filter((part): part is string => Boolean(part?.trim()))
              .join(", ");
            const mainLanguage = getLanguage(event.language_code);
            const translationLanguages = event.has_translation
              ? (event.translation_languages ?? [])
                  .map((code) => getLanguage(code))
              : [];

            return (
              <li key={event.id}>
                <article className="flex h-full flex-col rounded-3xl border border-sage/15 bg-card p-5 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-medium ${categoryStyles[category]}`}
                    >
                      {t(`calendar.categories.${category}`)}
                    </span>
                    {eventVisibility === "internal" ? (
                      <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-900">
                        {t("calendar.membersOnly")}
                      </span>
                    ) : null}
                    <time
                      dateTime={startDate}
                      className="text-sm text-sage-deep/70"
                    >
                      {event.formatted_event_date}
                    </time>
                    {endDate !== startDate ? (
                      <>
                        <span aria-hidden="true" className="text-sage-deep/50">
                          –
                        </span>
                        <time
                          dateTime={endDate}
                          className="text-sm text-sage-deep/70"
                        >
                          {event.formatted_end_date}
                        </time>
                      </>
                    ) : null}
                  </div>

                  <h2 className="mt-4 font-serif text-2xl leading-snug text-sage-deep">
                    {event.title}
                  </h2>

                  <div className="mt-3 flex flex-wrap gap-2">
                    <span className="rounded-full bg-sage/10 px-3 py-1 text-xs font-medium text-sage-deep">
                      🌐 {t("calendar.mainLang")}: {mainLanguage.label}
                    </span>
                    {translationLanguages.length > 0 ? (
                      <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-medium text-blue-900">
                        🎧 {t("calendar.translationAvailable")}: {translationLanguages
                          .map((language) => language.code)
                          .join(", ")}
                      </span>
                    ) : null}
                  </div>

                  <div className="mt-3 text-sm text-sage-deep/75">
                    <p className="font-medium text-sage-deep">
                      {event.churches?.name ?? t("calendar.unknownOrganizer")}
                    </p>
                    {location ? <p className="mt-1">{location}</p> : null}
                  </div>

                  <p className="mt-4 flex-1 text-sm leading-6 text-sage-deep/75">
                    {event.description || t("calendar.noDescription")}
                  </p>
                  {event.can_contact_organizer ? (
                    <ChatContextButton
                      contextType="event"
                      contextId={String(event.id)}
                    />
                  ) : null}
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
