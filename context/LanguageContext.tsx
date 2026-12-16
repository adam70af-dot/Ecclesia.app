"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import kaszubian from "@/locales/csb.json";
import german from "@/locales/de.json";
import english from "@/locales/en.json";
import spanish from "@/locales/es.json";
import french from "@/locales/fr.json";
import italian from "@/locales/it.json";
import japanese from "@/locales/ja.json";
import korean from "@/locales/ko.json";
import polish from "@/locales/pl.json";
import portuguese from "@/locales/pt.json";
import russian from "@/locales/ru.json";
import ukrainian from "@/locales/uk.json";
import { getLanguage, type LanguageCode } from "@/lib/languages";

const dictionaries: Record<string, unknown> = {
  pl: polish,
  en: english,
  uk: ukrainian,
  de: german,
  es: spanish,
  fr: french,
  it: italian,
  pt: portuguese,
  ko: korean,
  csb: kaszubian,
  ru: russian,
  ja: japanese,
};

type LanguageContextValue = {
  currentLanguage: LanguageCode;
  setCurrentLanguage: (language: LanguageCode) => void;
  t: (key: string) => string;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

function getTranslation(dictionary: unknown, key: string): string | null {
  const value = key.split(".").reduce<unknown>((current, segment) => {
    if (typeof current !== "object" || current === null) {
      return undefined;
    }

    return (current as Record<string, unknown>)[segment];
  }, dictionary);

  return typeof value === "string" ? value : null;
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [currentLanguage, setCurrentLanguageState] =
    useState<LanguageCode>("PL");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const storedLanguage =
      window.localStorage.getItem("app_language") ??
      window.localStorage.getItem("preferred_language");
    const language = getLanguage(storedLanguage);

    queueMicrotask(() => {
      setCurrentLanguageState(language.code);
      setHydrated(true);
    });
  }, []);

  useEffect(() => {
    if (!hydrated) {
      return;
    }

    const language = getLanguage(currentLanguage);
    window.localStorage.setItem("app_language", language.code);
    window.localStorage.setItem("preferred_language", language.code);
    document.documentElement.lang = language.htmlLang;
  }, [currentLanguage, hydrated]);

  const setCurrentLanguage = useCallback((language: LanguageCode) => {
    setCurrentLanguageState(language);
  }, []);

  const t = useCallback(
    (key: string) => {
      const locale = getLanguage(currentLanguage).htmlLang;
      return (
        getTranslation(dictionaries[locale], key) ??
        getTranslation(dictionaries.pl, key) ??
        key
      );
    },
    [currentLanguage],
  );

  const value = useMemo(
    () => ({ currentLanguage, setCurrentLanguage, t }),
    [currentLanguage, setCurrentLanguage, t],
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);

  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider.");
  }

  return context;
}
