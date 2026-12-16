import { BibleSearch, type BibleVerse } from "@/components/BibleSearch";
import { LocalizedPageHeading } from "@/components/LocalizedPageHeading";
import { createClient } from "@/lib/supabase/server";
import { getVocativeName } from "@/lib/vocative";
import { io } from "next/cache";
import { Suspense } from "react";

export default function BiblePage() {
  return (
    <main className="flex-1">
      <section className="mx-auto max-w-6xl px-4 pt-12 sm:px-6 sm:pt-16">
        <LocalizedPageHeading page="bible" />
      </section>

      <section className="mx-auto max-w-6xl px-4 py-8 pb-20 sm:px-6">
        <Suspense fallback={<BibleLoading />}>
          <BibleVerseData />
        </Suspense>
      </section>
    </main>
  );
}

async function BibleVerseData() {
  await io();
  const supabase = await createClient();
  const [
    { data: verses, error: versesError },
    { data: authData, error: authError },
  ] = await Promise.all([
    supabase
      .from("bible_verses")
      .select("id, book, chapter, verse, text, translation, category")
      .order("book")
      .order("chapter")
      .order("verse"),
    supabase.auth.getUser(),
  ]);

  if (versesError) {
    return (
      <p
        className="rounded-3xl border border-red-200 bg-red-50 p-5 text-sm text-red-800"
        role="alert"
      >
        Nie udało się pobrać wersetów: {versesError.message}
      </p>
    );
  }

  let userFirstName: string | null = null;
  let profileWarning: string | null = null;

  if (authError) {
    profileWarning =
      "Nie udało się sprawdzić sesji. Wyświetlam domyślne powitanie.";
  } else if (authData.user) {
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("first_name")
      .eq("id", authData.user.id)
      .maybeSingle();

    if (profileError) {
      profileWarning =
        "Nie udało się pobrać imienia profilu. Wyświetlam domyślne powitanie.";
    } else {
      userFirstName = profile?.first_name ?? null;
    }
  }

  const allVerses = (verses ?? []) as BibleVerse[];
  const verseOfDay =
    allVerses.find((verse) => verse.category === "Obietnice Boże") ??
    allVerses[0] ??
    null;

  return (
    <BibleSearch
      verses={allVerses}
      verseOfDay={verseOfDay}
      vocativeName={getVocativeName(userFirstName)}
      profileWarning={profileWarning}
    />
  );
}

function BibleLoading() {
  return (
    <div className="space-y-5" aria-label="Ładowanie wersetów">
      <div className="h-72 animate-pulse rounded-3xl bg-sage-deep/20" />
      <div className="h-14 animate-pulse rounded-2xl bg-sage/10" />
      <div className="grid gap-4 md:grid-cols-2">
        {[1, 2, 3, 4].map((item) => (
          <div key={item} className="h-56 animate-pulse rounded-3xl bg-card" />
        ))}
      </div>
    </div>
  );
}
