"use client";

import { type ReactNode, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { getLanguage } from "@/lib/languages";
import {
  checkTranslationAvailability,
  createTranslator,
  TranslationGestureRequiredError,
  TranslationUnavailableError,
  translateWithTranslator,
} from "@/lib/translator";

type TranslationResult = {
  original: Record<string, string>;
  translated: Record<string, string>;
  sourceLang: string;
  targetLang: string;
};

type ContentTranslatorRenderState = {
  values: Record<string, string>;
  isTranslated: boolean;
  loading: boolean;
  button: ReactNode;
  error: string | null;
};

type ContentTranslatorProps = {
  content: Record<string, string>;
  sourceLang?: string;
  targetLang: string;
  children: (state: ContentTranslatorRenderState) => ReactNode;
};

export function ContentTranslator({
  content,
  sourceLang = "pl",
  targetLang,
  children,
}: ContentTranslatorProps) {
  const { t } = useLanguage();
  const [result, setResult] = useState<TranslationResult | null>(null);
  const [showTranslated, setShowTranslated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [downloadRequired, setDownloadRequired] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState<number | null>(null);
  const [errorKey, setErrorKey] = useState<
    | "common.translationUnavailable"
    | "common.translationGestureRequired"
    | "common.translationFailed"
    | null
  >(null);

  const sourceLanguage = getLanguage(sourceLang).htmlLang;
  const targetLanguage = getLanguage(targetLang).htmlLang;
  const hasCurrentResult =
    result?.sourceLang === sourceLanguage &&
    result.targetLang === targetLanguage &&
    Object.keys(result.original).length === Object.keys(content).length &&
    Object.entries(content).every(([key, value]) => result.original[key] === value);
  const isTranslated = showTranslated && hasCurrentResult;
  const hasTranslatableContent = Object.values(content).some((text) =>
    text.trim(),
  );

  function handleTranslationError(caughtError: unknown) {
    console.error("Failed to translate content on this device.", caughtError);

    if (caughtError instanceof TranslationGestureRequiredError) {
      setDownloadRequired(true);
      setErrorKey(null);
      return;
    }

    setErrorKey(
      caughtError instanceof TranslationUnavailableError
        ? "common.translationUnavailable"
        : "common.translationFailed",
    );
  }

  function resetLoadingState() {
    setLoading(false);
    setIsDownloading(false);
    setDownloadProgress(null);
  }

  function handleDownloadProgress(progress: number) {
    setIsDownloading(true);
    setDownloadProgress(progress);
  }

  async function translateEntries(
    entries: [string, string][],
    translatorPromise: ReturnType<typeof createTranslator>,
  ) {
    try {
      const translatedValues = await translateWithTranslator(
        translatorPromise,
        entries.map(([, text]) => text),
      );
      const translated = { ...content };

      entries.forEach(([key], index) => {
        translated[key] = translatedValues[index];
      });

      setResult({
        original: { ...content },
        translated,
        sourceLang: sourceLanguage,
        targetLang: targetLanguage,
      });
      setShowTranslated(true);
      setDownloadRequired(false);
    } catch (caughtError) {
      handleTranslationError(caughtError);
    } finally {
      resetLoadingState();
    }
  }

  async function continueAfterAvailability(
    entries: [string, string][],
    availabilityPromise: ReturnType<typeof checkTranslationAvailability>,
  ) {
    try {
      const availability = await availabilityPromise;

      if (availability === "downloadable") {
        setDownloadRequired(true);
        resetLoadingState();
        return;
      }
      if (availability === "unavailable") {
        throw new TranslationUnavailableError();
      }

      setDownloadRequired(false);
      if (availability === "downloading") {
        setIsDownloading(true);
        setDownloadProgress((current) => current ?? 0);
      }

      const translatorPromise = createTranslator(
        targetLanguage,
        sourceLanguage,
        handleDownloadProgress,
      );
      await translateEntries(entries, translatorPromise);
    } catch (caughtError) {
      handleTranslationError(caughtError);
      resetLoadingState();
    }
  }

  function handleToggleTranslation() {
    if (loading) {
      return;
    }

    if (isTranslated) {
      setShowTranslated(false);
      return;
    }

    if (hasCurrentResult) {
      setShowTranslated(true);
      return;
    }

    const entries = Object.entries(content).filter(([, text]) =>
      text.trim(),
    ) as [string, string][];

    if (downloadRequired) {
      let translatorPromise: ReturnType<typeof createTranslator>;

      try {
        translatorPromise = createTranslator(
          targetLanguage,
          sourceLanguage,
          handleDownloadProgress,
        );
      } catch (caughtError) {
        handleTranslationError(caughtError);
        return;
      }

      setErrorKey(null);
      setDownloadRequired(false);
      setLoading(true);
      setIsDownloading(true);
      setDownloadProgress((current) => current ?? 0);
      void translateEntries(entries, translatorPromise);
      return;
    }

    let availabilityPromise: ReturnType<typeof checkTranslationAvailability>;
    try {
      availabilityPromise = checkTranslationAvailability(
        targetLanguage,
        sourceLanguage,
      );
    } catch (caughtError) {
      handleTranslationError(caughtError);
      return;
    }

    setErrorKey(null);
    setLoading(true);
    void continueAfterAvailability(entries, availabilityPromise);
  }

  const button =
    sourceLanguage === targetLanguage || !hasTranslatableContent ? null : (
      <button
        type="button"
        disabled={loading}
        onClick={handleToggleTranslation}
        className="rounded-full px-2 py-1 text-xs text-sage-deep/70 transition-colors hover:bg-sage/10 hover:text-sage-deep disabled:cursor-wait disabled:opacity-60"
      >
        {loading ? (
          isDownloading ? (
            <>
              ⏳ {t("common.downloadProgress")}: {downloadProgress ?? 0}%
            </>
          ) : (
            <>⏳ {t("common.translationLoading")}</>
          )
        ) : isTranslated ? (
          <>↩️ {t("common.originalBtn")}</>
        ) : downloadRequired ? (
          <>
            📥 {t("common.downloadModel")} ({getLanguage(targetLang).label})
          </>
        ) : (
          <>🌐 {t("common.translateBtn")}</>
        )}
      </button>
    );

  return children({
    values: isTranslated && result ? result.translated : content,
    isTranslated,
    loading,
    button,
    error: errorKey ? t(errorKey) : null,
  });
}
