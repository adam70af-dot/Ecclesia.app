"use client";

import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { getLanguage } from "@/lib/languages";
import { getKidsStory } from "@/lib/kids-stories";

type KidsStoryNarratorProps = {
  storyKey: string;
};

type PlaybackState = "idle" | "playing" | "paused";

export function KidsStoryNarrator({ storyKey }: KidsStoryNarratorProps) {
  const { currentLanguage, t } = useLanguage();
  const story = getKidsStory(storyKey, currentLanguage);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const [playback, setPlayback] = useState<PlaybackState>("idle");
  const [error, setError] = useState<string | null>(null);

  useEffect(
    () => () => {
      utteranceRef.current = null;
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    },
    [],
  );

  if (!story) {
    return null;
  }

  const narrationText = story.text;

  function playStory() {
    if (
      !("speechSynthesis" in window) ||
      typeof SpeechSynthesisUtterance === "undefined"
    ) {
      setError(t("kids.storySpeechUnsupported"));
      return;
    }

    const speech = window.speechSynthesis;
    speech.cancel();

    const language = getLanguage(currentLanguage);
    const voiceLanguage = language.htmlLang === "csb" ? "pl" : language.htmlLang;
    const utterance = new SpeechSynthesisUtterance(narrationText);
    utterance.rate = 0.9;
    const voice = speech
      .getVoices()
      .find((candidate) =>
        candidate.lang.toLowerCase().startsWith(voiceLanguage.toLowerCase()),
      );

    utterance.lang = language.htmlLang === "csb" ? "pl-PL" : language.htmlLang;
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    }
    utterance.onend = () => {
      if (utteranceRef.current === utterance) {
        utteranceRef.current = null;
        setPlayback("idle");
      }
    };
    utterance.onerror = () => {
      if (utteranceRef.current === utterance) {
        utteranceRef.current = null;
        setPlayback("idle");
        setError(t("kids.storyPlaybackError"));
      }
    };

    utteranceRef.current = utterance;
    setError(null);
    setPlayback("playing");
    speech.speak(utterance);
  }

  function pauseStory() {
    window.speechSynthesis.pause();
    setPlayback("paused");
  }

  function resumeStory() {
    window.speechSynthesis.resume();
    setPlayback("playing");
  }

  function stopStory() {
    utteranceRef.current = null;
    window.speechSynthesis.cancel();
    setPlayback("idle");
  }

  return (
    <section className="rounded-3xl border border-sage/15 bg-card p-5 shadow-sm sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="font-serif text-2xl text-sage-deep">{story.title}</h2>
          <p className="mt-1 text-sm text-sage-deep/65">
            {t("kids.storySourceLabel")}: {story.passage}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {playback === "idle" ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={playStory}
                className="rounded-full bg-sage px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-sage-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
              >
                {t("kids.storyListen")}
              </button>
              <div className="group relative inline-flex">
                <button
                  type="button"
                  aria-label={t("kids.storyLanguageInfo")}
                  aria-describedby="kids-story-language-tooltip"
                  className="flex size-6 items-center justify-center rounded-full border border-sage/40 text-xs font-bold text-sage-deep transition-colors hover:bg-sage/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
                >
                  <span aria-hidden="true">i</span>
                </button>
                <span
                  id="kids-story-language-tooltip"
                  role="tooltip"
                  className="absolute right-0 top-full z-30 mt-2 hidden w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-sage/20 bg-cream p-3 text-xs leading-5 text-sage-deep shadow-lg group-hover:block group-focus-within:block"
                >
                  {t("kids.storyLanguageTooltip")}
                </span>
              </div>
            </div>
          ) : null}
          {playback === "playing" ? (
            <button
              type="button"
              onClick={pauseStory}
              className="rounded-full bg-sage px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-sage-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
            >
              {t("kids.storyPause")}
            </button>
          ) : null}
          {playback === "paused" ? (
            <button
              type="button"
              onClick={resumeStory}
              className="rounded-full bg-sage px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-sage-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
            >
              {t("kids.storyResume")}
            </button>
          ) : null}
          {playback !== "idle" ? (
            <button
              type="button"
              onClick={stopStory}
              className="rounded-full border border-sage/30 px-4 py-2 text-sm font-semibold text-sage-deep transition-colors hover:bg-sage/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
            >
              {t("kids.storyStop")}
            </button>
          ) : null}
        </div>
      </div>
      <p className="mt-4 whitespace-pre-line text-sm leading-7 text-sage-deep/85">
        {story.text}
      </p>
      {playback !== "idle" ? (
        <p className="mt-3 text-xs text-sage-deep/65" role="status">
          {playback === "playing"
            ? t("kids.storyPlaying")
            : t("kids.storyPaused")}
        </p>
      ) : null}
      {error ? (
        <p className="mt-3 text-sm text-red-700" role="alert">
          {error}
        </p>
      ) : null}
    </section>
  );
}
