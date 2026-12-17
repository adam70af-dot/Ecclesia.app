"use client";

import type { ReactNode } from "react";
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
        <p className="text-sm text-sage-deep/70">
          {t("profilePage.loading")}
        </p>
      </section>
    );
  }

  if (error) {
    return (
      <section className={sectionClassName}>
        <h1 className="font-serif text-3xl text-sage-deep">
          {t("auth.profile")}
        </h1>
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
      <p className="text-sm font-medium tracking-wide text-sage uppercase">
        {t("profilePage.accountLabel")}
      </p>
      <h1 className="mt-2 font-serif text-3xl text-sage-deep sm:text-4xl">
        {t("auth.profile")}
      </h1>
      {email ? (
        <p className="mt-2 text-sm text-sage-deep/70">{email}</p>
      ) : null}
      {children}
    </section>
  );
}
