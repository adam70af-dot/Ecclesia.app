import { TeamDashboard } from "@/components/TeamDashboard";
import { createClient } from "@/lib/supabase/server";
import { getErrorMessage } from "@/lib/errorMessage";
import { loadManagedTeams } from "@/lib/teamData";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { Suspense } from "react";

export default function TeamPage() {
  return (
    <main className="flex-1">
      <section className="mx-auto max-w-6xl px-4 pt-12 sm:px-6 sm:pt-16">
        <p className="text-sm font-medium tracking-wide text-sage uppercase">
          Zarządzanie wspólnotą
        </p>
        <h1 className="mt-2 font-serif text-4xl text-sage-deep sm:text-5xl">
          Zespół &amp; Liderzy
        </h1>
        <p className="mt-3 max-w-2xl text-lg leading-8 text-sage-deep/75">
          Wspieraj osoby zaangażowane w życie Twojego kościoła i witaj nowych
          członków wspólnoty.
        </p>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-8 pb-20 sm:px-6">
        <Suspense fallback={<TeamLoading />}>
          <TeamData />
        </Suspense>
      </section>
    </main>
  );
}

async function TeamData() {
  await io();
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  if (authError) return <DataError message={authError.message} />;

  let churches;
  try {
    churches = await loadManagedTeams(supabase, user.id);
  } catch (error) {
    return <DataError message={getErrorMessage(error) ?? "Nieznany błąd."} />;
  }
  if (churches.length === 0) {
    return (
      <AccessNotice>
        Ta strona jest dostępna dla pastora lub potwierdzonego lidera kościoła.
      </AccessNotice>
    );
  }
  return <TeamDashboard key={user.id} userId={user.id} churches={churches} />;
}

function AccessNotice({ children }: { children: React.ReactNode }) {
  return (
    <p
      className="rounded-3xl border border-amber-200 bg-amber-50 p-5 text-sm leading-6 text-amber-950"
      role="status"
    >
      {children}
    </p>
  );
}

function DataError({ message }: { message: string }) {
  return (
    <p
      className="rounded-3xl border border-red-200 bg-red-50 p-5 text-sm text-red-800"
      role="alert"
    >
      Nie udało się wczytać danych zespołu: {message}
    </p>
  );
}

function TeamLoading() {
  return (
    <div className="space-y-5" aria-label="Ładowanie zespołu">
      <div className="h-52 animate-pulse rounded-3xl bg-card" />
      <div className="h-80 animate-pulse rounded-3xl bg-card" />
    </div>
  );
}
