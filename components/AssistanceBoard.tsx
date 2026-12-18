"use client";

import { io } from "next/cache";
import { type FormEvent, use, useMemo, useRef, useState } from "react";
import { CollapsibleForm } from "@/components/CollapsibleForm";
import { ContentTranslator } from "@/components/ContentTranslator";
import { LoginPrompt } from "@/components/LoginPrompt";
import { ChatContextButton } from "@/components/ChatContextButton";
import { createClient } from "@/lib/supabase/client";
import { useLanguage } from "@/context/LanguageContext";
import { getLanguage } from "@/lib/languages";
import { isMissingLanguageCodeColumn, normalizeContentLanguage } from "@/lib/contentLanguage";
import { useVisiblePolling } from "@/lib/useVisiblePolling";

export type HelpItem = {
  id: string;
  type: "need" | "offer";
  title: string;
  description: string;
  category: string;
  city: string;
  contact_info: string;
  created_at: string;
  status: string;
  language_code: string;
  can_contact_owner?: boolean;
};

type AssistanceBoardProps = {
  initialItems: HelpItem[];
  userId: string | null;
  authError: string | null;
};

const categories = [
  "Transport",
  "Zakupy / Seniorzy",
  "Korepetycje / Nauka",
  "Oddam za darmo",
  "Naprawy / Rzemiosło",
  "Inne",
] as const;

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

export function AssistanceBoard({
  initialItems,
  userId,
  authError,
}: AssistanceBoardProps) {
  use(io());
  const { currentLanguage, t } = useLanguage();
  const [items, setItems] = useState(initialItems);
  const [typeFilter, setTypeFilter] = useState<"" | HelpItem["type"]>("");
  const [selectedCity, setSelectedCity] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [search, setSearch] = useState("");
  const [listingType, setListingType] = useState<HelpItem["type"]>("need");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] =
    useState<(typeof categories)[number]>("Inne");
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
    const initialResult = await supabase.from("help_items")
      .select("id, type, title, description, category, city, contact_info, created_at, status, language_code, user_id")
      .eq("status", "active").order("created_at", { ascending: false }).abortSignal(signal);
    const result = initialResult.error && isMissingLanguageCodeColumn(initialResult.error)
      ? await supabase.from("help_items")
        .select("id, type, title, description, category, city, contact_info, created_at, status, user_id")
        .eq("status", "active").order("created_at", { ascending: false }).abortSignal(signal)
      : initialResult;
    if (signal.aborted || requestId !== refreshSequence.current) return;
    if (result.error) {
      setSyncError(result.error.message);
      return;
    }
    setItems((result.data ?? []).map((item) => {
      const { user_id: ownerId, ...safeItem } = item;
      return {
        ...safeItem,
        can_contact_owner: typeof ownerId === "string" && ownerId !== userId,
        language_code: normalizeContentLanguage("language_code" in item ? item.language_code : null),
      } as HelpItem;
    }));
    setSyncError(null);
  });

  const cities = useMemo(
    () =>
      Array.from(
        new Set(
          items
            .map((item) => item.city.trim())
            .filter((itemCity) => Boolean(itemCity)),
        ),
      ).sort((first, second) =>
        first.localeCompare(second, getLanguage(currentLanguage).htmlLang),
      ),
    [currentLanguage, items],
  );

  const filteredItems = useMemo(() => {
    const locale = getLanguage(currentLanguage).htmlLang;
    const normalizedSearch = search.trim().toLocaleLowerCase(locale);

    return items.filter((item) => {
      const searchableText =
        `${item.title} ${item.description}`.toLocaleLowerCase(locale);

      return (
        (!typeFilter || item.type === typeFilter) &&
        (!selectedCity || item.city === selectedCity) &&
        (!selectedCategory || item.category === selectedCategory) &&
        (!normalizedSearch || searchableText.includes(normalizedSearch))
      );
    });
  }, [currentLanguage, items, search, selectedCategory, selectedCity, typeFilter]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setNotice(null);

    if (!userId) {
      setFormError(t("helpExchange.loginToAdd"));
      return;
    }

    refreshSequence.current += 1;
    setSubmitting(true);

    try {
      const supabase = createClient();
      const { data: item, error } = await supabase
        .from("help_items")
        .insert({
          type: listingType,
          title: title.trim(),
          description: description.trim(),
          category,
          city: city.trim(),
          contact_info: contactInfo.trim(),
          status: "active",
          language_code: currentLanguage,
        })
        .select(
          "id, type, title, description, category, city, contact_info, created_at, status, language_code",
        )
        .single();

      if (error) {
        setFormError(error.message);
        return;
      }

      setItems((current) => [item as HelpItem, ...current]);
      setListingType("need");
      setTitle("");
      setDescription("");
      setCategory("Inne");
      setCity("");
      setContactInfo("");
      setNotice(t("helpExchange.published"));
      setIsFormOpen(false);
    } catch (caughtError) {
      setFormError(
        caughtError instanceof Error
          ? caughtError.message
          : t("helpExchange.submitError"),
      );
    } finally {
      setSubmitting(false);
    }
  }

  const inputClassName =
    "w-full rounded-2xl border border-sage/25 bg-white px-4 py-3 text-sage-deep outline-none ring-sage/40 focus:ring-2";

  return (
    <div>
      {syncError ? (
        <p className="mb-5 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900" role="alert">
          {t("helpExchange.loadError")} {syncError}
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
          id="assistance-create-panel"
          label={t("helpExchange.addListing")}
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
              {t("helpExchange.createTitle")}
            </h2>
            <p className="mt-2 text-sm leading-6 text-sage-deep/70">
              {t("helpExchange.createDescription")}
            </p>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <fieldset className="sm:col-span-2">
              <legend className="mb-2 text-sm font-medium text-sage-deep">
                {t("helpExchange.typeLabel")}
              </legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {(["need", "offer"] as const).map((type) => (
                  <label
                    key={type}
                    className={`flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 text-sm font-medium ${
                      listingType === type
                        ? "border-sage bg-sage/10 text-sage-deep"
                        : "border-sage/20 bg-white text-sage-deep/75"
                    }`}
                  >
                    <input
                      type="radio"
                      name="listing-type"
                      value={type}
                      checked={listingType === type}
                      onChange={() => setListingType(type)}
                      className="accent-sage-deep"
                    />
                    {type === "need"
                      ? t("helpExchange.needFormType")
                      : t("helpExchange.offerFormType")}
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="sm:col-span-2">
              <label
                htmlFor="assistance-title"
                className="mb-1 block text-sm font-medium text-sage-deep"
              >
                {t("helpExchange.titleLabel")}
              </label>
              <input
                id="assistance-title"
                required
                maxLength={120}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                className={inputClassName}
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="assistance-description"
                className="mb-1 block text-sm font-medium text-sage-deep"
              >
                {t("helpExchange.descriptionLabel")}
              </label>
              <textarea
                id="assistance-description"
                required
                maxLength={3000}
                rows={4}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                className={`${inputClassName} resize-y`}
              />
            </div>

            <div>
              <label
                htmlFor="assistance-category"
                className="mb-1 block text-sm font-medium text-sage-deep"
              >
                {t("helpExchange.categoryLabel")}
              </label>
              <select
                id="assistance-category"
                value={category}
                onChange={(event) =>
                  setCategory(event.target.value as (typeof categories)[number])
                }
                className={inputClassName}
              >
                {categories.map((itemCategory) => (
                  <option key={itemCategory} value={itemCategory}>
                    {t(`helpExchange.categories.${itemCategory}`)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="assistance-city"
                className="mb-1 block text-sm font-medium text-sage-deep"
              >
                {t("helpExchange.cityLabel")}
              </label>
              <input
                id="assistance-city"
                required
                maxLength={100}
                value={city}
                onChange={(event) => setCity(event.target.value)}
                className={inputClassName}
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="assistance-contact"
                className="mb-1 block text-sm font-medium text-sage-deep"
              >
                {t("helpExchange.contactLabel")}
              </label>
              <textarea
                id="assistance-contact"
                required
                maxLength={500}
                rows={2}
                placeholder={t("helpExchange.contactPlaceholder")}
                value={contactInfo}
                onChange={(event) => setContactInfo(event.target.value)}
                className={`${inputClassName} resize-y`}
              />
            </div>
            </div>

            {formError ? (
              <p
                className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800"
                role="alert"
              >
                {t("helpExchange.submitError")} {formError}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={submitting}
              className="mt-5 rounded-full bg-sage-deep px-5 py-3 text-sm font-medium text-cream transition-colors hover:bg-sage disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting
                ? t("helpExchange.publishing")
                : t("helpExchange.publish")}
            </button>
          </form>
        </CollapsibleForm>
      ) : (
        <LoginPrompt title={t("helpExchange.loginToAdd")} />
      )}

      {notice ? (
        <p
          className="mt-4 rounded-2xl bg-sage/10 px-4 py-3 text-sm text-sage-deep"
          role="status"
        >
          {notice}
        </p>
      ) : null}

      <section className="mt-8" aria-label={t("helpExchange.listingsLabel")}>
        <div
          className="flex flex-wrap gap-2"
          aria-label={t("helpExchange.typeLabel")}
        >
          {[
            { value: "", label: t("helpExchange.allTypes") },
            { value: "need", label: t("helpExchange.needType") },
            { value: "offer", label: t("helpExchange.offerType") },
          ].map((filter) => (
            <button
              key={filter.value}
              type="button"
              aria-pressed={typeFilter === filter.value}
              onClick={() =>
                setTypeFilter(filter.value as "" | HelpItem["type"])
              }
              className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                typeFilter === filter.value
                  ? "bg-sage-deep text-cream"
                  : "border border-sage/25 bg-white text-sage-deep hover:bg-sage/10"
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>

        <div className="mt-4 grid gap-3 rounded-3xl border border-sage/15 bg-card p-4 shadow-sm md:grid-cols-3 md:p-5">
          <div>
            <label htmlFor="assistance-search" className="sr-only">
              {t("helpExchange.searchLabel")}
            </label>
            <input
              id="assistance-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t("helpExchange.searchPlaceholder")}
              className={inputClassName}
            />
          </div>
          <div>
            <label htmlFor="assistance-city-filter" className="sr-only">
              {t("helpExchange.cityFilter")}
            </label>
            <select
              id="assistance-city-filter"
              value={selectedCity}
              onChange={(event) => setSelectedCity(event.target.value)}
              className={inputClassName}
            >
              <option value="">{t("helpExchange.allCities")}</option>
              {cities.map((itemCity) => (
                <option key={itemCity} value={itemCity}>
                  {itemCity}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="assistance-category-filter" className="sr-only">
              {t("helpExchange.categoryFilter")}
            </label>
            <select
              id="assistance-category-filter"
              value={selectedCategory}
              onChange={(event) => setSelectedCategory(event.target.value)}
              className={inputClassName}
            >
              <option value="">{t("helpExchange.allCategories")}</option>
              {categories.map((itemCategory) => (
                <option key={itemCategory} value={itemCategory}>
                  {t(`helpExchange.categories.${itemCategory}`)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filteredItems.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-sage/15 bg-card px-6 py-12 text-center">
            <h2 className="font-serif text-2xl text-sage-deep">
              {t("helpExchange.noListings")}
            </h2>
            <p className="mt-2 text-sm text-sage-deep/70">
              {t("helpExchange.noListingsHint")}
            </p>
          </div>
        ) : (
          <ul className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredItems.map((item) => (
              <li key={item.id}>
                <article className="flex h-full flex-col rounded-3xl border border-sage/15 bg-card p-5 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-medium ${
                        item.type === "need"
                          ? "bg-amber-100 text-amber-900"
                          : "bg-sage/15 text-sage-deep"
                      }`}
                    >
                      {t(
                        item.type === "need"
                          ? "helpExchange.needType"
                          : "helpExchange.offerType",
                      )}
                    </span>
                    <time
                      dateTime={item.created_at}
                      className="text-xs text-sage-deep/60"
                    >
                      {formatCreatedAt(
                        item.created_at,
                        getLanguage(currentLanguage).htmlLang,
                      )}
                    </time>
                  </div>

                  <ContentTranslator
                    content={{ title: item.title, description: item.description }}
                    sourceLang={item.language_code}
                    targetLang={currentLanguage}
                  >
                    {({ values, button, error }) => (
                      <>
                        <h2 className="mt-4 font-serif text-2xl leading-snug text-sage-deep">
                          {values.title}
                        </h2>
                        <p className="mt-2 text-sm font-medium text-sage-deep/70">
                          {item.city} ·{" "}
                          {t(`helpExchange.categories.${item.category}`) ===
                          `helpExchange.categories.${item.category}`
                            ? item.category
                            : t(`helpExchange.categories.${item.category}`)}
                        </p>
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
                  <div className="mt-5 border-t border-sage/15 pt-4">
                    <h3 className="text-xs font-semibold tracking-wide text-sage-deep/60 uppercase">
                      {t("helpExchange.contactDetails")}
                    </h3>
                    <p className="mt-1 whitespace-pre-wrap text-sm text-sage-deep">
                      {item.contact_info}
                    </p>
                    {userId && item.can_contact_owner ? (
                      <ChatContextButton
                        contextType="general_help"
                        contextId={item.id}
                      />
                    ) : null}
                  </div>
                </article>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
