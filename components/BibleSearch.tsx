"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";

export type BibleVerse = {
  id: string | number;
  book: string;
  chapter: number | string;
  verse: number | string;
  text: string;
  translation: string;
  category: string | null;
};

type BibleSearchProps = {
  verses: BibleVerse[];
  verseOfDay: BibleVerse | null;
  vocativeName: string;
  profileWarning: string | null;
};

const categories = [
  "Miłość",
  "Zbawienie",
  "Pokój i Ochrona",
  "Nadzieja i Siła",
  "Obietnice Boże",
] as const;

type CopyFeedback = {
  target: string;
  success: boolean;
};

function getReference(verse: BibleVerse) {
  return `${verse.book} ${verse.chapter}:${verse.verse}`;
}

export function BibleSearch({
  verses,
  verseOfDay,
  vocativeName,
  profileWarning,
}: BibleSearchProps) {
  const { t } = useLanguage();
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [copyFeedback, setCopyFeedback] = useState<CopyFeedback | null>(null);
  const copyTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const filteredVerses = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase("pl-PL");

    return verses.filter((verse) => {
      const searchableText =
        `${verse.text} ${verse.book} ${verse.chapter}:${verse.verse}`.toLocaleLowerCase(
          "pl-PL",
        );

      return (
        (!selectedCategory || verse.category === selectedCategory) &&
        (!normalizedSearch || searchableText.includes(normalizedSearch))
      );
    });
  }, [search, selectedCategory, verses]);

  useEffect(
    () => () => {
      if (copyTimeout.current !== null) {
        clearTimeout(copyTimeout.current);
      }
    },
    [],
  );

  async function copyVerse(verse: BibleVerse, target: string) {
    try {
      await navigator.clipboard.writeText(
        `„${verse.text}” - ${getReference(verse)}`,
      );
      setCopyFeedback({ target, success: true });
    } catch (error) {
      console.error("Failed to copy Bible verse.", error);
      setCopyFeedback({ target, success: false });
    }

    if (copyTimeout.current !== null) {
      clearTimeout(copyTimeout.current);
    }
    copyTimeout.current = setTimeout(() => {
      setCopyFeedback(null);
      copyTimeout.current = null;
    }, 2200);
  }

  const inputClassName =
    "w-full rounded-2xl border border-sage/25 bg-white px-4 py-3 text-sage-deep outline-none ring-sage/40 focus:ring-2";

  return (
    <div>
      {profileWarning ? (
        <p
          className="mb-5 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900"
          role="status"
        >
          {profileWarning}
        </p>
      ) : null}

      <section
        aria-labelledby="verse-of-day-title"
        className="overflow-hidden rounded-[2rem] border border-amber-300/35 bg-gradient-to-br from-sage-deep via-[#244c40] to-[#755b2e] p-6 text-cream shadow-lg sm:p-10"
      >
        <h2
          id="verse-of-day-title"
          className="font-serif text-3xl leading-snug text-amber-100 sm:text-4xl"
        >
          ✨ {vocativeName}, to słowo na dzisiaj dla Ciebie:
        </h2>
        {verseOfDay ? (
          <>
            <blockquote className="mt-6 max-w-4xl font-serif text-2xl leading-relaxed sm:text-3xl">
              „{verseOfDay.text}”
            </blockquote>
            <p className="mt-4 text-sm font-medium text-amber-100">
              {getReference(verseOfDay)}
            </p>
            <button
              type="button"
              onClick={() =>
                void copyVerse(verseOfDay, `daily-${verseOfDay.id}`)
              }
              className="mt-6 rounded-full border border-amber-200/60 bg-white/10 px-5 py-3 text-sm font-semibold text-cream transition-colors hover:bg-white/20"
            >
              Kopiuj Werset Dnia
            </button>
            {copyFeedback?.target === `daily-${verseOfDay.id}` ? (
              <p
                className="mt-3 text-sm text-amber-100"
                role={copyFeedback.success ? "status" : "alert"}
              >
                {copyFeedback.success
                  ? "Skopiowano!"
                  : "Nie udało się skopiować wersetu."}
              </p>
            ) : null}
          </>
        ) : (
          <p className="mt-6 text-cream/80">
            Werset dnia będzie dostępny, gdy pojawią się wpisy w bazie.
          </p>
        )}
      </section>

      <section className="mt-10" aria-labelledby="bible-search-title">
        <div>
          <p className="text-sm font-medium tracking-wide text-sage uppercase">
            {t("bible.searchEyebrow")}
          </p>
          <h2
            id="bible-search-title"
            className="mt-2 font-serif text-3xl text-sage-deep"
          >
            {t("bible.searchTitle")}
          </h2>
        </div>

        <div className="mt-5">
          <label htmlFor="bible-search" className="sr-only">
            Szukaj w treści wersetu, księdze lub rozdziale
          </label>
          <input
            id="bible-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t("bible.searchPlaceholder")}
            className={inputClassName}
          />
        </div>

        <div
          className="mt-4 flex flex-wrap gap-2"
          aria-label="Filtruj wersety według tematu"
        >
          <button
            type="button"
            aria-pressed={selectedCategory === ""}
            onClick={() => setSelectedCategory("")}
            className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
              selectedCategory === ""
                ? "bg-sage-deep text-cream"
                : "border border-sage/25 bg-white text-sage-deep hover:bg-sage/10"
            }`}
          >
            {t("bible.all")}
          </button>
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              aria-pressed={selectedCategory === category}
              onClick={() => setSelectedCategory(category)}
              className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                selectedCategory === category
                  ? "bg-sage-deep text-cream"
                  : "border border-sage/25 bg-white text-sage-deep hover:bg-sage/10"
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        <p className="mt-5 text-sm text-sage-deep/65" aria-live="polite">
          Znaleziono wersetów: {filteredVerses.length}
        </p>

        {filteredVerses.length === 0 ? (
          <div className="mt-3 rounded-3xl border border-sage/15 bg-card px-6 py-12 text-center">
            <h3 className="font-serif text-2xl text-sage-deep">
              Nie znaleziono wersetów.
            </h3>
            <p className="mt-2 text-sm text-sage-deep/70">
              Spróbuj innego hasła lub wybierz inną kategorię.
            </p>
          </div>
        ) : (
          <ul className="mt-3 grid gap-4 md:grid-cols-2">
            {filteredVerses.map((verse) => {
              const target = `verse-${verse.id}`;
              const feedback = copyFeedback?.target === target;

              return (
                <li key={verse.id}>
                  <article className="flex h-full flex-col rounded-3xl border border-sage/15 bg-card p-5 shadow-sm sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-semibold text-sage-deep">
                        {getReference(verse)}
                      </h3>
                      <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-950">
                        {verse.translation}
                      </span>
                    </div>
                    <p className="mt-4 flex-1 font-serif text-lg leading-8 text-sage-deep/90">
                      {verse.text}
                    </p>
                    {verse.category ? (
                      <span className="mt-4 self-start rounded-full bg-sage/10 px-3 py-1 text-xs font-medium text-sage-deep">
                        {verse.category}
                      </span>
                    ) : null}
                    <div className="mt-4 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setSearch(`${verse.book} ${verse.chapter}`);
                          setSelectedCategory("");
                        }}
                        className="rounded-full border border-sage/30 bg-white px-4 py-2 text-sm font-medium text-sage-deep transition-colors hover:bg-sage/10"
                      >
                        {t("bible.readVerse")}
                      </button>
                      <button
                        type="button"
                        onClick={() => void copyVerse(verse, target)}
                        className="rounded-full border border-sage/30 bg-white px-4 py-2 text-sm font-medium text-sage-deep transition-colors hover:bg-sage/10"
                      >
                        Kopiuj
                      </button>
                      {feedback ? (
                        <span
                          className="text-sm text-sage-deep"
                          role={copyFeedback.success ? "status" : "alert"}
                        >
                          {copyFeedback.success
                            ? "Skopiowano!"
                            : "Nie udało się skopiować wersetu."}
                        </span>
                      ) : null}
                    </div>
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
