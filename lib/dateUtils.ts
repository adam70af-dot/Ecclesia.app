import { getLanguage, SUPPORTED_LANGUAGES } from "@/lib/languages";

const WEEKDAY_KEYS = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
] as const;

const WEEKLY_PREFIXES = [
  "every",
  "each",
  "każdy",
  "każda",
  "każde",
  "w każdy",
  "co",
  "що",
  "кожен",
  "кожна",
  "каждый",
  "каждую",
  "каждое",
  "jeden",
  "cada",
  "todos los",
  "tous les",
  "chaque",
  "ogni",
  "toda",
  "todas as",
  "kòżdi",
  "매주",
  "毎週",
];

const MANUAL_WEEKDAY_ALIASES: Array<{
  day: number;
  aliases: string[];
  embedded?: boolean;
  recurring?: boolean;
}> = [
  { day: 0, aliases: ["pòniedzôłk"] },
  { day: 1, aliases: ["wtórk"] },
  { day: 2, aliases: ["strzoda"] },
  { day: 3, aliases: ["czwiôrtk"] },
  { day: 4, aliases: ["piątk"] },
  { day: 5, aliases: ["sobòta"] },
  { day: 6, aliases: ["niedzela"] },
  { day: 0, aliases: ["lundis"], recurring: true },
  { day: 1, aliases: ["mardis"], recurring: true },
  { day: 2, aliases: ["mercredis"], recurring: true },
  { day: 3, aliases: ["jeudis"], recurring: true },
  { day: 4, aliases: ["vendredis"], recurring: true },
  { day: 5, aliases: ["samedis"], recurring: true },
  { day: 6, aliases: ["dimanches"], recurring: true },
  { day: 0, aliases: ["segundas-feiras"], recurring: true },
  { day: 1, aliases: ["terças-feiras"], recurring: true },
  { day: 2, aliases: ["quartas-feiras"], recurring: true },
  { day: 3, aliases: ["quintas-feiras"], recurring: true },
  { day: 4, aliases: ["sextas-feiras"], recurring: true },
  { day: 0, aliases: ["щопонеділка"], recurring: true },
  { day: 1, aliases: ["щовівторка"], recurring: true },
  { day: 2, aliases: ["щосереди"], recurring: true },
  { day: 3, aliases: ["щочетверга"], recurring: true },
  { day: 4, aliases: ["щоп'ятниці"], recurring: true },
  { day: 5, aliases: ["щосуботи"], recurring: true },
  { day: 6, aliases: ["щонеділі"], recurring: true },
];

type WeekdayAlias = {
  day: number;
  value: string;
  embedded: boolean;
  recurring?: boolean;
};

type TranslationLookup = (key: string) => string;

function createWeekdayAliases(): WeekdayAlias[] {
  const aliases = new Map<string, WeekdayAlias>();
  const referenceMonday = Date.UTC(2024, 0, 1);

  for (const language of SUPPORTED_LANGUAGES) {
    for (let day = 0; day < WEEKDAY_KEYS.length; day += 1) {
      try {
        const formatter = new Intl.DateTimeFormat(language.htmlLang, {
          weekday: "long",
          timeZone: "UTC",
        });
        const resolvedLanguage =
          formatter.resolvedOptions().locale.split("-")[0].toLowerCase();

        if (resolvedLanguage !== language.htmlLang.toLowerCase()) {
          continue;
        }

        const value = formatter
          .format(new Date(referenceMonday + day * 24 * 60 * 60 * 1000))
          .replace(/[.]$/u, "")
          .toLowerCase();
        aliases.set(value, {
          day,
          value,
          embedded: language.code === "ja" || language.code === "ko",
        });
      } catch {
        // Unsupported Intl locales are handled by the manual aliases below.
      }
    }
  }

  for (const {
    day,
    aliases: values,
    embedded = false,
    recurring = false,
  } of MANUAL_WEEKDAY_ALIASES) {
    for (const value of values) {
      aliases.set(value.toLowerCase(), {
        day,
        value: value.toLowerCase(),
        embedded,
        recurring,
      });
    }
  }

  return Array.from(aliases.values()).sort(
    (first, second) => second.value.length - first.value.length,
  );
}

const weekdayAliases = createWeekdayAliases();

function formatWeekday(
  day: number,
  languageCode: string,
  translate?: TranslationLookup,
): string {
  const language = getLanguage(languageCode);

  try {
    const formatter = new Intl.DateTimeFormat(language.htmlLang, {
      weekday: "long",
      timeZone: "UTC",
    });
    const resolvedLanguage =
      formatter.resolvedOptions().locale.split("-")[0].toLowerCase();

    if (resolvedLanguage === language.htmlLang.toLowerCase()) {
      return formatter.format(
        new Date(Date.UTC(2024, 0, 1 + day)),
      );
    }
  } catch {
    // Use the locale dictionary when Intl does not support the language.
  }

  return translate?.(`days.${WEEKDAY_KEYS[day]}`) ?? WEEKDAY_KEYS[day];
}

function getWeekdayMatch(value: string): {
  day: number;
  start: number;
  end: number;
  recurring: boolean;
} | null {
  const normalizedValue = value.toLowerCase();

  for (const alias of weekdayAliases) {
    const start = normalizedValue.indexOf(alias.value);

    if (start === -1) {
      continue;
    }

    const end = start + alias.value.length;
    const previousCharacter = normalizedValue[start - 1];
    const nextCharacter = normalizedValue[end];
    const hasWordBoundaries =
      !previousCharacter ||
      !/[\p{L}\p{M}]/u.test(previousCharacter) ||
      (!nextCharacter || !/[\p{L}\p{M}]/u.test(nextCharacter));

    if (!alias.embedded && !hasWordBoundaries) {
      continue;
    }

    const prefix = normalizedValue.slice(0, start).trim();
    const recurring =
      alias.recurring === true ||
      WEEKLY_PREFIXES.some(
        (weeklyPrefix) =>
          prefix === weeklyPrefix || prefix.endsWith(` ${weeklyPrefix}`),
      );

    return { day: alias.day, start, end, recurring };
  }

  return null;
}

function getWeeklyPattern(
  languageCode: string,
  translate?: TranslationLookup,
): string {
  const translatedPattern = translate?.("days.everyDay");

  if (translatedPattern?.includes("{day}")) {
    return translatedPattern;
  }

  const patterns: Record<string, string> = {
    pl: "Co {day}",
    en: "Every {day}",
    uk: "Що {day}",
    de: "Jeden {day}",
    es: "Cada {day}",
    fr: "Chaque {day}",
    it: "Ogni {day}",
    pt: "Toda {day}",
    ko: "매주 {day}",
    csb: "Kòżdi {day}",
    ru: "Каждый {day}",
    ja: "毎週{day}",
  };

  return patterns[getLanguage(languageCode).htmlLang] ?? "Every {day}";
}

export function formatMeetingDay(
  dayNameOrDate: string,
  currentLanguage: string,
  translate?: TranslationLookup,
): string {
  const value = dayNameOrDate.trim();

  if (!value) {
    return dayNameOrDate;
  }

  const dateMatch = value.match(/^(\d{4}-\d{2}-\d{2})(.*)$/u);

  if (dateMatch) {
    const date = new Date(`${dateMatch[1]}T00:00:00Z`);

    if (!Number.isNaN(date.getTime())) {
      const mondayBasedDay = (date.getUTCDay() + 6) % 7;
      return `${formatWeekday(mondayBasedDay, currentLanguage, translate)}${dateMatch[2]}`;
    }
  }

  const match = getWeekdayMatch(value);

  if (!match) {
    return dayNameOrDate;
  }

  const day = formatWeekday(match.day, currentLanguage, translate);

  if (match.recurring) {
    return `${getWeeklyPattern(currentLanguage, translate).replace("{day}", day)}${value.slice(match.end)}`;
  }

  return `${value.slice(0, match.start)}${day}${value.slice(match.end)}`;
}
