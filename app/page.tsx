"use client";

import Link from "next/link";
import { HomeHeroActions } from "@/components/HomeHeroActions";
import { ChristianMusicArchivePlayer } from "@/components/ChristianMusicArchivePlayer";
import { KidsGalleryFeatured } from "@/components/kids/KidsGallery";
import { useLanguage } from "@/context/LanguageContext";

const features = [
  {
    href: "/calendar",
    titleKey: "landing.featureCalendarTitle",
    textKey: "landing.featureCalendarText",
  },
  {
    href: "/prayer-wall",
    titleKey: "landing.featurePrayerTitle",
    textKey: "landing.featurePrayerText",
  },
  {
    href: "/assistance",
    titleKey: "landing.featureHelpTitle",
    textKey: "landing.featureHelpText",
  },
  {
    href: "/community",
    titleKey: "landing.featureCommunityTitle",
    textKey: "landing.featureCommunityText",
  },
  {
    href: "/bible",
    titleKey: "landing.featureBibleTitle",
    textKey: "landing.featureBibleText",
  },
  {
    href: "/kid-zone",
    titleKey: "kids.title",
    textKey: "kids.subtitle",
  },
] as const;

export default function Home() {
  const { t } = useLanguage();

  return (
    <main className="flex-1">
      <section className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[1.2fr_0.8fr] lg:py-24">
        <div>
          <p className="text-sm font-medium tracking-wide text-sage uppercase">
            {t("landing.eyebrow")}
          </p>
          <h1 className="mt-4 max-w-xl font-serif text-4xl leading-tight text-sage-deep sm:text-6xl">
            {t("landing.heroTitle")}
          </h1>
          <p className="mt-5 max-w-xl font-serif text-xl italic leading-relaxed text-sage sm:text-2xl">
            {t("landing.heroMotto")}
          </p>
          <p className="mt-6 max-w-lg text-lg leading-8 text-sage-deep/75">
            {t("landing.heroSubtitle")}
          </p>
          <HomeHeroActions />
        </div>
        <div className="rounded-[2rem] border border-sage/15 bg-card p-6 shadow-sm">
          <p className="font-serif text-2xl text-sage-deep">
            {t("landing.todayTitle")}
          </p>
          <ul className="mt-4 space-y-3 text-sm leading-6 text-sage-deep/80">
            <li className="rounded-2xl bg-cream px-4 py-3">
              {t("landing.todayService")}
            </li>
            <li className="rounded-2xl bg-cream px-4 py-3">
              {t("landing.todayPrayer")}
            </li>
            <li className="rounded-2xl bg-cream px-4 py-3">
              {t("landing.todayAssistance")}
            </li>
          </ul>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <ChristianMusicArchivePlayer />
      </section>

      <section aria-labelledby="features-heading" className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <h2 id="features-heading" className="font-serif text-3xl text-sage-deep">
          {t("landing.featuresTitle")}
        </h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <li key={feature.href}>
              <Link
                href={feature.href}
                className="block h-full rounded-3xl border border-sage/15 bg-card p-5 transition-colors hover:border-sage/40"
              >
                <h3 className="font-serif text-xl text-sage-deep">
                  {t(feature.titleKey)}
                </h3>
                <p className="mt-2 text-sm leading-6 text-sage-deep/75">
                  {t(feature.textKey)}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <KidsGalleryFeatured />
    </main>
  );
}
