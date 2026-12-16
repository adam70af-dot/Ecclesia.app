"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { useLanguage } from "@/context/LanguageContext";

export function HomeHeroActions() {
  const { t } = useLanguage();
  const supabaseConfigured = getSupabasePublicEnv() !== null;
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(
    supabaseConfigured ? null : false,
  );

  useEffect(() => {
    if (!supabaseConfigured) {
      return;
    }

    const supabase = createClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsAuthenticated(Boolean(session?.user));
    });

    return () => subscription.unsubscribe();
  }, [supabaseConfigured]);

  return (
    <div className="mt-8 flex flex-col gap-3 sm:flex-row">
      {isAuthenticated === true ? (
        <Link
          href="/calendar"
          className="rounded-full bg-sage-deep px-5 py-3 text-center text-sm font-medium text-cream hover:bg-sage"
        >
          {t("landing.goToCalendar")}
        </Link>
      ) : (
        <Link
          href="/register"
          className="rounded-full bg-sage-deep px-5 py-3 text-center text-sm font-medium text-cream hover:bg-sage"
        >
          {t("landing.getStarted")}
        </Link>
      )}
      {isAuthenticated === true ? (
        <Link
          href="/profile"
          className="rounded-full border border-sage/30 bg-white px-5 py-3 text-center text-sm font-medium text-sage-deep hover:border-sage"
        >
          {t("landing.profile")}
        </Link>
      ) : (
        <Link
          href="/community"
          className="rounded-full border border-sage/30 bg-white px-5 py-3 text-center text-sm font-medium text-sage-deep hover:border-sage"
        >
          {t("landing.meetCommunity")}
        </Link>
      )}
      {isAuthenticated !== true ? (
        <Link
          href="/login"
          className="rounded-full border border-sage/30 bg-white px-5 py-3 text-center text-sm font-medium text-sage-deep hover:border-sage"
        >
          {t("landing.login")}
        </Link>
      ) : null}
    </div>
  );
}
