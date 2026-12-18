"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { getLanguage, languages, type LanguageCode } from "@/lib/languages";
import { LanguageFlag } from "@/components/LanguageFlag";
import { ProfileCompletionModal } from "@/components/ProfileCompletionModal";
import type { ProfileFormValues } from "@/components/ProfileForm";
import { useLanguage } from "@/context/LanguageContext";

const publicLinks = [
  { href: "/calendar", label: "Kalendarz Miejski", translationKey: "nav.calendar" },
  { href: "/prayer-wall", label: "Ściana Modlitwy", translationKey: "nav.prayerWall" },
  { href: "/assistance", label: "Giełda Pomocy", translationKey: "nav.helpExchange" },
  { href: "/community", label: "Poznajmy się", translationKey: "nav.community" },
  { href: "/bible", label: "Biblia", translationKey: "nav.bible" },
] as const;

const managementLinks = [
  { href: "/dashboard", label: "📊 Pulpit Kościoła", translationKey: "nav.dashboard" },
  { href: "/dashboard/team", label: "👥 Zespół & Liderzy", translationKey: "nav.team" },
  { href: "/social-media", label: "🤖 AI Social Media", translationKey: "nav.socialMedia" },
] as const;

const kidsLink = {
  href: "/kid-zone",
  translationKey: "kids.title",
} as const;

type ProfileGreeting = {
  userId: string;
  firstName: string | null;
  lastName: string | null;
  error: string | null;
};

export function Navbar() {
  const { currentLanguage, setCurrentLanguage, t } = useLanguage();
  const pathname = usePathname();
  const router = useRouter();
  const supabaseConfigured = getSupabasePublicEnv() !== null;
  const [open, setOpen] = useState(false);
  const [managementOpen, setManagementOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const isSuperAdmin = user?.app_metadata?.role === "super_admin";
  const [profileGreeting, setProfileGreeting] =
    useState<ProfileGreeting | null>(null);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [guestLanguageMenuOpen, setGuestLanguageMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const guestLanguageMenuRef = useRef<HTMLDivElement>(null);
  const [languageNotice, setLanguageNotice] = useState<{
    message: string;
    error: boolean;
    prefixKey?: "common.languageChanged" | "common.languageSaveError";
  } | null>(null);

  useEffect(() => {
    if (!profileMenuOpen) {
      return;
    }

    function handleOutsidePointerDown(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !profileMenuRef.current?.contains(event.target)
      ) {
        setProfileMenuOpen(false);
      }
    }

    document.addEventListener("pointerdown", handleOutsidePointerDown);
    return () =>
      document.removeEventListener("pointerdown", handleOutsidePointerDown);
  }, [profileMenuOpen]);

  useEffect(() => {
    if (!guestLanguageMenuOpen) {
      return;
    }

    function handleOutsidePointerDown(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !guestLanguageMenuRef.current?.contains(event.target)
      ) {
        setGuestLanguageMenuOpen(false);
      }
    }

    document.addEventListener("pointerdown", handleOutsidePointerDown);
    return () =>
      document.removeEventListener("pointerdown", handleOutsidePointerDown);
  }, [guestLanguageMenuOpen]);

  useEffect(() => {
    if (!languageNotice) {
      return;
    }

    const timeoutId = window.setTimeout(() => setLanguageNotice(null), 3000);
    return () => window.clearTimeout(timeoutId);
  }, [languageNotice]);

  useEffect(() => {
    if (!supabaseConfigured) {
      return;
    }

    const supabase = createClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (!session?.user) {
        setProfileGreeting(null);
      }
    });

    return () => subscription.unsubscribe();
  }, [supabaseConfigured]);

  useEffect(() => {
    const userId = user?.id ?? "";

    if (!userId) {
      return;
    }

    let active = true;

    async function loadProfileGreeting() {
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

        if (authenticatedUser.id !== userId) {
          setUser(authenticatedUser);
          return;
        }

        const { data, error } = await supabase
          .from("profiles")
          .select(
            "first_name, last_name, preferred_language, accepted_terms_at",
          )
          .eq("id", authenticatedUser.id)
          .maybeSingle();

        if (!active) {
          return;
        }

        setProfileGreeting({
          userId: authenticatedUser.id,
          firstName: error ? null : data?.first_name?.trim() || null,
          lastName: error ? null : data?.last_name?.trim() || null,
          error: error?.message ?? null,
        });
        const metadataLanguage =
          typeof authenticatedUser.user_metadata.preferred_language ===
          "string"
            ? authenticatedUser.user_metadata.preferred_language.trim()
            : "";
        const profileLanguage = data?.preferred_language?.trim() ?? "";
        const preferredLanguage =
          !data?.accepted_terms_at && metadataLanguage
            ? metadataLanguage
            : profileLanguage || metadataLanguage;
        if (preferredLanguage) {
          const selectedLanguage = getLanguage(preferredLanguage);
          setCurrentLanguage(selectedLanguage.code);
        }
      } catch (error) {
        if (!active) {
          return;
        }

        setProfileGreeting({
          userId,
          firstName: null,
          lastName: null,
          error: error instanceof Error ? error.message : "Profile error.",
        });
      }
    }

    void loadProfileGreeting();

    return () => {
      active = false;
    };
  }, [setCurrentLanguage, user?.id]);

  const currentProfileGreeting =
    profileGreeting?.userId === user?.id ? profileGreeting : null;
  const greetingName = currentProfileGreeting?.firstName || user?.email;
  const showProfileCompletion =
    Boolean(
      user &&
        currentProfileGreeting &&
        (!currentProfileGreeting.firstName ||
          !currentProfileGreeting.lastName) &&
        !currentProfileGreeting.error,
    );
  const managementActive = managementLinks.some(
    (link) => pathname === link.href || pathname.startsWith(`${link.href}/`),
  ) || (isSuperAdmin && pathname.startsWith("/admin/chat-reports"));

  async function handleSignOut() {
    setLogoutError(null);
    setSigningOut(true);
    setProfileMenuOpen(false);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signOut();

      if (error) {
        setLogoutError(error.message);
        return;
      }

      setOpen(false);
      setManagementOpen(false);
      setProfileMenuOpen(false);
      setUser(null);
      setProfileGreeting(null);
      router.replace("/login");
      router.refresh();
    } catch (error) {
      setLogoutError(error instanceof Error ? error.message : "");
    } finally {
      setSigningOut(false);
    }
  }

  async function handleLanguageChange(nextCode: LanguageCode) {
    const selectedLanguage = getLanguage(nextCode);
    setCurrentLanguage(selectedLanguage.code);
    setProfileMenuOpen(false);
    setGuestLanguageMenuOpen(false);
    window.localStorage.setItem("app_language", selectedLanguage.code);

    if (user) {
      const { error } = await createClient()
        .from("profiles")
        .update({ preferred_language: selectedLanguage.code })
        .eq("id", user.id);

      if (error) {
        setLanguageNotice({
          message: error.message,
          error: true,
          prefixKey: "common.languageSaveError",
        });
        return;
      }
    }

    setLanguageNotice({
      message: selectedLanguage.label,
      error: false,
      prefixKey: "common.languageChanged",
    });
  }

  return (
    <header className="sticky top-0 z-40 border-b border-sage/20 bg-cream/90 backdrop-blur-md">
      <nav
        aria-label={t("nav.main")}
        className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6"
      >
        <Link
          href="/"
          className="font-serif text-xl tracking-tight text-sage-deep"
        >
          ecclesia.app
        </Link>

        <ul className="hidden items-center gap-1 lg:flex">
          {publicLinks.map((link) => {
            const active = pathname === link.href;

            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-full px-3 py-2 text-sm transition-colors ${
                    active
                      ? "bg-sage/15 text-sage-deep"
                      : "text-sage-deep/80 hover:bg-white hover:text-sage-deep"
                  }`}
                >
                  {t(link.translationKey)}
                </Link>
              </li>
            );
          })}
          <li>
            <Link
              href={kidsLink.href}
              aria-current={pathname === kidsLink.href ? "page" : undefined}
              className={`rounded-full px-3 py-2 text-sm transition-colors ${
                pathname === kidsLink.href
                  ? "bg-sage/15 text-sage-deep"
                  : "text-sage-deep/80 hover:bg-white hover:text-sage-deep"
              }`}
            >
              {t(kidsLink.translationKey)}
            </Link>
          </li>
          {user ? (
            <li className="relative">
              <button
                type="button"
                aria-expanded={managementOpen}
                aria-controls="management-menu"
                onClick={() => setManagementOpen((current) => !current)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    setManagementOpen(false);
                  }
                }}
                className={`whitespace-nowrap rounded-full border px-3 py-2 text-sm transition-colors ${
                  managementOpen || managementActive
                    ? "border-sage/40 bg-sage/15 text-sage-deep"
                    : "border-sage/25 bg-white/70 text-sage-deep hover:bg-white"
                }`}
              >
                🏛️ {t("nav.management")} ▾
              </button>
              {managementOpen ? (
                <ul
                  id="management-menu"
                  className="absolute right-0 top-full z-50 mt-2 min-w-56 space-y-1 rounded-2xl border border-sage/20 bg-cream p-2 shadow-lg"
                >
                  {managementLinks.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        aria-current={
                          pathname === link.href ? "page" : undefined
                        }
                        onClick={() => setManagementOpen(false)}
                        className={`block whitespace-nowrap rounded-xl px-3 py-2 text-sm transition-colors ${
                          pathname === link.href
                            ? "bg-sage/15 text-sage-deep"
                            : "text-sage-deep/80 hover:bg-white"
                        }`}
                      >
                        {t(link.translationKey)}
                      </Link>
                    </li>
                  ))}
                  {isSuperAdmin ? (
                    <li>
                      <Link
                        href="/admin/chat-reports"
                        aria-current={
                          pathname.startsWith("/admin/chat-reports")
                            ? "page"
                            : undefined
                        }
                        onClick={() => setManagementOpen(false)}
                        className={`block whitespace-nowrap rounded-xl px-3 py-2 text-sm transition-colors ${
                          pathname.startsWith("/admin/chat-reports")
                            ? "bg-sage/15 text-sage-deep"
                            : "text-sage-deep/80 hover:bg-white"
                        }`}
                      >
                        🛡️ Zgłoszenia komunikatora
                      </Link>
                    </li>
                  ) : null}
                </ul>
              ) : null}
            </li>
          ) : null}
        </ul>

        <div className="flex items-center gap-2">
          <div className="relative" ref={profileMenuRef}>
              {user ? (
                <>
                  <button
                    type="button"
                    aria-expanded={profileMenuOpen}
                    aria-controls="profile-menu"
                    onClick={() => setProfileMenuOpen((current) => !current)}
                    onKeyDown={(event) => {
                      if (event.key === "Escape") setProfileMenuOpen(false);
                    }}
                    className="inline-flex max-w-44 items-center gap-2 rounded-full border border-sage/30 bg-white px-3 py-2 text-sm font-medium text-sage-deep hover:border-sage"
                  >
                    <span aria-hidden="true">⚙️</span>
                    <span className="truncate">
                      {greetingName || t("auth.profile")}
                    </span>
                    <span aria-hidden="true">▾</span>
                  </button>
                  {profileMenuOpen ? (
                    <div
                      id="profile-menu"
                      className="absolute right-0 top-full z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-sage/20 bg-cream p-2 shadow-lg"
                    >
                      <Link
                        href="/profile"
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-sage-deep hover:bg-white"
                      >
                        <span aria-hidden="true">👤</span>
                        {t("auth.profile")}
                      </Link>

                      <div className="mt-1 px-3 py-2">
                        <p className="mb-2 flex items-center gap-2 text-sm font-medium text-sage-deep">
                          <span aria-hidden="true">🌐</span>
                          <LanguageFlag code={currentLanguage} />
                          {t("common.language")}: {getLanguage(currentLanguage).label}
                        </p>
                        <div className="grid grid-cols-2 gap-1">
                          {languages.map((language) => (
                            <button
                              key={language.code}
                              type="button"
                              onClick={() => void handleLanguageChange(language.code)}
                              className={`flex items-center gap-1.5 rounded-lg px-2 py-2 text-left text-xs transition-colors ${
                                currentLanguage === language.code
                                  ? "bg-blue-50 font-semibold text-sage-deep"
                                  : "text-sage-deep/80 hover:bg-white"
                              }`}
                            >
                              <LanguageFlag code={language.code} />
                              <span className="font-semibold">
                                {language.displayCode ?? language.code}
                              </span>
                              <span className="truncate">{language.label}</span>
                              {currentLanguage === language.code ? (
                                <span
                                  aria-label={t("common.selectedLanguage")}
                                  className="ml-auto text-emerald-700"
                                >
                                  ✓
                                </span>
                              ) : null}
                            </button>
                          ))}
                        </div>
                      </div>

                      <Link
                        href="/profile"
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-sage-deep hover:bg-white"
                      >
                        <span aria-hidden="true">⚙️</span>
                        {t("auth.settings")}
                      </Link>

                      <div className="mt-1 border-t border-sage/15 pt-1">
                        <button
                          type="button"
                          disabled={signingOut}
                          onClick={handleSignOut}
                          className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          <span aria-hidden="true">🚪</span>
                          {signingOut ? t("auth.loggingOut") : t("auth.logout")}
                        </button>
                      </div>
                    </div>
                  ) : null}
                </>
              ) : (
                <div
                  className="relative flex items-center gap-2"
                  ref={guestLanguageMenuRef}
                >
                  <button
                      type="button"
                      aria-label={`${t("common.language")}: ${getLanguage(currentLanguage).label}`}
                      aria-expanded={guestLanguageMenuOpen}
                      aria-controls="guest-language-menu"
                      onClick={() =>
                        setGuestLanguageMenuOpen((current) => !current)
                      }
                      onKeyDown={(event) => {
                        if (event.key === "Escape") {
                          setGuestLanguageMenuOpen(false);
                        }
                      }}
                      className="inline-flex h-10 items-center gap-1.5 rounded-full border border-sage/30 bg-white px-2.5 text-sm text-sage-deep hover:border-sage sm:px-3"
                    >
                      <svg
                        aria-hidden="true"
                        className="h-4 w-4"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                      >
                        <circle cx="12" cy="12" r="9" />
                        <path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18" />
                      </svg>
                      <LanguageFlag code={currentLanguage} />
                      <span className="hidden sm:inline">
                        {getLanguage(currentLanguage).displayCode ??
                          getLanguage(currentLanguage).code}
                      </span>
                  </button>
                  {guestLanguageMenuOpen ? (
                    <div
                      id="guest-language-menu"
                      className="absolute right-[-3rem] top-full z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-sage/20 bg-cream p-2 shadow-lg lg:right-0"
                    >
                        <p className="px-3 py-2 text-sm font-medium text-sage-deep">
                          <span aria-hidden="true">🌐</span>{" "}
                          {t("common.language")}:{" "}
                          {getLanguage(currentLanguage).label}
                        </p>
                        <div className="grid grid-cols-2 gap-1">
                          {languages.map((language) => (
                            <button
                              key={language.code}
                              type="button"
                              onClick={() =>
                                void handleLanguageChange(language.code)
                              }
                              className={`flex items-center gap-1.5 rounded-lg px-2 py-2 text-left text-xs transition-colors ${
                                currentLanguage === language.code
                                  ? "bg-blue-50 font-semibold text-sage-deep"
                                  : "text-sage-deep/80 hover:bg-white"
                              }`}
                            >
                              <LanguageFlag code={language.code} />
                              <span className="font-semibold">
                                {language.displayCode ?? language.code}
                              </span>
                              <span className="truncate">{language.label}</span>
                              {currentLanguage === language.code ? (
                                <span
                                  aria-label={t("common.selectedLanguage")}
                                  className="ml-auto text-emerald-700"
                                >
                                  ✓
                                </span>
                              ) : null}
                            </button>
                          ))}
                        </div>
                    </div>
                  ) : null}
                  <Link
                    href="/login"
                    aria-label={t("auth.login")}
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-sage/30 bg-white px-3 text-sm font-medium text-sage-deep hover:border-sage"
                  >
                    <svg
                      aria-hidden="true"
                      className="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                    >
                      <path d="M10 17l5-5-5-5M15 12H3" />
                      <path d="M12 3h7v18h-7" />
                    </svg>
                    <span className="hidden sm:inline">
                      {t("auth.login")}
                    </span>
                  </Link>
                  <Link
                    href="/register"
                    aria-label={t("auth.register")}
                    className="inline-flex h-10 items-center justify-center rounded-full bg-sage-deep px-3 text-sm font-medium text-cream hover:bg-sage"
                  >
                    <span className="sm:hidden" aria-hidden="true">
                      +
                    </span>
                    <span className="hidden sm:inline" aria-hidden="true">
                      {t("auth.register")}
                    </span>
                  </Link>
                </div>
              )}
          </div>
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-sage/30 text-sage-deep lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((value) => !value)}
          >
            <span className="sr-only">
              {open ? t("nav.closeMenu") : t("nav.openMenu")}
            </span>
            <span aria-hidden="true">{open ? "×" : "☰"}</span>
          </button>
        </div>
      </nav>

      {open ? (
        <ul
          id="mobile-menu"
          className="space-y-1 border-t border-sage/15 px-4 py-3 lg:hidden"
        >
          {publicLinks.map((link) => {
            const active = pathname === link.href;

            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={`block rounded-2xl px-3 py-2 text-sm ${
                    active
                      ? "bg-sage/15 text-sage-deep"
                      : "text-sage-deep/80 hover:bg-white"
                  }`}
                  onClick={() => setOpen(false)}
                >
                  {t(link.translationKey)}
                </Link>
              </li>
            );
          })}
          <li>
            <Link
              href={kidsLink.href}
              aria-current={pathname === kidsLink.href ? "page" : undefined}
              className={`block rounded-2xl px-3 py-2 text-sm ${
                pathname === kidsLink.href
                  ? "bg-sage/15 text-sage-deep"
                  : "text-sage-deep/80 hover:bg-white"
              }`}
              onClick={() => setOpen(false)}
            >
              {t(kidsLink.translationKey)}
            </Link>
          </li>
          {user ? (
            <li className="border-t border-sage/15 pt-3">
              <p className="px-3 pb-2 text-xs font-semibold tracking-wide text-sage uppercase">
                {t("nav.leaderTools")}
              </p>
              <ul className="space-y-1">
                {managementLinks.map((link) => {
                  const active = pathname === link.href;

                  return (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        aria-current={active ? "page" : undefined}
                        className={`block rounded-2xl px-3 py-2 text-sm ${
                          active
                            ? "bg-sage/15 text-sage-deep"
                            : "text-sage-deep/80 hover:bg-white"
                        }`}
                        onClick={() => {
                          setOpen(false);
                          setManagementOpen(false);
                        }}
                      >
                        {t(link.translationKey)}
                      </Link>
                    </li>
                  );
                })}
                {isSuperAdmin ? (
                  <li>
                    <Link
                      href="/admin/chat-reports"
                      aria-current={
                        pathname.startsWith("/admin/chat-reports")
                          ? "page"
                          : undefined
                      }
                      className="block rounded-2xl px-3 py-2 text-sm text-sage-deep/80 hover:bg-white"
                      onClick={() => {
                        setOpen(false);
                        setManagementOpen(false);
                      }}
                    >
                      🛡️ Zgłoszenia komunikatora
                    </Link>
                  </li>
                ) : null}
              </ul>
            </li>
          ) : null}
        </ul>
      ) : null}
      {user && currentProfileGreeting?.error ? (
        <p
          className="mx-auto max-w-6xl px-4 pb-2 text-xs text-red-800"
          role="alert"
        >
          {t("auth.profileLoadWarning")}
        </p>
      ) : null}
      {logoutError ? (
        <p className="mx-auto max-w-6xl px-4 pb-3 text-sm text-red-800" role="alert">
          {t("auth.logoutError")} {logoutError}
        </p>
      ) : null}
      {languageNotice ? (
        <p
          className={`fixed right-4 top-20 z-[60] max-w-[calc(100vw-2rem)] rounded-2xl px-4 py-3 text-sm shadow-lg ${
            languageNotice.error
              ? "bg-red-50 text-red-800"
              : "bg-sage-deep text-cream"
          }`}
          role={languageNotice.error ? "alert" : "status"}
        >
          {languageNotice.prefixKey
            ? `${t(languageNotice.prefixKey)}${languageNotice.error ? " " : ": "}${languageNotice.message}`
            : languageNotice.message}
        </p>
      ) : null}
      {showProfileCompletion && user ? (
        <ProfileCompletionModal
          userId={user.id}
          email={user.email ?? null}
          preferredLanguage={currentLanguage}
          onSaved={(profile: ProfileFormValues) => {
            setProfileGreeting({
              userId: user.id,
              firstName: profile.first_name.trim() || null,
              lastName: profile.last_name.trim() || null,
              error: null,
            });
          }}
        />
      ) : null}
    </header>
  );
}
