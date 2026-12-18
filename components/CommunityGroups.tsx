"use client";

import { type FormEvent, useMemo, useRef, useState } from "react";
import { CollapsibleForm } from "@/components/CollapsibleForm";
import { ContentTranslator } from "@/components/ContentTranslator";
import { LoginPrompt } from "@/components/LoginPrompt";
import { createClient } from "@/lib/supabase/client";
import { formatMeetingDay } from "@/lib/dateUtils";
import { getLanguage } from "@/lib/languages";
import { useLanguage } from "@/context/LanguageContext";
import { isMissingLanguageCodeColumn, normalizeContentLanguage } from "@/lib/contentLanguage";
import { useVisiblePolling } from "@/lib/useVisiblePolling";

export type SmallGroup = {
  id: string;
  name: string;
  description: string | null;
  category: string;
  meeting_time: string | null;
  location: string | null;
  city: string | null;
  contact_info: string | null;
  created_at: string;
  language_code: string;
};

type CommunityGroupsProps = {
  initialGroups: SmallGroup[];
  userId: string | null;
  authError: string | null;
};

const categories = [
  "Grupa Domowa",
  "Męska",
  "Kobieca",
  "Młodzieżowa",
  "Dla Małżeństw",
  "Pasje / Wolontariat",
] as const;

function ClockIcon() {
  return (
    <svg
      aria-hidden="true"
      className="mt-0.5 h-5 w-5 shrink-0 text-sage"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

function LocationIcon() {
  return (
    <svg
      aria-hidden="true"
      className="mt-0.5 h-5 w-5 shrink-0 text-sage"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
    >
      <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  );
}

export function CommunityGroups({
  initialGroups,
  userId,
  authError,
}: CommunityGroupsProps) {
  const { currentLanguage, t } = useLanguage();
  const [groups, setGroups] = useState(initialGroups);
  const [selectedCity, setSelectedCity] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [search, setSearch] = useState("");
  const [expandedContacts, setExpandedContacts] = useState<Set<string>>(
    () => new Set(),
  );
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] =
    useState<(typeof categories)[number]>("Grupa Domowa");
  const [meetingTime, setMeetingTime] = useState("");
  const [location, setLocation] = useState("");
  const [city, setCity] = useState("");
  const [contactInfo, setContactInfo] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const refreshSequence = useRef(0);

  useVisiblePolling(async (signal) => {
    if (submitting) return;
    const requestId = ++refreshSequence.current;
    const supabase = createClient();
    const initialResult = await supabase.from("small_groups")
      .select("id, name, description, category, meeting_time, location, city, contact_info, created_at, language_code")
      .order("created_at", { ascending: false }).abortSignal(signal);
    const result = initialResult.error && isMissingLanguageCodeColumn(initialResult.error)
      ? await supabase.from("small_groups")
        .select("id, name, description, category, meeting_time, location, city, contact_info, created_at")
        .order("created_at", { ascending: false }).abortSignal(signal)
      : initialResult;
    if (signal.aborted || requestId !== refreshSequence.current) return;
    if (result.error) {
      setSyncError(result.error.message);
      return;
    }
    setGroups((result.data ?? []).map((group) => ({
      ...group,
      language_code: normalizeContentLanguage("language_code" in group ? group.language_code : null),
    })) as SmallGroup[]);
    setSyncError(null);
  });

  const cities = useMemo(
    () =>
      Array.from(
        new Set(
          groups
            .map((group) => group.city?.trim())
            .filter((groupCity): groupCity is string => Boolean(groupCity)),
        ),
      ).sort((first, second) =>
        first.localeCompare(second, getLanguage(currentLanguage).htmlLang),
      ),
    [currentLanguage, groups],
  );

  const filteredGroups = useMemo(() => {
    const locale = getLanguage(currentLanguage).htmlLang;
    const normalizedSearch = search.trim().toLocaleLowerCase(locale);

    return groups.filter((group) => {
      const searchableText =
        `${group.name} ${group.description ?? ""}`.toLocaleLowerCase(locale);

      return (
        (!selectedCity || group.city?.trim() === selectedCity) &&
        (!selectedCategory || group.category === selectedCategory) &&
        (!normalizedSearch || searchableText.includes(normalizedSearch))
      );
    });
  }, [currentLanguage, groups, search, selectedCategory, selectedCity]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setNotice(null);

    if (!userId) {
      setFormError(t("community.loginToAdd"));
      return;
    }

    refreshSequence.current += 1;
    setSubmitting(true);

    try {
      const supabase = createClient();
      const { data: group, error } = await supabase
        .from("small_groups")
        .insert({
          name: name.trim(),
          description: description.trim(),
          category,
          meeting_time: meetingTime.trim(),
          location: location.trim(),
          city: city.trim(),
          contact_info: contactInfo.trim(),
          language_code: currentLanguage,
        })
        .select(
          "id, name, description, category, meeting_time, location, city, contact_info, created_at, language_code",
        )
        .single();

      if (error) {
        setFormError(error.message);
        return;
      }

      setGroups((current) => [group as SmallGroup, ...current]);
      setName("");
      setDescription("");
      setCategory("Grupa Domowa");
      setMeetingTime("");
      setLocation("");
      setCity("");
      setContactInfo("");
      setNotice(t("community.published"));
      setIsFormOpen(false);
    } catch (caughtError) {
      setFormError(
        caughtError instanceof Error
          ? caughtError.message
          : t("community.submitError"),
      );
    } finally {
      setSubmitting(false);
    }
  }

  function toggleContact(groupId: string) {
    setExpandedContacts((current) => {
      const next = new Set(current);

      if (next.has(groupId)) {
        next.delete(groupId);
      } else {
        next.add(groupId);
      }

      return next;
    });
  }

  const inputClassName =
    "w-full rounded-2xl border border-sage/25 bg-white px-4 py-3 text-sage-deep outline-none ring-sage/40 focus:ring-2";

  return (
    <div>
      {syncError ? (
        <p className="mb-5 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900" role="alert">
          {t("community.loadError")} {syncError}
        </p>
      ) : null}
      {authError ? (
        <p
          className="mb-5 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900"
          role="alert"
        >
          {t("helpExchange.sessionError")} {authError}
        </p>
      ) : null}

      {userId ? (
        <CollapsibleForm
          id="community-create-panel"
          label={t("community.addGroup")}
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
              {t("community.createGroup")}
            </h2>
            <p className="mt-2 text-sm leading-6 text-sage-deep/70">
              {t("community.descriptionText")}
            </p>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label
                htmlFor="group-name"
                className="mb-1 block text-sm font-medium text-sage-deep"
              >
                {t("community.groupNameLabel")}
              </label>
              <input
                id="group-name"
                required
                maxLength={120}
                value={name}
                onChange={(event) => setName(event.target.value)}
                className={inputClassName}
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="group-description"
                className="mb-1 block text-sm font-medium text-sage-deep"
              >
                {t("community.descriptionLabel")}
              </label>
              <textarea
                id="group-description"
                required
                maxLength={3000}
                rows={4}
                placeholder={t("community.descriptionPlaceholder")}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                className={`${inputClassName} resize-y`}
              />
            </div>

            <div>
              <label
                htmlFor="group-category"
                className="mb-1 block text-sm font-medium text-sage-deep"
              >
                {t("community.categoryLabel")}
              </label>
              <select
                id="group-category"
                value={category}
                onChange={(event) =>
                  setCategory(event.target.value as (typeof categories)[number])
                }
                className={inputClassName}
              >
                {categories.map((itemCategory) => (
                  <option key={itemCategory} value={itemCategory}>
                    {t(`community.categories.${itemCategory}`)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="group-meeting-time"
                className="mb-1 block text-sm font-medium text-sage-deep"
              >
                {t("community.meetingTimeLabel")}
              </label>
              <input
                id="group-meeting-time"
                required
                maxLength={160}
                placeholder={t("community.meetingTimePlaceholder")}
                value={meetingTime}
                onChange={(event) => setMeetingTime(event.target.value)}
                className={inputClassName}
              />
            </div>

            <div>
              <label
                htmlFor="group-location"
                className="mb-1 block text-sm font-medium text-sage-deep"
              >
                {t("community.locationLabel")}
              </label>
              <input
                id="group-location"
                required
                maxLength={160}
                value={location}
                onChange={(event) => setLocation(event.target.value)}
                className={inputClassName}
              />
            </div>

            <div>
              <label
                htmlFor="group-city"
                className="mb-1 block text-sm font-medium text-sage-deep"
              >
                {t("community.cityLabel")}
              </label>
              <input
                id="group-city"
                required
                maxLength={100}
                value={city}
                onChange={(event) => setCity(event.target.value)}
                className={inputClassName}
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="group-contact"
                className="mb-1 block text-sm font-medium text-sage-deep"
              >
                {t("community.contactLabel")}
              </label>
              <textarea
                id="group-contact"
                required
                maxLength={500}
                rows={2}
                placeholder={t("community.contactPlaceholder")}
                value={contactInfo}
                onChange={(event) => setContactInfo(event.target.value)}
                className={`${inputClassName} resize-y`}
              />
              <p className="mt-1 text-xs text-sage-deep/60">
                {t("community.contactVisibility")}
              </p>
            </div>
            </div>

            {formError ? (
              <p
                className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800"
                role="alert"
              >
                {t("community.submitError")} {formError}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={submitting}
              className="mt-5 rounded-full bg-sage-deep px-5 py-3 text-sm font-medium text-cream transition-colors hover:bg-sage disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? t("helpExchange.publishing") : t("community.publish")}
            </button>
          </form>
        </CollapsibleForm>
      ) : (
        <LoginPrompt
          title={t("community.addGroupTitle")}
          description={t("community.addGroupSubtitle")}
        />
      )}

      {notice ? (
        <p
          className="mt-4 rounded-2xl bg-sage/10 px-4 py-3 text-sm text-sage-deep"
          role="status"
        >
          {notice}
        </p>
      ) : null}

      <section className="mt-8" aria-label={t("community.groupsLabel")}>
        <div className="grid gap-3 rounded-3xl border border-sage/15 bg-card p-4 shadow-sm md:grid-cols-3 md:p-5">
          <div>
            <label htmlFor="group-search" className="sr-only">
              {t("community.searchLabel")}
            </label>
            <input
              id="group-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t("community.searchPlaceholder")}
              className={inputClassName}
            />
          </div>
          <div>
            <label htmlFor="group-city-filter" className="sr-only">
              {t("community.filterCity")}
            </label>
            <select
              id="group-city-filter"
              value={selectedCity}
              onChange={(event) => setSelectedCity(event.target.value)}
              className={inputClassName}
            >
              <option value="">{t("community.allCities")}</option>
              {cities.map((itemCity) => (
                <option key={itemCity} value={itemCity}>
                  {itemCity}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="group-category-filter" className="sr-only">
              {t("community.filterCategory")}
            </label>
            <select
              id="group-category-filter"
              value={selectedCategory}
              onChange={(event) => setSelectedCategory(event.target.value)}
              className={inputClassName}
            >
              <option value="">{t("community.allCategories")}</option>
              {categories.map((itemCategory) => (
                <option key={itemCategory} value={itemCategory}>
                  {t(`community.categories.${itemCategory}`)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filteredGroups.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-sage/15 bg-card px-6 py-12 text-center">
            <h2 className="font-serif text-2xl text-sage-deep">
              {t("community.noGroups")}
            </h2>
            <p className="mt-2 text-sm text-sage-deep/70">
              {t("community.changeFilters")}
            </p>
          </div>
        ) : (
          <ul className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredGroups.map((group) => {
              const contactIsOpen = expandedContacts.has(group.id);

              return (
                <li key={group.id}>
                  <article className="flex h-full flex-col rounded-3xl border border-sage/15 bg-card p-5 shadow-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-sage/15 px-3 py-1 text-xs font-medium text-sage-deep">
                        {t(`community.categories.${group.category}`) ===
                        `community.categories.${group.category}`
                          ? group.category
                          : t(`community.categories.${group.category}`)}
                      </span>
                      {group.city ? (
                        <span className="rounded-full bg-cream px-3 py-1 text-xs font-medium text-sage-deep/75">
                          {group.city}
                        </span>
                      ) : null}
                    </div>

                    <ContentTranslator
                      content={{
                        name: group.name,
                        description:
                          group.description || t("community.missingDescription"),
                      }}
                      sourceLang={group.language_code}
                      targetLang={currentLanguage}
                    >
                      {({ values, button, error }) => (
                        <>
                          <h2 className="mt-4 font-serif text-2xl leading-snug text-sage-deep">
                            {values.name}
                          </h2>
                          <p className="mt-3 flex-1 whitespace-pre-wrap text-sm leading-7 text-sage-deep/80">
                            {values.description}
                          </p>
                          {button || error ? (
                            <div className="mt-2">
                              {button}
                              {error ? (
                                <p className="mt-2 text-xs text-red-700" role="alert">
                                  {error}
                                </p>
                              ) : null}
                            </div>
                          ) : null}
                        </>
                      )}
                    </ContentTranslator>

                    <div className="mt-5 space-y-3 border-t border-sage/15 pt-4">
                      <h3 className="text-xs font-semibold tracking-wide text-sage-deep/60 uppercase">
                        {t("community.whenAndWhere")}
                      </h3>
                      <p className="flex gap-2 text-sm text-sage-deep">
                        <ClockIcon />
                        <span>
                          {group.meeting_time
                            ? formatMeetingDay(
                                group.meeting_time,
                                currentLanguage,
                                t,
                              )
                            : t("community.meetingToArrange")}
                        </span>
                      </p>
                      <p className="flex gap-2 text-sm text-sage-deep">
                        <LocationIcon />
                        <span>
                          {[group.location, group.city]
                            .filter((part): part is string => Boolean(part?.trim()))
                            .join(", ") || t("community.locationToArrange")}
                        </span>
                      </p>
                    </div>

                    <button
                      type="button"
                      aria-expanded={contactIsOpen}
                      onClick={() => toggleContact(group.id)}
                      className="mt-5 self-start rounded-full border border-sage/30 bg-white px-4 py-2 text-sm font-medium text-sage-deep transition-colors hover:bg-sage/10"
                    >
                      {contactIsOpen
                        ? t("community.hideContact")
                        : t("community.joinGroup")}
                    </button>
                    {contactIsOpen ? (
                      <p className="mt-3 whitespace-pre-wrap rounded-2xl bg-cream px-4 py-3 text-sm text-sage-deep">
                        {group.contact_info || t("community.missingContact")}
                      </p>
                    ) : null}
                  </article>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
