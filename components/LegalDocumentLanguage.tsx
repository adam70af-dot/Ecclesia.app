"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { getLanguage } from "@/lib/languages";
import {
  checkTranslationAvailability,
  createTranslator,
  TranslationGestureRequiredError,
  TranslationUnavailableError,
  translateWithTranslator,
} from "@/lib/translator";

type TranslationError =
  | "common.translationUnavailable"
  | "common.translationFailed";
type TranslationFailure = TranslationError | "gesture";
type TranslationState =
  | { targetLanguage: string; status: "loading"; progress: number | null }
  | { targetLanguage: string; status: "download-required" }
  | { targetLanguage: string; status: "unavailable" }
  | { targetLanguage: string; status: "failed" }
  | {
      targetLanguage: string;
      status: "translated";
      text: string;
      show: boolean;
    };

function getTranslationFailure(error: unknown): TranslationFailure {
  console.error("Failed to translate legal document on this device.", error);

  if (error instanceof TranslationGestureRequiredError) {
    return "gesture";
  }
  if (error instanceof TranslationUnavailableError) {
    return "common.translationUnavailable";
  }
  return "common.translationFailed";
}

function splitLegalText(text: string, maxLength = 900): string[] {
  const chunks: string[] = [];
  let currentLines: string[] = [];
  let currentLength = 0;

  for (const line of text.split("\n")) {
    if (currentLines.length && currentLength + line.length + 1 > maxLength) {
      chunks.push(currentLines.join("\n"));
      currentLines = [];
      currentLength = 0;
    }

    currentLines.push(line);
    currentLength += line.length + 1;
  }

  if (currentLines.length) {
    chunks.push(currentLines.join("\n"));
  }

  return chunks;
}

function translateLegalText(
  targetLanguage: string,
  text: string,
  onDownloadProgress: (progress: number) => void,
): Promise<string> {
  return translateWithTranslator(
    createTranslator(targetLanguage, "pl", onDownloadProgress),
    splitLegalText(text),
  ).then((chunks) => chunks.join("\n"));
}

async function checkAvailabilityWithTimeout(targetLanguage: string) {
  let timeout: ReturnType<typeof setTimeout> | undefined;

  try {
    return await Promise.race([
      checkTranslationAvailability(targetLanguage, "pl"),
      new Promise<never>((_, reject) => {
        timeout = setTimeout(
          () => reject(new TranslationUnavailableError()),
          10_000,
        );
      }),
    ]);
  } finally {
    if (timeout) {
      clearTimeout(timeout);
    }
  }
}

export function LegalDocumentLanguage({
  children,
}: {
  children: ReactNode;
}) {
  const { currentLanguage, t } = useLanguage();
  const sourceRef = useRef<HTMLDivElement>(null);
  const originalTextRef = useRef("");
  const targetLanguage = getLanguage(currentLanguage).htmlLang;
  const [translationState, setTranslationState] =
    useState<TranslationState | null>(null);
  const currentTranslationState =
    translationState?.targetLanguage === targetLanguage
      ? translationState
      : null;

  useEffect(() => {
    const sourceText = sourceRef.current?.innerText.trim();
    if (sourceText) {
      originalTextRef.current = sourceText;
    }

    if (targetLanguage === "pl") {
      return;
    }

    const originalText = originalTextRef.current;
    if (!originalText) {
      return;
    }

    let cancelled = false;

    async function translateIfAvailable() {
      try {
        const availability =
          await checkAvailabilityWithTimeout(targetLanguage);
        if (cancelled) {
          return;
        }

        if (availability === "downloadable") {
          setTranslationState({
            targetLanguage,
            status: "download-required",
          });
          return;
        }
        if (availability === "unavailable") {
          setTranslationState({ targetLanguage, status: "unavailable" });
          return;
        }

        setTranslationState({
          targetLanguage,
          status: "loading",
          progress: availability === "downloading" ? 0 : null,
        });
        const translated = await translateLegalText(
          targetLanguage,
          originalText,
          (progress) =>
            setTranslationState((current) =>
              current?.targetLanguage === targetLanguage &&
              current.status === "loading"
                ? { ...current, progress }
                : current,
            ),
        );
        if (!cancelled) {
          setTranslationState({
            targetLanguage,
            status: "translated",
            text: translated,
            show: true,
          });
        }
      } catch (error) {
        if (!cancelled) {
          const failure = getTranslationFailure(error);
          setTranslationState(
            failure === "gesture"
              ? { targetLanguage, status: "download-required" }
              : {
                  targetLanguage,
                  status:
                    failure === "common.translationUnavailable"
                      ? "unavailable"
                      : "failed",
                },
          );
        }
      }
    }

    void translateIfAvailable();
    return () => {
      cancelled = true;
    };
  }, [targetLanguage]);

  function translateWithDownload() {
    const originalText = originalTextRef.current;
    if (!originalText) {
      return;
    }

    setTranslationState({
      targetLanguage,
      status: "loading",
      progress: 0,
    });
    try {
      void translateLegalText(
        targetLanguage,
        originalText,
        (progress) =>
          setTranslationState((current) =>
            current?.targetLanguage === targetLanguage &&
            current.status === "loading"
              ? { ...current, progress }
              : current,
          ),
      )
        .then((translated) => {
          setTranslationState({
            targetLanguage,
            status: "translated",
            text: translated,
            show: true,
          });
        })
        .catch((error: unknown) => {
          const failure = getTranslationFailure(error);
          setTranslationState(
            failure === "gesture"
              ? { targetLanguage, status: "download-required" }
              : {
                  targetLanguage,
                  status:
                    failure === "common.translationUnavailable"
                      ? "unavailable"
                      : "failed",
                },
          );
        });
    } catch (error) {
      const failure = getTranslationFailure(error);
      setTranslationState(
        failure === "gesture"
          ? { targetLanguage, status: "download-required" }
          : {
              targetLanguage,
              status:
                failure === "common.translationUnavailable"
                  ? "unavailable"
                  : "failed",
            },
      );
    }
  }

  async function handleTranslationAction() {
    if (currentTranslationState?.status === "translated") {
      setTranslationState({
        ...currentTranslationState,
        show: !currentTranslationState.show,
      });
      return;
    }

    if (currentTranslationState?.status === "download-required") {
      translateWithDownload();
      return;
    }

    setTranslationState({
      targetLanguage,
      status: "loading",
      progress: null,
    });
    try {
      const availability = await checkAvailabilityWithTimeout(targetLanguage);
      if (availability === "downloadable") {
        setTranslationState({
          targetLanguage,
          status: "download-required",
        });
      } else if (availability === "unavailable") {
        setTranslationState({ targetLanguage, status: "unavailable" });
      } else {
        const translated = await translateLegalText(
          targetLanguage,
          originalTextRef.current,
          (progress) =>
            setTranslationState((current) =>
              current?.targetLanguage === targetLanguage &&
              current.status === "loading"
                ? { ...current, progress }
                : current,
            ),
        );
        setTranslationState({
          targetLanguage,
          status: "translated",
          text: translated,
          show: true,
        });
      }
    } catch (error) {
      const failure = getTranslationFailure(error);
      setTranslationState(
        failure === "gesture"
          ? { targetLanguage, status: "download-required" }
          : {
              targetLanguage,
              status:
                failure === "common.translationUnavailable"
                  ? "unavailable"
                  : "failed",
            },
      );
    }
  }

  const isForeignLanguage = targetLanguage !== "pl";
  const loading =
    isForeignLanguage &&
    (!currentTranslationState || currentTranslationState.status === "loading");
  const showTranslation =
    currentTranslationState?.status === "translated" &&
    currentTranslationState.show;
  const translatedText =
    currentTranslationState?.status === "translated"
      ? currentTranslationState.text
      : null;
  const errorKey =
    currentTranslationState?.status === "unavailable"
      ? "common.translationUnavailable"
      : currentTranslationState?.status === "failed"
        ? "common.translationFailed"
        : null;
  const showTranslationButton =
    isForeignLanguage &&
    currentTranslationState?.status !== "loading" &&
    currentTranslationState?.status !== "unavailable";

  return (
    <div>
      {isForeignLanguage ? (
        <p
          role="note"
          className="mx-auto mb-4 max-w-4xl rounded-2xl border border-sage/20 bg-sage/10 px-4 py-3 text-sm leading-6 text-sage-deep"
        >
          {t("legal.bindingVersionNotice")}
        </p>
      ) : null}
      {isForeignLanguage ? (
        <div className="mx-auto mb-4 flex max-w-4xl flex-wrap items-center gap-3">
          {loading ? (
            <span className="text-sm text-sage-deep/70" role="status">
              ⏳{" "}
              {currentTranslationState?.status !== "loading" ||
              currentTranslationState.progress === null
                ? t("common.translationLoading")
                : `${t("common.downloadProgress")}: ${currentTranslationState.progress}%`}
            </span>
          ) : showTranslationButton ? (
            <button
              type="button"
              disabled={loading}
              onClick={handleTranslationAction}
              className="rounded-full border border-sage/25 bg-card px-4 py-2 text-sm text-sage-deep transition-colors hover:bg-sage/10"
            >
              {currentTranslationState?.status === "translated" &&
              showTranslation
                ? t("common.originalBtn")
                : currentTranslationState?.status === "download-required"
                  ? `${t("common.downloadModel")} (${getLanguage(currentLanguage).label})`
                  : t("common.translateBtn")}
            </button>
          ) : null}
          {errorKey ? (
            <p className="text-sm text-red-700" role="status">
              {t(errorKey)}
            </p>
          ) : null}
        </div>
      ) : null}

      <div ref={sourceRef} hidden={showTranslation}>
        {children}
      </div>
      {showTranslation && translatedText ? (
        <article className="mx-auto max-w-4xl rounded-3xl border border-sage/15 bg-card p-6 shadow-sm sm:p-10">
          <div className="whitespace-pre-wrap leading-7 text-sage-deep/80">
            {translatedText}
          </div>
        </article>
      ) : null}
    </div>
  );
}
