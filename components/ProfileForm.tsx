"use client";

import { createClient } from "@/lib/supabase/client";
import type { User } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";
import { getLanguage, languages, type LanguageCode } from "@/lib/languages";
import { LanguageFlag } from "@/components/LanguageFlag";
import { useLanguage } from "@/context/LanguageContext";

export type ProfileFormValues = {
  first_name: string;
  last_name: string;
  city: string;
  bio: string;
  birth_date: string;
  baptism_date: string;
  wedding_date: string;
  allow_birthday_wishes: boolean;
  show_birthday_in_church: boolean;
  show_anniversaries_in_church: boolean;
  preferred_language: LanguageCode;
};

type ProfileFormProps = {
  userId: string;
  initialProfile: ProfileFormValues;
};

const emptyProfile: ProfileFormValues = {
  first_name: "",
  last_name: "",
  city: "",
  bio: "",
  birth_date: "",
  baptism_date: "",
  wedding_date: "",
  allow_birthday_wishes: false,
  show_birthday_in_church: false,
  show_anniversaries_in_church: false,
  preferred_language: "PL",
};

export function ProfileForm({
  userId,
  initialProfile,
}: ProfileFormProps) {
  const { setCurrentLanguage } = useLanguage();
  const router = useRouter();
  const [user, setUser] = useState<Pick<User, "id"> | null>({ id: userId });
  const [profile, setProfile] = useState(initialProfile);
  const [profileUserId, setProfileUserId] = useState<string | null>(null);
  const [profileLoadState, setProfileLoadState] = useState<{
    userId: string;
    loading: boolean;
    error: string | null;
  }>({ userId, loading: true, error: null });
  const [profileSaveError, setProfileSaveError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    let lastUserId = userId;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const nextUser = session?.user ? { id: session.user.id } : null;

      if (nextUser?.id !== lastUserId) {
        setProfile(emptyProfile);
        setProfileUserId(null);
        setProfileSaveError(null);
        setNotice(null);
        lastUserId = nextUser?.id ?? "";
      }

      setUser(nextUser);
    });

    return () => subscription.unsubscribe();
  }, [userId]);

  useEffect(() => {
    if (!user?.id) {
      return;
    }

    let active = true;
    const activeUserId = user.id;

    async function loadProfile() {
      try {
        const supabase = createClient();
        const {
          data: { user: authenticatedUser },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) {
          throw new Error(authError.message);
        }

        if (!authenticatedUser) {
          setUser(null);
          return;
        }

        if (authenticatedUser.id !== activeUserId) {
          setUser({ id: authenticatedUser.id });
          return;
        }

        const { data, error: loadError } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", authenticatedUser.id)
          .single();

        if (!active) {
          return;
        }

        if (loadError?.code === "PGRST116") {
          setProfile(emptyProfile);
          setProfileUserId(authenticatedUser.id);
          setProfileLoadState({
            userId: authenticatedUser.id,
            loading: false,
            error: null,
          });
          return;
        }

        if (loadError) {
          throw new Error(loadError.message);
        }

        setProfile({
          first_name: data.first_name ?? "",
          last_name: data.last_name ?? "",
          city: data.city ?? "",
          bio: data.bio ?? "",
          birth_date: data.birth_date ?? "",
          baptism_date: data.baptism_date ?? "",
          wedding_date: data.wedding_date ?? "",
          allow_birthday_wishes: data.allow_birthday_wishes ?? false,
          show_birthday_in_church: data.show_birthday_in_church ?? false,
          show_anniversaries_in_church:
            data.show_anniversaries_in_church ?? false,
            preferred_language:
              (data.preferred_language as LanguageCode) || "PL",
        });
        setProfileUserId(authenticatedUser.id);
        setProfileLoadState({
          userId: authenticatedUser.id,
          loading: false,
          error: null,
        });
      } catch (error) {
        if (!active) {
          return;
        }

        setProfileLoadState({
          userId: activeUserId,
          loading: false,
          error:
            error instanceof Error
              ? error.message
              : "Nie udało się pobrać danych profilu.",
        });
      }
    }

    void loadProfile();

    return () => {
      active = false;
    };
  }, [user?.id]);

  const profileLoading = Boolean(
    user?.id &&
      (profileLoadState.userId !== user.id || profileLoadState.loading),
  );
  const profileLoadError =
    profileLoadState.userId === user?.id ? profileLoadState.error : null;
  const currentProfile =
    profileUserId === user?.id && user?.id ? profile : emptyProfile;
  const profileReady =
    Boolean(user?.id) &&
    profileUserId === user?.id &&
    !profileLoading &&
    !profileLoadError;

  function updateField<Key extends keyof ProfileFormValues>(
    key: Key,
    value: ProfileFormValues[Key],
  ) {
    setProfile((current) => ({ ...current, [key]: value }));
    setProfileSaveError(null);
    setNotice(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfileSaveError(null);
    setNotice(null);

    if (!user?.id || profileUserId !== user.id || !profileReady) {
      setProfileSaveError(
        "Nie można zapisać profilu, dopóki nie zostanie potwierdzona bieżąca sesja.",
      );
      return;
    }

    setPending(true);

    try {
      const supabase = createClient();
      const { error: saveError } = await supabase.from("profiles").upsert(
        {
          id: user.id,
          ...profile,
          birth_date: profile.birth_date || null,
          baptism_date: profile.baptism_date || null,
          wedding_date: profile.wedding_date || null,
        },
        { onConflict: "id" },
      );

      if (saveError) {
        setProfileSaveError(saveError.message);
        return;
      }

      setNotice("Profil został zapisany.");
      const selectedLanguage = getLanguage(profile.preferred_language);
      setCurrentLanguage(selectedLanguage.code);
      window.localStorage.setItem("app_language", selectedLanguage.code);
      window.localStorage.setItem("preferred_language", selectedLanguage.code);
      document.documentElement.lang = selectedLanguage.htmlLang;
      router.refresh();
    } catch (caughtError) {
      setProfileSaveError(
        caughtError instanceof Error
          ? caughtError.message
          : "Nie udało się zapisać profilu. Spróbuj ponownie.",
      );
    } finally {
      setPending(false);
    }
  }

  const inputClassName =
    "w-full rounded-2xl border border-sage/25 bg-white px-4 py-3 text-sage-deep outline-none ring-sage/40 focus:ring-2";

  return (
    <>
      <form className="mt-7 space-y-5" onSubmit={handleSubmit}>
      <fieldset
        disabled={!profileReady || pending}
        className="space-y-5 disabled:opacity-70"
      >
      <legend className="sr-only">Dane profilu</legend>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="first_name" className="mb-1 block text-sm font-medium text-sage-deep">
            Imię
          </label>
          <input
            id="first_name"
            name="first_name"
            autoComplete="given-name"
            value={currentProfile.first_name}
            onChange={(event) => updateField("first_name", event.target.value)}
            className={inputClassName}
          />
        </div>
        <div>
          <label htmlFor="last_name" className="mb-1 block text-sm font-medium text-sage-deep">
            Nazwisko
          </label>
          <input
            id="last_name"
            name="last_name"
            autoComplete="family-name"
            value={currentProfile.last_name}
            onChange={(event) => updateField("last_name", event.target.value)}
            className={inputClassName}
          />
        </div>
      </div>

      <div>
        <label htmlFor="city" className="mb-1 block text-sm font-medium text-sage-deep">
          Miasto
        </label>
        <input
          id="city"
          name="city"
          autoComplete="address-level2"
          value={currentProfile.city}
          onChange={(event) => updateField("city", event.target.value)}
          className={inputClassName}
        />
      </div>

      <div>
        <label htmlFor="preferred-language-profile" className="mb-1 block text-sm font-medium text-sage-deep">
          Preferowany język aplikacji
        </label>
        <select
          id="preferred-language-profile"
          value={currentProfile.preferred_language}
          onChange={(event) =>
            updateField("preferred_language", event.target.value as LanguageCode)
          }
          className={inputClassName}
        >
          {languages.map((language) => (
            <option key={language.code} value={language.code}>
              <span className="inline-flex items-center gap-2">
                <LanguageFlag code={language.code} />
                {language.label}
              </span>
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="bio" className="mb-1 block text-sm font-medium text-sage-deep">
          Biogram / O sobie
        </label>
        <textarea
          id="bio"
          name="bio"
          rows={5}
          value={currentProfile.bio}
          onChange={(event) => updateField("bio", event.target.value)}
          className={`${inputClassName} resize-y`}
        />
      </div>

      <section className="space-y-5 rounded-3xl border border-sage/15 bg-cream/60 p-5 sm:p-6">
        <div>
          <h2 className="font-serif text-2xl text-sage-deep">
            Ważne Daty i Rocznice
          </h2>
          <p className="mt-2 text-sm leading-6 text-sage-deep/70">
            Daty są używane zgodnie z Twoimi zgodami dotyczącymi widoczności i
            życzeń.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="birth_date"
              className="mb-1 block text-sm font-medium text-sage-deep"
            >
              Data urodzin
            </label>
            <input
              id="birth_date"
              name="birth_date"
              type="date"
              value={currentProfile.birth_date}
              onChange={(event) => updateField("birth_date", event.target.value)}
              className={inputClassName}
            />
          </div>
          <div>
            <label
              htmlFor="baptism_date"
              className="mb-1 block text-sm font-medium text-sage-deep"
            >
              Data chrztu wiary
            </label>
            <input
              id="baptism_date"
              name="baptism_date"
              type="date"
              value={currentProfile.baptism_date}
              onChange={(event) =>
                updateField("baptism_date", event.target.value)
              }
              className={inputClassName}
            />
          </div>
          <div>
            <label
              htmlFor="wedding_date"
              className="mb-1 block text-sm font-medium text-sage-deep"
            >
              Data ślubu
            </label>
            <input
              id="wedding_date"
              name="wedding_date"
              type="date"
              value={currentProfile.wedding_date}
              onChange={(event) =>
                updateField("wedding_date", event.target.value)
              }
              className={inputClassName}
            />
          </div>
        </div>

        <fieldset className="space-y-3 border-t border-sage/15 pt-4">
          <legend className="text-sm font-medium text-sage-deep">
            Zgody dotyczące życzeń i widoczności
          </legend>
          <label className="flex items-start gap-3 text-sm leading-6 text-sage-deep">
            <input
              type="checkbox"
              checked={currentProfile.allow_birthday_wishes}
              onChange={(event) =>
                updateField("allow_birthday_wishes", event.target.checked)
              }
              className="mt-1 h-4 w-4 shrink-0 rounded border-sage/40 accent-sage-deep"
            />
            <span>
              Chcę otrzymywać automatyczne życzenia urodzinowe i rocznicowe
            </span>
          </label>
          <label className="flex items-start gap-3 text-sm leading-6 text-sage-deep">
            <input
              type="checkbox"
              checked={currentProfile.show_birthday_in_church}
              onChange={(event) =>
                updateField("show_birthday_in_church", event.target.checked)
              }
              className="mt-1 h-4 w-4 shrink-0 rounded border-sage/40 accent-sage-deep"
            />
            <span>
              Zgadzam się na wyświetlanie moich urodzin członkom mojego kościoła
            </span>
          </label>
          <label className="flex items-start gap-3 text-sm leading-6 text-sage-deep">
            <input
              type="checkbox"
              checked={currentProfile.show_anniversaries_in_church}
              onChange={(event) =>
                updateField(
                  "show_anniversaries_in_church",
                  event.target.checked,
                )
              }
              className="mt-1 h-4 w-4 shrink-0 rounded border-sage/40 accent-sage-deep"
            />
            <span>
              Zgadzam się na wyświetlanie mojej rocznicy chrztu i ślubu członkom
              mojego kościoła
            </span>
          </label>
        </fieldset>
      </section>
      </fieldset>

      {profileLoading ? (
        <p className="text-sm text-sage-deep/70" role="status">
          Wczytywanie danych profilu…
        </p>
      ) : null}
      {profileLoadError ? (
        <p
          className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800"
          role="alert"
        >
          Nie udało się pobrać danych profilu: {profileLoadError}
        </p>
      ) : null}
      {profileSaveError ? (
        <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
          Nie udało się zapisać profilu: {profileSaveError}
        </p>
      ) : null}
      {notice ? (
        <p className="rounded-2xl bg-sage/10 px-4 py-3 text-sm text-sage-deep" role="status">
          {notice}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending || !profileReady}
        className="w-full rounded-full bg-sage-deep px-5 py-3 text-sm font-medium text-cream transition-colors hover:bg-sage disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
      >
        {profileLoading
          ? "Wczytywanie…"
          : pending
            ? "Zapisywanie…"
            : "Zapisz profil"}
      </button>
      </form>
    </>
  );
}
