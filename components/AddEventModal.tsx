"use client";

import { createClient } from "@/lib/supabase/client";
import { formatEventDateTime } from "@/lib/formatEventDateTime";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { languages, type LanguageCode } from "@/lib/languages";
import { LanguageFlag } from "@/components/LanguageFlag";
import { useLanguage } from "@/context/LanguageContext";

export type EventChurch = {
  id: string;
  name: string;
  city?: string | null;
};

type EventVisibility = "global" | "internal";

function getEventVisibility(value: string): EventVisibility {
  return value === "internal" ? "internal" : "global";
}

type AddEventModalProps = {
  churches: EventChurch[];
};

const fieldClassName =
  "w-full rounded-2xl border border-sage/25 bg-white px-4 py-3 text-sage-deep outline-none ring-sage/40 focus:ring-2";

function formatWarsawPreview(value: string) {
  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? value
    : formatEventDateTime(date.toISOString());
}

export function AddEventModal({ churches }: AddEventModalProps) {
  const { t } = useLanguage();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [churchId, setChurchId] = useState(churches[0]?.id ?? "");
  const [city, setCity] = useState(churches[0]?.city ?? "");
  const [title, setTitle] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [description, setDescription] = useState("");
  const [address, setAddress] = useState("");
  const [visibility, setVisibility] = useState<EventVisibility>("global");
  const [languageCode, setLanguageCode] = useState<LanguageCode>("PL");
  const [hasTranslation, setHasTranslation] = useState(false);
  const [translationLanguages, setTranslationLanguages] = useState<LanguageCode[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const church = churches.find((item) => item.id === churchId);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!churchId) {
      setError(t("calendar.chooseChurch"));
      return;
    }

    const startsAt = new Date(startDate);
    const endsAt = new Date(endDate);

    if (
      Number.isNaN(startsAt.getTime()) ||
      Number.isNaN(endsAt.getTime()) ||
      endsAt <= startsAt
    ) {
      setError(t("calendar.invalidDateRange"));
      return;
    }

    setSubmitting(true);

    try {
      const { error: insertError } = await createClient().from("events").insert({
        church_id: churchId,
        title: title.trim(),
        description: description.trim(),
        category: "Inne",
        event_date: startsAt.toISOString(),
        end_date: endsAt.toISOString(),
        address: address.trim(),
        city: city.trim() || church?.city?.trim() || "Kraków",
        visibility,
        language_code: languageCode,
        has_translation: hasTranslation,
        translation_languages: hasTranslation ? translationLanguages : [],
      });

      if (insertError) {
        throw new Error(insertError.message);
      }

      setIsOpen(false);
      setChurchId(churches[0]?.id ?? "");
      setCity(churches[0]?.city ?? "");
      setTitle("");
      setStartDate("");
      setEndDate("");
      setDescription("");
      setAddress("");
      setVisibility("global");
      setLanguageCode("PL");
      setHasTranslation(false);
      setTranslationLanguages([]);
      router.refresh();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : t("calendar.submitError"),
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError(null);
          setIsOpen(true);
        }}
        className="inline-flex items-center justify-center rounded-full bg-sage-deep px-5 py-3 text-sm font-semibold text-cream transition-colors hover:bg-sage"
      >
        ➕ {t("calendar.addEvent")}
      </button>

      {isOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/45 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !submitting) {
              setIsOpen(false);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-event-title"
            className="my-auto w-full max-w-2xl rounded-3xl border border-sage/15 bg-cream p-5 shadow-xl sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-medium tracking-wide text-sage uppercase">
                  {t("calendar.eyebrow")}
                </p>
                <h2
                  id="add-event-title"
                  className="mt-1 font-serif text-3xl text-sage-deep"
                >
                  {t("calendar.addEvent")}
                </h2>
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={() => setIsOpen(false)}
                aria-label={t("common.close")}
                className="rounded-full border border-sage/25 px-3 py-1 text-xl leading-7 text-sage-deep hover:bg-white disabled:opacity-50"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="event-church"
                  className="mb-1 block text-sm font-medium text-sage-deep"
                >
                  {t("calendar.organizingChurch")}
                </label>
                <select
                  id="event-church"
                  required
                  value={churchId}
                  onChange={(event) => {
                    const selectedChurchId = event.target.value;
                    const selectedChurch = churches.find(
                      (item) => item.id === selectedChurchId,
                    );

                    setChurchId(selectedChurchId);
                    setCity(selectedChurch?.city ?? "");
                  }}
                  className={fieldClassName}
                >
                  <option value="">{t("calendar.chooseChurch")}</option>
                  {churches.map((church) => (
                    <option key={church.id} value={church.id}>
                      {church.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="event-title"
                  className="mb-1 block text-sm font-medium text-sage-deep"
                >
                  {t("calendar.titleLabel")}
                </label>
                <input
                  id="event-title"
                  required
                  maxLength={160}
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  className={fieldClassName}
                  placeholder={t("calendar.titlePlaceholder")}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="event-start"
                    className="mb-1 block text-sm font-medium text-sage-deep"
                  >
                    {t("calendar.startDateTime")}
                  </label>
                  <input
                    id="event-start"
                    type="datetime-local"
                    required
                    value={startDate}
                    onChange={(event) => setStartDate(event.target.value)}
                    className={fieldClassName}
                  />
                  {startDate ? (
                    <p className="mt-1 text-xs text-sage-deep/60">
                      {t("calendar.polandTime")}: {formatWarsawPreview(startDate)}
                    </p>
                  ) : null}
                </div>
                <div>
                  <label
                    htmlFor="event-end"
                    className="mb-1 block text-sm font-medium text-sage-deep"
                  >
                    {t("calendar.endDateTime")}
                  </label>
                  <input
                    id="event-end"
                    type="datetime-local"
                    required
                    value={endDate}
                    onChange={(event) => setEndDate(event.target.value)}
                    className={fieldClassName}
                  />
                  {endDate ? (
                    <p className="mt-1 text-xs text-sage-deep/60">
                      {t("calendar.polandTime")}: {formatWarsawPreview(endDate)}
                    </p>
                  ) : null}
                </div>
              </div>

              <div>
                <label
                  htmlFor="event-description"
                  className="mb-1 block text-sm font-medium text-sage-deep"
                >
                  {t("calendar.descriptionLabel")}
                </label>
                <textarea
                  id="event-description"
                  required
                  maxLength={3000}
                  rows={4}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  className={fieldClassName}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="event-city"
                    className="mb-1 block text-sm font-medium text-sage-deep"
                  >
                    {t("calendar.cityLocation")}
                  </label>
                  <input
                    id="event-city"
                    type="text"
                    maxLength={100}
                    value={city}
                    onChange={(event) => setCity(event.target.value)}
                    className={fieldClassName}
                    placeholder={t("calendar.cityPlaceholder")}
                  />
                </div>
                <div>
                  <label
                    htmlFor="event-address"
                    className="mb-1 block text-sm font-medium text-sage-deep"
                  >
                    {t("calendar.addressLocation")}
                  </label>
                  <input
                    id="event-address"
                    required
                    maxLength={240}
                    value={address}
                    onChange={(event) => setAddress(event.target.value)}
                    className={fieldClassName}
                    placeholder={t("calendar.addressPlaceholder")}
                  />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="event-visibility"
                    className="mb-1 block text-sm font-medium text-sage-deep"
                  >
                    Widoczność
                  </label>
                  <select
                    id="event-visibility"
                    value={visibility}
                    onChange={(event) =>
                      setVisibility(getEventVisibility(event.target.value))
                    }
                    className={fieldClassName}
                  >
                    <option value="global">Globalny — Kalendarz Miejski</option>
                    <option value="internal">
                      Wewnętrzny — tylko członkowie
                    </option>
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="event-language"
                    className="mb-1 block text-sm font-medium text-sage-deep"
                  >
                    {t("calendar.mainLang")}
                  </label>
                  <select
                    id="event-language"
                    value={languageCode}
                    onChange={(event) =>
                      setLanguageCode(event.target.value as LanguageCode)
                    }
                    className={fieldClassName}
                  >
                    {languages.map((language) => (
                      <option key={language.code} value={language.code}>
                        {language.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <fieldset className="space-y-3 rounded-2xl border border-sage/15 p-4">
                <legend className="sr-only">
                  {t("calendar.translationLabel")}
                </legend>
                <label className="flex items-start gap-3 text-sm leading-6 text-sage-deep">
                  <input
                    type="checkbox"
                    checked={hasTranslation}
                    onChange={(event) => {
                      setHasTranslation(event.target.checked);
                      if (!event.target.checked) {
                        setTranslationLanguages([]);
                      }
                    }}
                    className="mt-1 h-4 w-4 shrink-0 rounded border-sage/40 accent-sage-deep"
                  />
                  <span>
                    {t("calendar.translationAvailable")}{" "}
                    {t("calendar.otherLanguages")}
                  </span>
                </label>
                {hasTranslation ? (
                  <div>
                    <p className="mb-2 text-sm font-medium text-sage-deep">
                      {t("calendar.availableTranslations")}
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {languages
                        .filter((language) => language.code !== languageCode)
                        .map((language) => (
                          <label
                            key={language.code}
                            className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm text-sage-deep"
                          >
                            <input
                              type="checkbox"
                              checked={translationLanguages.includes(language.code)}
                              onChange={(event) => {
                                setTranslationLanguages((current) =>
                                  event.target.checked
                                    ? [...current, language.code]
                                    : current.filter((code) => code !== language.code),
                                );
                              }}
                              className="h-4 w-4 rounded border-sage/40 accent-sage-deep"
                            />
                            <span className="inline-flex items-center gap-2">
                              <LanguageFlag code={language.code} />
                              {language.label}
                            </span>
                          </label>
                        ))}
                    </div>
                  </div>
                ) : null}
              </fieldset>

              {error ? (
                <p
                  className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800"
                  role="alert"
                >
                  {t("calendar.submitError")} {error}
                </p>
              ) : null}

              <div className="flex flex-wrap justify-end gap-3 pt-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setIsOpen(false)}
                  className="rounded-full border border-sage/25 px-5 py-3 text-sm font-medium text-sage-deep hover:bg-white disabled:opacity-50"
                >
                  {t("common.cancel")}
                </button>
                <button
                  type="submit"
                  disabled={submitting || churches.length === 0}
                  className="rounded-full bg-sage-deep px-5 py-3 text-sm font-semibold text-cream hover:bg-sage disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting
                    ? t("common.saving")
                    : t("calendar.saveEvent")}
                </button>
              </div>
            </form>
          </section>
        </div>
      ) : null}
    </>
  );
}
