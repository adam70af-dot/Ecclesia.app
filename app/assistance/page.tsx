import { AssistanceBoard, type HelpItem } from "@/components/AssistanceBoard";
import { LocalizedPageHeading } from "@/components/LocalizedPageHeading";
import { LocalizedText } from "@/components/LocalizedText";
import {
  isMissingLanguageCodeColumn,
  normalizeContentLanguage,
} from "@/lib/contentLanguage";
import { createClient } from "@/lib/supabase/server";
import { io } from "next/cache";
import { Suspense } from "react";

export default function AssistancePage() {
  return (
    <main className="flex-1">
      <section className="mx-auto max-w-6xl px-4 pt-12 sm:px-6 sm:pt-16">
        <LocalizedPageHeading page="helpExchange" />
      </section>

      <section className="mx-auto max-w-6xl px-4 py-8 pb-20 sm:px-6">
        <Suspense fallback={<AssistanceLoading />}>
          <AssistanceData />
        </Suspense>
      </section>
    </main>
  );
}

async function AssistanceData() {
  await io();
  const supabase = await createClient();
  const [
    { data: initialItems, error: initialItemsError },
    { data: authData, error: authError },
  ] = await Promise.all([
    supabase
      .from("help_items")
      .select(
        "id, type, title, description, category, city, contact_info, created_at, status, language_code, user_id",
      )
      .eq("status", "active")
      .order("created_at", { ascending: false }),
    supabase.auth.getUser(),
  ]);

  let items: unknown[] | null = initialItems;
  let itemsError = initialItemsError;

  if (itemsError && isMissingLanguageCodeColumn(itemsError)) {
    const fallbackResult = await supabase
      .from("help_items")
      .select(
        "id, type, title, description, category, city, contact_info, created_at, status, user_id",
      )
      .eq("status", "active")
      .order("created_at", { ascending: false });

    items = fallbackResult.data;
    itemsError = fallbackResult.error;
  }

  if (itemsError) {
    return (
      <p
        className="rounded-3xl border border-red-200 bg-red-50 p-5 text-sm text-red-800"
        role="alert"
      >
        <LocalizedText translationKey="helpExchange.loadError" />{" "}
        {itemsError.message}
      </p>
    );
  }

  return (
    <AssistanceBoard
      initialItems={
        (items ?? []).map((item) => {
          const record = item as Record<string, unknown>;
          const { user_id: ownerId, ...safeRecord } = record;
          return {
            ...safeRecord,
            is_owner:
              typeof ownerId === "string" && ownerId === authData.user?.id,
            can_contact_owner:
              typeof ownerId === "string" && ownerId !== authData.user?.id,
            language_code: normalizeContentLanguage(record.language_code),
          };
        }) as HelpItem[]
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

function AssistanceLoading() {
  return (
    <div className="space-y-5">
      <p className="sr-only">
        <LocalizedText translationKey="helpExchange.loading" />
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
