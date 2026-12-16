"use client";

import { useMemo, useState } from "react";
import { getLanguage, type LanguageCode } from "@/lib/languages";
import { useLanguage } from "@/context/LanguageContext";

export type CalendarEvent = {
  id: string | number;
  church_id: string;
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
  translation_languages?: LanguageCode[] | null;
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

export function CalendarExplorer({ events }: CalendarExplorerProps) {
  const { currentLanguage, t } = useLanguage();
  const [search, setSearch] = useState("");
  const [selectedCity, setSelectedCity] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");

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
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
