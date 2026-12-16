import {
  CommunityGroups,
  type SmallGroup,
} from "@/components/CommunityGroups";
import { LocalizedPageHeading } from "@/components/LocalizedPageHeading";
import { LocalizedText } from "@/components/LocalizedText";
import {
  isMissingLanguageCodeColumn,
  normalizeContentLanguage,
} from "@/lib/contentLanguage";
import { createClient } from "@/lib/supabase/server";
import { io } from "next/cache";
import { Suspense } from "react";

export default function CommunityPage() {
  return (
    <main className="flex-1">
      <section className="mx-auto max-w-6xl px-4 pt-12 sm:px-6 sm:pt-16">
        <LocalizedPageHeading page="community" />
      </section>

      <section className="mx-auto max-w-6xl px-4 py-8 pb-20 sm:px-6">
        <Suspense fallback={<CommunityLoading />}>
          <CommunityData />
        </Suspense>
      </section>
    </main>
  );
}

async function CommunityData() {
  await io();
  const supabase = await createClient();
  const [
    { data: initialGroups, error: initialGroupsError },
    { data: authData, error: authError },
  ] = await Promise.all([
    supabase
      .from("small_groups")
      .select(
        "id, name, description, category, meeting_time, location, city, contact_info, created_at, language_code",
      )
      .order("created_at", { ascending: false }),
    supabase.auth.getUser(),
  ]);

  let groups: unknown[] | null = initialGroups;
  let groupsError = initialGroupsError;

  if (groupsError && isMissingLanguageCodeColumn(groupsError)) {
    const fallbackResult = await supabase
      .from("small_groups")
      .select(
        "id, name, description, category, meeting_time, location, city, contact_info, created_at",
      )
      .order("created_at", { ascending: false });

    groups = fallbackResult.data;
    groupsError = fallbackResult.error;
  }

  if (groupsError) {
    return (
      <p
        className="rounded-3xl border border-red-200 bg-red-50 p-5 text-sm text-red-800"
        role="alert"
      >
        <LocalizedText translationKey="community.loadError" />{" "}
        {groupsError.message}
      </p>
    );
  }

  return (
    <CommunityGroups
      initialGroups={
        (groups ?? []).map((group) => {
          const record = group as Record<string, unknown>;
          return {
            ...record,
            language_code: normalizeContentLanguage(record.language_code),
          };
        }) as SmallGroup[]
      }
      userId={authData.user?.id ?? null}
      authError={
        authError?.name === "AuthSessionMissingError"
          ? null
          : (authError?.message ?? null)
      }
    />
  );
}

function CommunityLoading() {
  return (
    <div className="space-y-5">
      <p className="sr-only">
        <LocalizedText translationKey="community.loading" />
      </p>
      <div className="h-72 animate-pulse rounded-3xl bg-card" />
      <div className="h-14 animate-pulse rounded-2xl bg-sage/10" />
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div key={item} className="h-64 animate-pulse rounded-3xl bg-card" />
        ))}
      </div>
    </div>
  );
}
