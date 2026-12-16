export const SUPPORTED_LANGUAGES = [
  { code: "pl", name: "Polski", flag: "🇵🇱", htmlLang: "pl" },
  { code: "en", name: "English", flag: "🇺🇸", htmlLang: "en" },
  { code: "uk", name: "Українська", flag: "🇺🇦", htmlLang: "uk" },
  { code: "de", name: "Deutsch", flag: "🇩🇪", htmlLang: "de" },
  { code: "es", name: "Español", flag: "🇪🇸", htmlLang: "es" },
  { code: "fr", name: "Français", flag: "🇫🇷", htmlLang: "fr" },
  { code: "it", name: "Italiano", flag: "🇮🇹", htmlLang: "it" },
  { code: "pt", name: "Português", flag: "🇵🇹", htmlLang: "pt" },
  { code: "ko", name: "한국어", flag: "🇰🇷", htmlLang: "ko" },
  { code: "csb", name: "Kaszëbskô mowa", flag: "🇵🇱", htmlLang: "csb" },
  { code: "ru", name: "Русский", flag: "🏴", htmlLang: "ru" },
  { code: "ja", name: "日本語", flag: "🇯🇵", htmlLang: "ja" },
] as const;

export type LanguageCode =
  | "PL"
  | "EN"
  | "UK"
  | "DE"
  | "ES"
  | "FR"
  | "IT"
  | "PT"
  | "KO"
  | "CSB"
  | "RU"
  | "JA";

export type Language = {
  code: LanguageCode;
  displayCode?: string;
  label: string;
  flag: string;
  htmlLang: string;
};

const databaseCodes: Record<
  (typeof SUPPORTED_LANGUAGES)[number]["code"],
  LanguageCode
> = {
  pl: "PL",
  en: "EN",
  uk: "UK",
  de: "DE",
  es: "ES",
  fr: "FR",
  it: "IT",
  pt: "PT",
  ko: "KO",
  csb: "CSB",
  ru: "RU",
  ja: "JA",
};

export const languages: Language[] = SUPPORTED_LANGUAGES.map((language) => ({
  code: databaseCodes[language.code],
  ...(language.code === "en" ? { displayCode: "US" } : {}),
  label: language.name,
  flag: language.flag,
  htmlLang: language.htmlLang,
}));

export function getLanguage(code: string | null | undefined): Language {
  const normalizedCode = code?.trim().toLowerCase();

  return (
    languages.find(
      (language) =>
        language.code.toLowerCase() === normalizedCode ||
        language.htmlLang.toLowerCase() === normalizedCode ||
        language.displayCode?.toLowerCase() === normalizedCode,
    ) ?? languages[0]
  );
}
