"use client";

import { io } from "next/cache";
import { type FormEvent, use, useEffect, useMemo, useRef, useState } from "react";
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
  is_owner?: boolean;
};

type ListingView = "all" | "mine";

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
  const [listingView, setListingView] = useState<ListingView>("all");
  const [loadingItems, setLoadingItems] = useState(false);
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
  const [archiveError, setArchiveError] = useState<string | null>(null);
  const [archivingId, setArchivingId] = useState<string | null>(null);
  const [sessionMatches, setSessionMatches] = useState(true);
  const refreshSequence = useRef(0);
  const actionPending = useRef(false);

  useEffect(() => {
    const { data: { subscription } } = createClient().auth.onAuthStateChange((_event, session) => {
      if ((session?.user.id ?? null) !== userId) {
        refreshSequence.current += 1;
        setItems([]);
        setLoadingItems(false);
        setSessionMatches(false);
        setSyncError(null);
      }
    });
    return () => {
      refreshSequence.current += 1;
      subscription.unsubscribe();
    };
  }, [userId]);

  async function loadItems(view: ListingView, signal?: AbortSignal) {
    const requestId = ++refreshSequence.current;
    try {
      const supabase = createClient();
      if (view === "mine") {
        const { data, error } = await supabase.auth.getUser();
        if (error && error.name !== "AuthSessionMissingError") throw error;
        if (!userId || data.user?.id !== userId) {
          throw new Error(t("helpExchange.sessionChanged"));
        }
      }

      let request = supabase.from("help_items")
        .select("id, type, title, description, category, city, contact_info, created_at, status, language_code, user_id")
        .order("created_at", { ascending: false });
      request = view === "mine" && userId
        ? request.eq("user_id", userId)
        : request.eq("status", "active");
      if (signal) request = request.abortSignal(signal);

      const initialResult = await request;
      let fallback = supabase.from("help_items")
        .select("id, type, title, description, category, city, contact_info, created_at, status, user_id")
        .order("created_at", { ascending: false });
      fallback = view === "mine" && userId
        ? fallback.eq("user_id", userId)
        : fallback.eq("status", "active");
      if (signal) fallback = fallback.abortSignal(signal);
      const result = initialResult.error && isMissingLanguageCodeColumn(initialResult.error)
        ? await fallback
        : initialResult;
      if (result.error) throw new Error(result.error.message);
      if (signal?.aborted || requestId !== refreshSequence.current) return;

      setItems((result.data ?? []).map((item) => {
        const { user_id: ownerId, ...safeItem } = item;
        return {
          ...safeItem,
          is_owner: typeof ownerId === "string" && ownerId === userId,
          can_contact_owner: typeof ownerId === "string" && ownerId !== userId,
          language_code: normalizeContentLanguage("language_code" in item ? item.language_code : null),
        } as HelpItem;
      }));
      setSyncError(null);
    } catch (error) {
      if (signal?.aborted || requestId !== refreshSequence.current) return;
      if (view === "mine") setItems([]);
      setSyncError(error instanceof Error ? error.message : t("helpExchange.loadError"));
    } finally {
      if (!signal?.aborted && requestId === refreshSequence.current) {
        setLoadingItems(false);
      }
    }
  }

  useVisiblePolling(async (signal) => {
    if (actionPending.current || !sessionMatches) return;
    await loadItems(listingView, signal);
  });

  function selectListingView(
    view: ListingView,
    nextTypeFilter: "" | HelpItem["type"] = "",
  ) {
    if (view === listingView || actionPending.current) return;
    setListingView(view);
    setItems([]);
    setLoadingItems(true);
    setSyncError(null);
    setArchiveError(null);
    setNotice(null);
    setTypeFilter(nextTypeFilter);
    setSelectedCity("");
    setSelectedCategory("");
    setSearch("");
    void loadItems(view);
  }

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
    if (loadingItems || actionPending.current || !sessionMatches) return;
    setFormError(null);
    setNotice(null);

    if (!userId) {
      setFormError(t("helpExchange.loginToAdd"));
      return;
    }

    actionPending.current = true;
    const actionSequence = ++refreshSequence.current;
    setSubmitting(true);

    try {
      const supabase = createClient();
      const { data: item, error } = await supabase
        .from("help_items")
        .insert({
          user_id: userId,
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

      if (actionSequence !== refreshSequence.current) return;
      if (error) {
        setFormError(error.message);
        return;
      }

      setItems((current) => [{ ...item, is_owner: true } as HelpItem, ...current]);
      setListingType("need");
      setTitle("");
      setDescription("");
      setCategory("Inne");
      setCity("");
      setContactInfo("");
      setNotice(t("helpExchange.published"));
      setIsFormOpen(false);
    } catch (caughtError) {
      if (actionSequence !== refreshSequence.current) return;
      setFormError(
        caughtError instanceof Error
          ? caughtError.message
          : t("helpExchange.submitError"),
      );
    } finally {
      actionPending.current = false;
      setSubmitting(false);
    }
  }

  async function archiveItem(item: HelpItem) {
    if (!userId || !sessionMatches || loadingItems || !item.is_owner || item.status !== "active" || actionPending.current) return;
    if (!window.confirm(t("helpExchange.archiveConfirm"))) return;

    actionPending.current = true;
    const actionSequence = ++refreshSequence.current;
    setArchivingId(item.id);
    setArchiveError(null);
    setNotice(null);
    try {
      const supabase = createClient();
      const { data: auth, error: authError } = await supabase.auth.getUser();
      if (authError && authError.name !== "AuthSessionMissingError") throw authError;
      if (auth.user?.id !== userId) throw new Error(t("helpExchange.sessionChanged"));
      const { data, error } = await supabase.from("help_items")
        .update({ status: "archived" })
        .eq("id", item.id)
        .eq("user_id", userId)
        .eq("status", "active")
        .select("id")
        .maybeSingle();
      if (error) throw new Error(error.message);
      if (!data) throw new Error(t("helpExchange.archiveUnavailable"));
      if (actionSequence !== refreshSequence.current) return;

      setItems((current) => listingView === "mine"
        ? current.map((entry) => entry.id === item.id ? { ...entry, status: "archived" } : entry)
        : current.filter((entry) => entry.id !== item.id));
      setNotice(t("helpExchange.archivedNotice"));
    } catch (error) {
      if (actionSequence !== refreshSequence.current) return;
      setArchiveError(error instanceof Error ? error.message : t("helpExchange.archiveUnavailable"));
    } finally {
      actionPending.current = false;
      setArchivingId(null);
    }
  }

  const inputClassName =
    "w-full rounded-2xl border border-sage/25 bg-white px-4 py-3 text-sage-deep outline-none ring-sage/40 focus:ring-2";

  return (
    <div>
      {syncError || !sessionMatches ? (
        <p className="mb-5 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900" role="alert">
          {t("helpExchange.loadError")} {sessionMatches ? syncError : t("helpExchange.sessionChanged")}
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

      {userId && sessionMatches ? (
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
              disabled={submitting || loadingItems || Boolean(archivingId)}
              className="mt-5 rounded-full bg-sage-deep px-5 py-3 text-sm font-medium text-cream transition-colors hover:bg-sage disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting
                ? t("helpExchange.publishing")
                : t("helpExchange.publish")}
            </button>
          </form>
        </CollapsibleForm>
      ) : sessionMatches ? (
        <LoginPrompt title={t("helpExchange.loginToAdd")} />
      ) : null}

      {notice ? (
        <p
          className="mt-4 rounded-2xl bg-sage/10 px-4 py-3 text-sm text-sage-deep"
          role="status"
        >
          {notice}
        </p>
      ) : null}
      {archiveError ? (
        <p className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
          {t("helpExchange.archiveError")} {archiveError}
        </p>
      ) : null}

      <section className="mt-8" aria-label={t("helpExchange.listingsLabel")}>
        <nav
          className="flex flex-wrap gap-2"
          aria-label={t("helpExchange.listingsLabel")}
        >
          {([
            { value: "", label: t("helpExchange.allTypes") },
            { value: "need", label: t("helpExchange.needType") },
            { value: "offer", label: t("helpExchange.offerType") },
          ] as const).map((filter) => (
            <button
              key={filter.value}
              type="button"
              aria-pressed={listingView === "all" && typeFilter === filter.value}
              disabled={loadingItems}
              onClick={() => {
                if (listingView === "mine") {
                  selectListingView("all", filter.value);
                } else {
                  setTypeFilter(filter.value);
                }
              }}
              className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                listingView === "all" && typeFilter === filter.value
                  ? "bg-sage-deep text-cream"
                  : "border border-sage/25 bg-white text-sage-deep hover:bg-sage/10"
              } disabled:opacity-60`}
            >
              {filter.label}
            </button>
          ))}
          {userId && sessionMatches ? (
            <button
              type="button"
              aria-pressed={listingView === "mine"}
              disabled={loadingItems || submitting || Boolean(archivingId)}
              onClick={() => selectListingView("mine")}
              className={`ml-auto rounded-full px-4 py-2 text-sm font-medium transition-colors disabled:opacity-60 ${
                listingView === "mine"
                  ? "bg-sage-deep text-cream"
                  : "border border-sage/25 bg-white text-sage-deep hover:bg-sage/10"
              }`}
            >
              {t("helpExchange.myListings")}
            </button>
          ) : null}
        </nav>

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

        {loadingItems ? (
          <p className="mt-6 rounded-3xl border border-sage/15 bg-card px-6 py-12 text-center" role="status">
            {t("helpExchange.loading")}
          </p>
        ) : filteredItems.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-sage/15 bg-card px-6 py-12 text-center">
            <h2 className="font-serif text-2xl text-sage-deep">
              {syncError || !sessionMatches ? t("helpExchange.emptyAfterError") : listingView === "mine" ? t("helpExchange.noMyListings") : t("helpExchange.noListings")}
            </h2>
            <p className="mt-2 text-sm text-sage-deep/70">
              {!syncError && sessionMatches ? t("helpExchange.noListingsHint") : null}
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
                    {listingView === "mine" ? (
                      <span className="rounded-full bg-sage/10 px-3 py-1 text-xs font-medium text-sage-deep">
                        {item.status === "archived"
                          ? t("helpExchange.archivedStatus")
                          : item.status === "active"
                            ? t("helpExchange.activeStatus")
                            : item.status}
                      </span>
                    ) : null}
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
                    {userId && item.can_contact_owner && item.status === "active" ? (
                      <ChatContextButton
                        contextType="general_help"
                        contextId={item.id}
                      />
                    ) : null}
                    {item.is_owner && item.status === "active" ? (
                      <button
                        type="button"
                        disabled={Boolean(archivingId) || submitting}
                        onClick={() => void archiveItem(item)}
                        className="mt-4 rounded-full border border-sage/25 px-4 py-2 text-sm font-medium text-sage-deep transition-colors hover:bg-sage/10 disabled:opacity-60"
                      >
                        {t(archivingId === item.id ? "helpExchange.archiving" : "helpExchange.archiveAction")}
                      </button>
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
