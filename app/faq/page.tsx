"use client";

import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";

const topics = [
  "account",
  "status",
  "churches",
  "relationship",
  "approval",
  "prayers",
  "trustedChat",
  "names",
  "deletion",
] as const;

export default function FaqPage() {
  const { t } = useLanguage();

  return (
    <main className="flex-1 px-4 py-10 sm:px-6">
      <article className="mx-auto max-w-4xl rounded-3xl border border-sage/15 bg-card p-6 shadow-sm sm:p-10">
        <h1 className="font-serif text-3xl text-sage-deep sm:text-4xl">
          {t("faq.title")}
        </h1>
        <p className="mt-4 leading-7 text-sage-deep/80">{t("faq.intro")}</p>
        <div className="mt-8 space-y-3">
          {topics.map((topic) => (
            <details key={topic} className="rounded-2xl border border-sage/15 bg-white p-5">
              <summary className="cursor-pointer font-semibold text-sage-deep">
                {t(`faq.${topic}Question`)}
              </summary>
              <p className="mt-3 whitespace-pre-line leading-7 text-sage-deep/80">
                {t(`faq.${topic}Answer`)}
              </p>
              {topic === "deletion" ? (
                <>
                  <p className="mt-3 leading-7 text-sage-deep/80">
                    {t("profilePage.deleteAccountDescription")}
                  </p>
                  <p className="mt-3 leading-7 text-sage-deep/80">
                    {t("profilePage.deleteAccountContentWarning")}
                  </p>
                </>
              ) : null}
            </details>
          ))}
        </div>
        <p className="mt-8">
          <Link href="/profile" className="font-medium text-sage-deep underline underline-offset-2">
            {t("faq.profileLink")}
          </Link>
        </p>
      </article>
    </main>
  );
}
