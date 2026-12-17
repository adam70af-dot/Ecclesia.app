"use client";

import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";
import type { Database } from "@/lib/database.types";
import { getLanguage } from "@/lib/languages";

type ColoringPage = Database["public"]["Tables"]["coloring_pages"]["Row"];

type PrintableListProps = {
  pages: ColoringPage[];
  selectedPageId: string | null;
  isAuthenticated: boolean;
  onSelect: (pageId: string) => void;
};

export function PrintableList({
  pages,
  selectedPageId,
  isAuthenticated,
  onSelect,
}: PrintableListProps) {
  const { currentLanguage, t } = useLanguage();
  const storiesByWeek = new Map<
    string,
    Map<string, { title: string; pages: ColoringPage[] }>
  >();

  for (const page of pages) {
    let stories = storiesByWeek.get(page.release_date);
    if (!stories) {
      stories = new Map();
      storiesByWeek.set(page.release_date, stories);
    }

    let story = stories.get(page.story_key);
    if (!story) {
      story = { title: page.title, pages: [] };
      stories.set(page.story_key, story);
    }
    story.pages.push(page);
  }

  const weeks = [...storiesByWeek.entries()].sort(([first], [second]) =>
    second.localeCompare(first),
  );
  const dateLocale = getLanguage(currentLanguage).htmlLang;

  return (
    <section className="rounded-3xl border border-sage/15 bg-card p-5 shadow-sm sm:p-6">
      <h2 className="font-serif text-2xl text-sage-deep">
        {t("kids.templatesTitle")}
      </h2>
      <p className="mt-2 text-sm text-sage-deep/70">
        {t("kids.weeklyReleaseHint")}
      </p>
      <div className="mt-4 space-y-3">
        {weeks.map(([releaseDate, stories], index) => (
          <details
            key={releaseDate}
            className="rounded-2xl border border-sage/15 bg-white p-4"
            open={index === 0}
          >
            <summary className="cursor-pointer font-semibold text-sage-deep">
              {t("kids.weekOf")}{" "}
              {new Intl.DateTimeFormat(dateLocale, { dateStyle: "long" }).format(
                new Date(`${releaseDate}T12:00:00`),
              )}
            </summary>
            <div className="mt-4 space-y-4">
              {[...stories.entries()].map(([storyKey, story]) => (
                <article
                  key={storyKey}
                  className="rounded-xl border border-sage/10 bg-cream/60 p-3"
                >
                  <h3 className="font-semibold text-sage-deep">{story.title}</h3>
                  <ul className="mt-2 space-y-2">
                    {story.pages.map((page) => (
                      <li
                        key={page.id}
                        className={`flex flex-wrap items-center justify-between gap-2 rounded-xl p-2 ${
                          selectedPageId === page.id
                            ? "bg-sage/15"
                            : "bg-white"
                        }`}
                      >
                        <button
                          type="button"
                          aria-pressed={selectedPageId === page.id}
                          className="flex min-w-0 flex-1 cursor-pointer items-center rounded-lg px-2 py-1 text-left text-sm font-medium text-sage-deep transition-colors hover:bg-sage/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
                          onClick={() => onSelect(page.id)}
                        >
                          {t(
                            page.difficulty === "easy"
                              ? "kids.difficultyEasy"
                              : "kids.difficultyHard",
                          )}
                        </button>
                        {page.print_file_path && isAuthenticated ? (
                          <a
                            className="text-xs font-semibold text-sage-deep underline underline-offset-4"
                            href={page.print_file_path}
                            download
                          >
                            {t("kids.downloadPdf")}
                          </a>
                        ) : page.print_file_path ? (
                          <Link
                            className="text-xs font-semibold text-sage-deep underline underline-offset-4"
                            href="/login"
                          >
                            {t("kids.loginToDownload")}
                          </Link>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </details>
        ))}
      </div>
      {weeks.length === 0 ? (
        <p className="mt-4 text-sm text-sage-deep/70">
          {t("kids.noTemplates")}
        </p>
      ) : null}
    </section>
  );
}
