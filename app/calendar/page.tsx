import { CalendarExplorer } from "@/components/CalendarExplorer";
import { AddEventModal } from "@/components/AddEventModal";
import { LocalizedPageHeading } from "@/components/LocalizedPageHeading";
import { loadCalendarData } from "@/lib/calendarData";
import { getErrorMessage } from "@/lib/errorMessage";
import { io } from "next/cache";
import { Suspense } from "react";

export default function CalendarPage() {
  return (
    <main className="flex-1">
      <Suspense fallback={<CalendarLoading />}>
        <CalendarContent />
      </Suspense>
    </main>
  );
}

async function CalendarContent() {
  await io();
  let calendar;
  try {
    calendar = await loadCalendarData();
  } catch (error) {
    return <CalendarError message={getErrorMessage(error) ?? "Nieznany błąd."} />;
  }

  return (
    <>
      <section className="mx-auto max-w-6xl px-4 pt-12 sm:px-6 sm:pt-16">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <LocalizedPageHeading page="calendar" />
          {calendar.canManageEvents ? <AddEventModal churches={calendar.managedChurches} /> : null}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-8 pb-20 sm:px-6">
        <CalendarExplorer
          events={calendar.events}
        />
      </section>
    </>
  );
}

function CalendarError({ message }: { message: string }) {
  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <p
        className="rounded-3xl border border-red-200 bg-red-50 p-5 text-sm text-red-800"
        role="alert"
      >
        Nie udało się wczytać kalendarza: {message}
      </p>
    </section>
  );
}

function CalendarLoading() {
  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-12 sm:px-6">
      <div className="space-y-3">
        <div className="h-4 w-48 animate-pulse rounded bg-sage/10" />
        <div className="h-12 w-96 max-w-full animate-pulse rounded bg-sage/10" />
        <div className="h-6 w-2/3 max-w-full animate-pulse rounded bg-sage/10" />
      </div>
      <div className="h-14 animate-pulse rounded-2xl bg-sage/10" />
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div key={item} className="h-64 animate-pulse rounded-3xl bg-card" />
        ))}
      </div>
    </div>
  );
}
