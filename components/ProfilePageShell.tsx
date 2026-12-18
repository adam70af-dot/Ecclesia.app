"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";

type ProfilePageShellProps = {
  children?: ReactNode;
  email?: string | null;
  error?: string | null;
  loading?: boolean;
};

const sectionClassName =
  "w-full max-w-2xl rounded-3xl border border-sage/15 bg-card p-6 shadow-sm sm:p-8";

export function ProfilePageShell({
  children,
  email,
  error,
  loading = false,
}: ProfilePageShellProps) {
  const { t } = useLanguage();

  if (loading) {
    return (
      <section className={sectionClassName}>
        <div className="flex items-start justify-between gap-4">
          <h1 className="font-serif text-3xl text-sage-deep">
            {t("auth.profile")}
          </h1>
          <Link
            href="/"
            aria-label={t("common.close")}
            className="rounded-full border border-sage/25 px-3 py-1 text-xl leading-7 text-sage-deep hover:bg-white"
          >
            ×
          </Link>
        </div>
        <p className="text-sm text-sage-deep/70">
          {t("profilePage.loading")}
        </p>
      </section>
    );
  }

  if (error) {
    return (
      <section className={sectionClassName}>
        <div className="flex items-start justify-between gap-4">
          <h1 className="font-serif text-3xl text-sage-deep">
            {t("auth.profile")}
          </h1>
          <Link
            href="/"
            aria-label={t("common.close")}
            className="rounded-full border border-sage/25 px-3 py-1 text-xl leading-7 text-sage-deep hover:bg-white"
          >
            ×
          </Link>
        </div>
        <p
          className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800"
          role="alert"
        >
          {t("profilePage.loadError")} {error}
        </p>
      </section>
    );
  }

  return (
    <section className={sectionClassName}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium tracking-wide text-sage uppercase">
            {t("profilePage.accountLabel")}
          </p>
          <h1 className="mt-2 font-serif text-3xl text-sage-deep sm:text-4xl">
            {t("auth.profile")}
          </h1>
          {email ? (
            <p className="mt-2 text-sm text-sage-deep/70">{email}</p>
          ) : null}
        </div>
        <Link
          href="/"
          aria-label={t("common.close")}
          className="rounded-full border border-sage/25 px-3 py-1 text-xl leading-7 text-sage-deep hover:bg-white"
        >
          ×
        </Link>
      </div>
      {children}
    </section>
  );
}
