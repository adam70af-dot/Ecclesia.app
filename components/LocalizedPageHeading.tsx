"use client";

import { useLanguage } from "@/context/LanguageContext";

type LocalizedPageHeadingProps = {
  page:
    | "prayerWall"
    | "calendar"
    | "dashboard"
    | "community"
    | "bible"
    | "helpExchange";
};

const pageCopy = {
  prayerWall: {
    eyebrow: "prayerWall.eyebrow",
    title: "prayerWall.title",
    description: "prayerWall.description",
  },
  calendar: {
    eyebrow: "calendar.eyebrow",
    title: "calendar.title",
    description: "calendar.description",
  },
  dashboard: {
    eyebrow: "dashboard.eyebrow",
    title: "dashboard.title",
  },
  community: {
    eyebrow: "community.eyebrow",
    title: "community.title",
    description: "community.subtitle",
  },
  helpExchange: {
    eyebrow: "helpExchange.eyebrow",
    title: "helpExchange.title",
    description: "helpExchange.description",
  },
  bible: {
    eyebrow: "bible.eyebrow",
    title: "bible.title",
    description: "bible.subtitle",
  },
} as const;

export function LocalizedPageHeading({ page }: LocalizedPageHeadingProps) {
  const { t } = useLanguage();
  const copy = pageCopy[page];

  return (
    <div>
      <p className="text-sm font-medium tracking-wide text-sage uppercase">
        {t(copy.eyebrow)}
      </p>
      <h1 className="mt-2 font-serif text-4xl text-sage-deep sm:text-5xl">
        {t(copy.title)}
      </h1>
      {"description" in copy ? (
        <p className="mt-3 max-w-2xl text-lg leading-8 text-sage-deep/75">
          {t(copy.description)}
        </p>
      ) : null}
    </div>
  );
}
