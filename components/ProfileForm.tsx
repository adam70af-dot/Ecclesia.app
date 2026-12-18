"use client";

import { createClient } from "@/lib/supabase/client";
import type { User } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useMemo, useState } from "react";
import { getLanguage, type LanguageCode } from "@/lib/languages";
import { LanguagePicker } from "@/components/LanguagePicker";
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
  requireProfileBasics?: boolean;
  resetBirthdayWishesConsent?: boolean;
  onSaved?: (profile: ProfileFormValues) => void;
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
  requireProfileBasics = false,
  resetBirthdayWishesConsent = false,
  onSaved,
}: ProfileFormProps) {
  const { setCurrentLanguage, t } = useLanguage();
  const router = useRouter();
  const [user, setUser] = useState<Pick<User, "id"> | null>({ id: userId });
  const [profile, setProfile] = useState(initialProfile);
  const [profileUserId, setProfileUserId] = useState<string | null>(null);
  const [namesLockedUserId, setNamesLockedUserId] = useState<string | null>(null);
  const [profileLoadState, setProfileLoadState] = useState<{
    userId: string;
    loading: boolean;
    error: string | null;
  }>({ userId, loading: true, error: null });
  const [profileSaveError, setProfileSaveError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const blankProfile = useMemo(
    () => ({
      ...emptyProfile,
      preferred_language: initialProfile.preferred_language,
    }),
    [initialProfile.preferred_language],
  );

  useEffect(() => {
    const supabase = createClient();
    let lastUserId = userId;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const nextUser = session?.user ? { id: session.user.id } : null;

      if (nextUser?.id !== lastUserId) {
        setProfile(blankProfile);
        setProfileUserId(null);
        setNamesLockedUserId(null);
        setProfileSaveError(null);
        setNotice(null);
        lastUserId = nextUser?.id ?? "";
      }

      setUser(nextUser);
    });

    return () => subscription.unsubscribe();
  }, [blankProfile, userId]);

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
          setProfile(blankProfile);
          setProfileUserId(authenticatedUser.id);
          setNamesLockedUserId(null);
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
          allow_birthday_wishes: resetBirthdayWishesConsent
            ? false
            : (data.allow_birthday_wishes ?? false),
          show_birthday_in_church: data.show_birthday_in_church ?? false,
          show_anniversaries_in_church:
            data.show_anniversaries_in_church ?? false,
            preferred_language:
              (data.preferred_language as LanguageCode) || "PL",
        });
        setProfileUserId(authenticatedUser.id);
        setNamesLockedUserId(
          data.first_name?.trim() && data.last_name?.trim()
            ? authenticatedUser.id
            : null,
        );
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
              : t("profilePage.dataLoadError"),
        });
      }
    }

    void loadProfile();

    return () => {
      active = false;
    };
  }, [blankProfile, resetBirthdayWishesConsent, t, user?.id]);

  const profileLoading = Boolean(
    user?.id &&
      (profileLoadState.userId !== user.id || profileLoadState.loading),
  );
  const profileLoadError =
    profileLoadState.userId === user?.id ? profileLoadState.error : null;
  const currentProfile =
    profileUserId === user?.id && user?.id ? profile : blankProfile;
  const requiresBirthDate =
    currentProfile.allow_birthday_wishes ||
    currentProfile.show_birthday_in_church;
  const profileReady =
    Boolean(user?.id) &&
    profileUserId === user?.id &&
    !profileLoading &&
    !profileLoadError;
  const namesLocked = Boolean(user?.id && namesLockedUserId === user.id);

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
        t("profilePage.sessionError"),
      );
      return;
    }

    if (
      requireProfileBasics &&
      (!profile.first_name.trim() || !profile.last_name.trim())
    ) {
      setProfileSaveError(t("profilePage.nameRequired"));
      return;
    }

    if (
      (profile.allow_birthday_wishes || profile.show_birthday_in_church) &&
      !profile.birth_date
    ) {
      setProfileSaveError(t("profilePage.birthDateRequired"));
      return;
    }

    setPending(true);

    try {
      const supabase = createClient();
      const firstName = namesLocked ? profile.first_name : profile.first_name.trim();
      const lastName = namesLocked ? profile.last_name : profile.last_name.trim();
      const { error: saveError } = await supabase.from("profiles").upsert(
        {
          id: user.id,
          ...profile,
          first_name: firstName,
          last_name: lastName,
          city: profile.city.trim(),
          bio: profile.bio.trim(),
          birth_date: profile.birth_date || null,
          baptism_date: profile.baptism_date || null,
          wedding_date: profile.wedding_date || null,
        },
        { onConflict: "id" },
      );

      if (saveError) {
        setProfileSaveError(
          saveError.message === "profile_name_locked"
            ? t("profilePage.nameLockedHint")
            : saveError.message,
        );
        return;
      }

      setProfile((current) => ({ ...current, first_name: firstName, last_name: lastName }));
      if (firstName.trim() && lastName.trim()) {
        setNamesLockedUserId(user.id);
      }
      setNotice(t("profilePage.saved"));
      const selectedLanguage = getLanguage(profile.preferred_language);
      setCurrentLanguage(selectedLanguage.code);
      window.localStorage.setItem("app_language", selectedLanguage.code);
      window.localStorage.setItem("preferred_language", selectedLanguage.code);
      document.documentElement.lang = selectedLanguage.htmlLang;
      onSaved?.({ ...profile, first_name: firstName, last_name: lastName });
      router.refresh();
    } catch (caughtError) {
      setProfileSaveError(
        caughtError instanceof Error
          ? caughtError.message
          : t("profilePage.saveError"),
      );
    } finally {
      setPending(false);
    }
  }

  const inputClassName =
    "w-full rounded-2xl border border-sage/25 bg-white px-4 py-3 text-sage-deep outline-none ring-sage/40 focus:ring-2 disabled:cursor-not-allowed disabled:bg-stone-100 disabled:text-sage-deep/70";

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
            {t("profilePage.firstName")}
          </label>
          <input
            id="first_name"
            name="first_name"
            autoComplete="given-name"
            maxLength={80}
            required={requireProfileBasics}
            disabled={namesLocked}
            value={currentProfile.first_name}
            onChange={(event) => updateField("first_name", event.target.value)}
            className={inputClassName}
          />
        </div>
        <div>
          <label htmlFor="last_name" className="mb-1 block text-sm font-medium text-sage-deep">
            {t("profilePage.lastName")}
          </label>
          <input
            id="last_name"
            name="last_name"
            autoComplete="family-name"
            maxLength={80}
            required={requireProfileBasics}
            disabled={namesLocked}
            value={currentProfile.last_name}
            onChange={(event) => updateField("last_name", event.target.value)}
            className={inputClassName}
          />
        </div>
      </div>
      {namesLocked ? (
        <p className="text-sm text-sage-deep/70" role="status">
          {t("profilePage.nameLockedHint")}
        </p>
      ) : null}
      {requireProfileBasics ? (
        <p className="text-sm text-sage-deep/70">
          {t("profilePage.nameVerificationHint")}
        </p>
      ) : null}

      <div>
        <label htmlFor="city" className="mb-1 block text-sm font-medium text-sage-deep">
          {t("profilePage.city")}
        </label>
        <input
          id="city"
          name="city"
          autoComplete="address-level2"
          maxLength={100}
          value={currentProfile.city}
          onChange={(event) => updateField("city", event.target.value)}
          className={inputClassName}
        />
      </div>

      <div>
        <label htmlFor="preferred-language-profile" className="mb-1 block text-sm font-medium text-sage-deep">
          {t("profilePage.preferredLanguage")}
        </label>
        <LanguagePicker
          id="preferred-language-profile"
          label={t("profilePage.preferredLanguage")}
          value={currentProfile.preferred_language}
          onChange={(language) =>
            updateField("preferred_language", language)
          }
        />
      </div>

      <div>
        <label htmlFor="bio" className="mb-1 block text-sm font-medium text-sage-deep">
          {t("profilePage.bio")}
        </label>
        <textarea
          id="bio"
          name="bio"
          rows={5}
          maxLength={1000}
          value={currentProfile.bio}
          onChange={(event) => updateField("bio", event.target.value)}
          className={`${inputClassName} resize-y`}
        />
      </div>

      <section className="space-y-5 rounded-3xl border border-sage/15 bg-cream/60 p-5 sm:p-6">
        <div>
          <h2 className="font-serif text-2xl text-sage-deep">
            {t("profilePage.datesTitle")}
          </h2>
          <p className="mt-2 text-sm leading-6 text-sage-deep/70">
            {t("profilePage.datesDescription")}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="birth_date"
              className="mb-1 block text-sm font-medium text-sage-deep"
            >
              {t("profilePage.birthDate")}
            </label>
            <input
              id="birth_date"
              name="birth_date"
              type="date"
              required={requiresBirthDate}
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
              {t("profilePage.baptismDate")}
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
              {t("profilePage.weddingDate")}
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
        {requiresBirthDate ? (
          <p className="text-sm text-sage-deep/70">
            {t("profilePage.birthDateRequired")}
          </p>
        ) : null}

        <fieldset className="space-y-3 border-t border-sage/15 pt-4">
          <legend className="text-sm font-medium text-sage-deep">
            {t("profilePage.visibilityConsents")}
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
              {t("profilePage.birthdayWishesConsent")}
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
              {t("profilePage.birthdayVisibilityConsent")}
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
              {t("profilePage.anniversariesVisibilityConsent")}
            </span>
          </label>
        </fieldset>
      </section>
      </fieldset>

      {profileLoading ? (
        <p className="text-sm text-sage-deep/70" role="status">
          {t("profilePage.loadingData")}
        </p>
      ) : null}
      {profileLoadError ? (
        <p
          className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800"
          role="alert"
        >
          {t("profilePage.loadError")} {profileLoadError}
        </p>
      ) : null}
      {profileSaveError ? (
        <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
          {t("profilePage.saveError")} {profileSaveError}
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
          ? t("profilePage.loading")
          : pending
            ? t("profilePage.saving")
            : t("profilePage.saveButton")}
      </button>
      </form>
    </>
  );
}
