"use client";

import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { LanguagePicker } from "@/components/LanguagePicker";
import { useLanguage } from "@/context/LanguageContext";
import { getLanguage } from "@/lib/languages";
import { TERMS_VERSION } from "@/lib/terms";

type Mode = "login" | "signup";

export function AuthForm({
  initialMode = "login",
}: {
  initialMode?: Mode;
}) {
  const router = useRouter();
  const { currentLanguage, setCurrentLanguage, t } = useLanguage();
  const configured = getSupabasePublicEnv() !== null;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const isLogin = initialMode === "login";

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);

    if (!configured) {
      setError(t("auth.configurationError"));
      return;
    }

    if (!isLogin && !acceptedTerms) {
      setError("Aby utworzyć konto, zaakceptuj Regulamin oraz Politykę Prywatności.");
      return;
    }

    setPending(true);

    try {
      const supabase = createClient();

      if (isLogin) {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (signInError) {
          setError(signInError.message);
          return;
        }

        router.push("/");
        router.refresh();
        return;
      }

      const acceptedTermsAt = new Date().toISOString();
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          data: {
            preferred_language: currentLanguage,
            accepted_terms_at: acceptedTermsAt,
            terms_version: TERMS_VERSION,
          },
        },
      });

      if (signUpError) {
        setError(signUpError.message);
        return;
      }

      const selectedLanguage = getLanguage(currentLanguage);
      setCurrentLanguage(selectedLanguage.code);
      window.localStorage.setItem("app_language", selectedLanguage.code);
      window.localStorage.setItem(
        "preferred_language",
        selectedLanguage.code,
      );
      document.documentElement.lang = selectedLanguage.htmlLang;

      if (data.session) {
        const { error: profileError } = await supabase.from("profiles").upsert(
          {
            id: data.session.user.id,
            preferred_language: selectedLanguage.code,
            accepted_terms_at: acceptedTermsAt,
            terms_version: TERMS_VERSION,
          },
          { onConflict: "id" },
        );
        if (profileError) {
          setError(profileError.message);
          return;
        }

        router.push("/");
        router.refresh();
        return;
      }

      setNotice(
        t("auth.registrationNotice"),
      );
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : t("auth.connectionError"),
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="w-full max-w-md rounded-3xl border border-sage/15 bg-card p-6 shadow-sm sm:p-8">
      <h1 className="font-serif text-3xl text-sage-deep">
        {t(isLogin ? "auth.loginTitle" : "auth.registerTitle")}
      </h1>
      <p className="mt-2 text-sm leading-6 text-sage-deep/75">
        {t(isLogin ? "auth.loginDescription" : "auth.registerDescription")}
      </p>

      {!configured ? (
        <p className="mt-4 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900" role="status">
          {t("auth.configurationError")}
        </p>
      ) : null}

      <form className="mt-6 space-y-4" onSubmit={onSubmit}>
        <div>
          <label htmlFor="email" className="mb-1 block text-sm font-medium text-sage-deep">
            {t("auth.emailLabel")}
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={254}
            value={email}
            placeholder={t("auth.emailPlaceholder")}
            onChange={(event) => setEmail(event.target.value)}
            className="w-full rounded-2xl border border-sage/25 bg-white px-4 py-3 text-sage-deep outline-none ring-sage/40 focus:ring-2"
          />
        </div>
        <div>
          <label htmlFor="password" className="mb-1 block text-sm font-medium text-sage-deep">
            {t("auth.passwordLabel")}
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete={isLogin ? "current-password" : "new-password"}
            required
            minLength={6}
            maxLength={72}
            value={password}
            placeholder={t("auth.passwordPlaceholder")}
            onChange={(event) => setPassword(event.target.value)}
            aria-describedby="password-hint"
            className="w-full rounded-2xl border border-sage/25 bg-white px-4 py-3 text-sage-deep outline-none ring-sage/40 focus:ring-2"
          />
          <p id="password-hint" className="mt-1 text-xs text-sage-deep/60">
            {t("auth.passwordHint")}
          </p>
        </div>
        {!isLogin ? (
          <div>
            <label htmlFor="preferred-language" className="mb-1 block text-sm font-medium text-sage-deep">
              {t("auth.preferredLanguageLabel")}
            </label>
            <LanguagePicker
              id="preferred-language"
              value={currentLanguage}
              label={t("auth.preferredLanguageLabel")}
              onChange={setCurrentLanguage}
            />
          </div>
        ) : null}
        {!isLogin ? (
          <label
            htmlFor="accept-terms"
            className="flex items-start gap-3 text-sm leading-6 text-sage-deep/80"
          >
            <input
              id="accept-terms"
              name="accept-terms"
              type="checkbox"
              required
              checked={acceptedTerms}
              onChange={(event) => setAcceptedTerms(event.target.checked)}
              className="mt-1 size-4 shrink-0 accent-sage-deep"
            />
            <span>
              {t("auth.termsConsent")
                .split(/(\{terms\}|\{privacy\})/g)
                .map((part, index) => {
                  if (part === "{terms}") {
                    return (
                      <Link
                        key={`terms-${index}`}
                        href="/regulamin"
                        className="font-medium text-sage-deep underline underline-offset-2"
                      >
                        {t("legal.termsLink")}
                      </Link>
                    );
                  }

                  if (part === "{privacy}") {
                    return (
                      <Link
                        key={`privacy-${index}`}
                        href="/polityka-prywatnosci"
                        className="font-medium text-sage-deep underline underline-offset-2"
                      >
                        {t("legal.privacyLink")}
                      </Link>
                    );
                  }

                  return part;
                })}
            </span>
          </label>
        ) : null}

        {error ? (
          <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
            {error}
          </p>
        ) : null}
        {notice ? (
          <p className="rounded-2xl bg-sage/10 px-4 py-3 text-sm text-sage-deep" role="status">
            {notice}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={pending || (!isLogin && !acceptedTerms)}
          className="w-full rounded-full bg-sage-deep px-4 py-3 text-sm font-medium text-cream transition-colors hover:bg-sage disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending
            ? t("auth.submitting")
            : t(isLogin ? "auth.submitLogin" : "auth.submitRegister")}
        </button>
      </form>
      <p className="mt-5 text-center text-sm text-sage-deep/75">
        {t(isLogin ? "auth.noAccount" : "auth.hasAccount")}{" "}
        <Link
          href={isLogin ? "/register" : "/login"}
          className="font-medium text-sage-deep underline underline-offset-2"
        >
          {t(isLogin ? "auth.register" : "auth.login")}
        </Link>
      </p>
    </div>
  );
}
