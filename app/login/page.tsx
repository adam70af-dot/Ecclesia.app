"use client";

import { AuthForm } from "@/components/AuthForm";
import { useLanguage } from "@/context/LanguageContext";

export default function LoginPage() {
  const { t } = useLanguage();

  return (
    <main
      aria-label={t("auth.loginTitle")}
      className="flex flex-1 items-center justify-center px-4 py-12 sm:px-6"
    >
      <AuthForm />
    </main>
  );
}
