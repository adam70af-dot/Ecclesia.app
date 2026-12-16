type BrowserTranslator = {
  translate: (text: string) => Promise<string>;
  destroy: () => void;
};

type TranslationAvailability =
  | "available"
  | "downloadable"
  | "downloading"
  | "unavailable";

type DownloadProgressEvent = {
  loaded: number;
  total?: number;
};

type DownloadMonitor = {
  addEventListener: (
    type: "downloadprogress",
    listener: (event: DownloadProgressEvent) => void,
  ) => void;
};

type TranslatorOptions = {
  sourceLanguage: string;
  targetLanguage: string;
  monitor?: (monitor: DownloadMonitor) => void;
};

type BrowserTranslatorApi = {
  availability: (options: {
    sourceLanguage: string;
    targetLanguage: string;
  }) => Promise<TranslationAvailability>;
  create: (options: TranslatorOptions) => Promise<BrowserTranslator>;
};

export class TranslationUnavailableError extends Error {
  constructor() {
    super("On-device translation is unavailable for this language pair.");
    this.name = "TranslationUnavailableError";
  }
}

export class TranslationGestureRequiredError extends Error {
  constructor() {
    super("A user gesture is required to download the translation model.");
    this.name = "TranslationGestureRequiredError";
  }
}

function throwForTranslatorError(error: unknown): never {
  const details =
    typeof error === "object" && error !== null
      ? (error as { name?: unknown; message?: unknown })
      : null;
  const message =
    typeof details?.message === "string" ? details.message : "";

  if (
    details?.name === "NotAllowedError" ||
    /user gesture|required.*gesture/i.test(message)
  ) {
    throw new TranslationGestureRequiredError();
  }

  if (details?.name === "SecurityError") {
    throw new TranslationUnavailableError();
  }

  throw error;
}

function getTranslatorApi(): BrowserTranslatorApi {
  if (typeof window === "undefined") {
    throw new TranslationUnavailableError();
  }

  const translatorApi = (
    window as Window & { Translator?: BrowserTranslatorApi }
  ).Translator;

  if (!translatorApi) {
    throw new TranslationUnavailableError();
  }

  return translatorApi;
}

function getOptions(targetLang: string, sourceLang: string) {
  return {
    sourceLanguage: sourceLang.toLowerCase(),
    targetLanguage: targetLang.toLowerCase(),
  };
}

export function checkTranslationAvailability(
  targetLang: string,
  sourceLang = "pl",
): Promise<TranslationAvailability> {
  const translatorApi = getTranslatorApi();

  try {
    return translatorApi.availability(getOptions(targetLang, sourceLang)).catch(
      (error: unknown) => throwForTranslatorError(error),
    );
  } catch (error) {
    throwForTranslatorError(error);
  }
}

function getProgressPercent(event: DownloadProgressEvent): number {
  const loaded = Number.isFinite(event.loaded) ? event.loaded : 0;
  const fraction =
    typeof event.total === "number" && event.total > 0
      ? loaded / event.total
      : loaded <= 1
        ? loaded
        : loaded / 100;

  return Math.round(Math.min(1, Math.max(0, fraction)) * 100);
}

export function createTranslator(
  targetLang: string,
  sourceLang = "pl",
  onDownloadProgress?: (progress: number) => void,
): Promise<BrowserTranslator> {
  const translatorApi = getTranslatorApi();

  try {
    return translatorApi
      .create({
        ...getOptions(targetLang, sourceLang),
        monitor: onDownloadProgress
          ? (monitor) => {
              monitor.addEventListener("downloadprogress", (event) => {
                onDownloadProgress(getProgressPercent(event));
              });
            }
          : undefined,
      })
      .catch((error: unknown) => throwForTranslatorError(error));
  } catch (error) {
    throwForTranslatorError(error);
  }
}

export async function translateWithTranslator(
  translatorPromise: Promise<BrowserTranslator>,
  texts: string[],
): Promise<string[]> {
  const translator = await translatorPromise;

  try {
    const translatedTexts: string[] = [];

    for (const text of texts) {
      const translatedText = await translator.translate(text);
      if (!translatedText.trim()) {
        throw new Error("The translation returned empty text.");
      }
      translatedTexts.push(translatedText);
    }

    return translatedTexts;
  } catch (error) {
    throwForTranslatorError(error);
  } finally {
    translator.destroy();
  }
}

export async function translateText(
  text: string,
  targetLang: string,
  sourceLang = "pl",
): Promise<string> {
  if (!text.trim()) {
    return text;
  }

  if (sourceLang.toLowerCase() === targetLang.toLowerCase()) {
    return text;
  }

  const availability = await checkTranslationAvailability(
    targetLang,
    sourceLang,
  );

  if (availability === "downloadable") {
    throw new TranslationGestureRequiredError();
  }
  if (availability === "unavailable") {
    throw new TranslationUnavailableError();
  }

  const translatedTexts = await translateWithTranslator(
    createTranslator(targetLang, sourceLang),
    [text],
  );

  return translatedTexts[0];
}
