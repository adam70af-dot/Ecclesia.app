import { ChatModerationQueue } from "@/components/ChatModerationQueue";
import { createClient } from "@/lib/supabase/server";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { Suspense } from "react";

export default function ChatReportsPage() {
  return (
    <main className="flex-1">
      <Suspense fallback={<p className="px-4 py-12 text-center">Ładowanie zgłoszeń…</p>}>
        <ChatReportsData />
      </Suspense>
    </main>
  );
}

async function ChatReportsData() {
  await io();
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  if (error && error.name !== "AuthSessionMissingError") {
    return (
      <section className="px-4 py-12">
        <p className="mx-auto max-w-4xl rounded-2xl bg-red-50 p-4 text-red-800" role="alert">
          Nie udało się potwierdzić sesji: {error.message}
        </p>
      </section>
    );
  }

  if (user.app_metadata?.role !== "super_admin") {
    return (
      <section className="px-4 py-12">
        <p className="mx-auto max-w-4xl rounded-2xl bg-amber-50 p-4 text-amber-900" role="alert">
          Brak uprawnień do przeglądania zgłoszeń.
        </p>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <p className="text-sm font-medium tracking-wide text-sage uppercase">
        Moderacja ręczna
      </p>
      <h1 className="mt-2 font-serif text-3xl text-sage-deep sm:text-4xl">
        Zgłoszenia komunikatora
      </h1>
      <p className="mt-3 max-w-3xl text-sm leading-6 text-sage-deep/75">
        Treść zgłoszonej wiadomości i dane uczestników są dostępne wyłącznie
        uprawnionemu administratorowi. Decyzję podejmuje człowiek; nie ma
        automatycznych sankcji ani analizy AI.
      </p>
      <ChatModerationQueue />
    </section>
  );
}
