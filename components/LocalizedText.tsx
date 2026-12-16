"use client";

import { useLanguage } from "@/context/LanguageContext";

export function LocalizedText({ translationKey }: { translationKey: string }) {
  const { t } = useLanguage();
  return <>{t(translationKey)}</>;
}
