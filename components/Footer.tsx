"use client";

import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";

export function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="border-t border-sage/15 bg-card">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-sm text-sage-deep/70 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>© ecclesia.app</p>
        <nav
          aria-label={t("faq.footerLabel")}
          className="flex flex-wrap gap-x-5 gap-y-2"
        >
          <Link
            href="/regulamin"
            className="underline underline-offset-2 hover:text-sage-deep"
          >
            {t("legal.termsLink")}
          </Link>
          <Link
            href="/polityka-prywatnosci"
            className="underline underline-offset-2 hover:text-sage-deep"
          >
            {t("legal.privacyLink")}
          </Link>
          <Link
            href="/faq"
            className="underline underline-offset-2 hover:text-sage-deep"
          >
            {t("faq.title")}
          </Link>
        </nav>
      </div>
    </footer>
  );
}
