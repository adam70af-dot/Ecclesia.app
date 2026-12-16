"use client";

import { AuthForm } from "@/components/AuthForm";
import { useLanguage } from "@/context/LanguageContext";

export default function RegisterPage() {
  const { t } = useLanguage();

  return (
    <main
      aria-label={t("auth.registerTitle")}
      className="flex flex-1 items-center justify-center px-4 py-12 sm:px-6"
    >
      <AuthForm initialMode="signup" />
    </main>
  );
}
