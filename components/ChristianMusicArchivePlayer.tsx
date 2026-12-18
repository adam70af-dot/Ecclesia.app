"use client";

import Script from "next/script";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";

const CHANNEL_URL =
  "https://www.youtube.com/@archiwumpolskiejmuzykichrz3790";
const UPLOADS_PLAYLIST_ID = "UUheJqHn9pvHBoHGM9PMlutg";

type YouTubePlayer = {
  cuePlaylist: (options: {
    listType: "playlist";
    list: string;
    index: number;
  }) => void;
  destroy: () => void;
  getIframe: () => HTMLIFrameElement;
  getPlaylist: () => string[];
  getPlaylistIndex: () => number;
  setShuffle: (shuffle: boolean) => void;
};

type YouTubePlayerApi = {
  ready: (callback: () => void) => void;
  Player: new (
    element: HTMLDivElement,
    options: {
      width: string;
      height: string;
      playerVars: {
        listType: "playlist";
        list: string;
        origin: string;
        playsinline: 1;
        rel: 0;
      };
      events: {
        onReady: (event: { target: YouTubePlayer }) => void;
        onError: (event: { data: number }) => void;
      };
    },
  ) => YouTubePlayer;
};

declare global {
  interface Window {
    YT?: YouTubePlayerApi;
  }
}

export function ChristianMusicArchivePlayer() {
  const { t } = useLanguage();
  const [playerRequested, setPlayerRequested] = useState(false);
  const [scriptReady, setScriptReady] = useState(false);
  const [playerReady, setPlayerReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const playerContainerRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YouTubePlayer | null>(null);
  const translateRef = useRef(t);

  const selectRandomSong = useCallback((player: YouTubePlayer) => {
    const playlist = player.getPlaylist();
    if (!playlist?.length) {
      console.error("The YouTube uploads playlist contains no playable videos.");
      setError(translateRef.current("music.emptyPlaylist"));
      return;
    }

    const currentIndex = player.getPlaylistIndex();
    let randomIndex = Math.floor(Math.random() * playlist.length);
    if (playlist.length > 1 && randomIndex === currentIndex) {
      randomIndex = (randomIndex + 1) % playlist.length;
    }

    player.cuePlaylist({
      listType: "playlist",
      list: UPLOADS_PLAYLIST_ID,
      index: randomIndex,
    });
    player.setShuffle(true);
    setError(null);
    setPlayerReady(true);
  }, []);

  useEffect(() => {
    translateRef.current = t;
  }, [t]);

  useEffect(() => {
    if (
      !playerRequested ||
      !scriptReady ||
      !playerContainerRef.current ||
      !window.YT
    ) {
      return;
    }

    let active = true;
    const player = new window.YT.Player(playerContainerRef.current, {
      width: "100%",
      height: "100%",
      playerVars: {
        listType: "playlist",
        list: UPLOADS_PLAYLIST_ID,
        origin: window.location.origin,
        playsinline: 1,
        rel: 0,
      },
      events: {
        onReady: ({ target }) => {
          if (!active) {
            target.destroy();
            return;
          }

          playerRef.current = target;
          target.getIframe().title = translateRef.current(
            "music.playerTitle",
          );
          selectRandomSong(target);
        },
        onError: ({ data }) => {
          console.error("YouTube archive player failed.", data);
          if (active) {
            setPlayerReady(false);
            setError(translateRef.current("music.playerError"));
          }
        },
      },
    });
    playerRef.current = player;

    return () => {
      active = false;
      player.destroy();
      if (playerRef.current === player) {
        playerRef.current = null;
      }
    };
  }, [playerRequested, scriptReady, selectRandomSong]);

  function startLoadingPlayer() {
    setError(null);
    setPlayerRequested(true);
  }

  function retryLoadingPlayer() {
    setPlayerReady(false);
    setScriptReady(false);
    setPlayerRequested(false);
    setError(null);
  }

  function handleScriptReady() {
    const api = window.YT;
    if (!api) {
      setError(t("music.playerError"));
      return;
    }

    api.ready(() => {
      if (typeof window.YT?.Player !== "function") {
        setError(t("music.playerError"));
        return;
      }

      setScriptReady(true);
    });
  }

  return (
    <section
      aria-labelledby="christian-music-archive-title"
      className="rounded-3xl border border-sage/15 bg-card p-5 shadow-sm sm:p-7"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2
            id="christian-music-archive-title"
            className="font-serif text-2xl text-sage-deep sm:text-3xl"
          >
            {t("music.title")}
          </h2>
          <p className="mt-2 text-sm leading-6 text-sage-deep/75">
            {t("music.description")}
          </p>
        </div>
        <a
          href={CHANNEL_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 text-sm font-semibold text-sage-deep underline underline-offset-4 hover:text-sage"
        >
          {t("music.openArchive")}
        </a>
      </div>

      <p className="mt-4 text-sm text-sage-deep/75">
        {t("music.attribution")}{" "}
        <a
          href={CHANNEL_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-sage-deep underline underline-offset-4 hover:text-sage"
        >
          Archiwum Polskiej Muzyki Chrześcijańskiej
        </a>
      </p>

      {playerRequested ? (
        <>
          <Script
            id="youtube-iframe-api"
            src="https://www.youtube.com/iframe_api"
            strategy="afterInteractive"
            onReady={handleScriptReady}
            onError={(scriptError: Error) => {
              console.error("Failed to load the YouTube IFrame API.", scriptError);
              setError(t("music.playerError"));
            }}
          />
          <div className="relative mt-5 aspect-video min-h-[200px] overflow-hidden rounded-2xl bg-black [&>iframe]:absolute [&>iframe]:inset-0 [&>iframe]:h-full [&>iframe]:w-full">
            <div ref={playerContainerRef} />
          </div>
          {!playerReady && !error ? (
            <p className="mt-3 text-sm text-sage-deep/70" role="status">
              {t("music.loading")}
            </p>
          ) : null}
          {playerReady ? (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  if (playerRef.current) {
                    selectRandomSong(playerRef.current);
                  }
                }}
                className="rounded-full bg-sage px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sage-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
              >
                {t("music.nextSong")}
              </button>
              <p className="text-xs text-sage-deep/65">
                {t("music.playHint")}
              </p>
            </div>
          ) : null}
          {error ? (
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <p className="text-sm text-red-700" role="alert">
                {error}
              </p>
              <button
                type="button"
                onClick={retryLoadingPlayer}
                className="text-sm font-semibold text-sage-deep underline underline-offset-4"
              >
                {t("music.retry")}
              </button>
            </div>
          ) : null}
        </>
      ) : (
        <div className="mt-5 rounded-2xl bg-cream p-5">
          <p className="text-sm leading-6 text-sage-deep/75">
            {t("music.loadNotice")}
          </p>
          <button
            type="button"
            onClick={startLoadingPlayer}
            className="mt-4 rounded-full bg-sage px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sage-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
          >
            {t("music.randomSong")}
          </button>
        </div>
      )}
    </section>
  );
}
