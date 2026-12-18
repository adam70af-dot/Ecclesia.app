"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/database.types";
import { getErrorMessage } from "@/lib/errorMessage";
import { useVisiblePolling } from "@/lib/useVisiblePolling";

type Report =
  Database["public"]["Functions"]["list_chat_reports_for_moderation"]["Returns"][number];
type Resolution = "no_action" | "temporary_pause";

const reasons: Record<string, string> = {
  harassment: "Nękanie",
  threat: "Groźba",
  spam: "Spam",
  other: "Inne",
};

export function ChatModerationQueue() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [busyReportId, setBusyReportId] = useState<string | null>(null);
  const refreshSequence = useRef(0);
  const queueVersion = useRef<string | null>(null);

  const loadReports = useCallback(async (signal?: AbortSignal) => {
    const requestId = ++refreshSequence.current;
    const supabase = createClient();
    const query = supabase.rpc(
      "list_chat_reports_for_moderation",
    );
    const { data, error: loadError } = await (signal ? query.abortSignal(signal) : query);
    if (signal?.aborted || requestId !== refreshSequence.current) return false;

    if (loadError) {
      setError(loadError.message);
      setLoading(false);
      return false;
    } else {
      setReports(data ?? []);
      setError(null);
    }

    setLoading(false);
    return true;
  }, []);

  useEffect(() => {
    queueMicrotask(() => void loadReports());
    return () => { refreshSequence.current += 1; };
  }, [loadReports]);

  useVisiblePolling(async (signal) => {
    if (loading || busyReportId) return;
    const requestId = ++refreshSequence.current;
    const { data, error: versionError } = await createClient()
      .rpc("chat_report_queue_version").abortSignal(signal);
    if (signal.aborted || requestId !== refreshSequence.current) return;
    if (versionError) {
      setSyncError(versionError.message);
      return;
    }
    setSyncError(null);
    if (data !== queueVersion.current && await loadReports(signal)) {
      queueVersion.current = data;
    }
  });

  async function resolveReport(reportId: string, resolution: Resolution) {
    if (
      resolution === "temporary_pause" &&
      !window.confirm(
        "Czy wstrzymać możliwość wysyłania wiadomości przez zgłoszone konto na 24 godziny?",
      )
    ) {
      return;
    }

    refreshSequence.current += 1;
    setBusyReportId(reportId);
    setError(null);
    try {
      const supabase = createClient();
      const { error: resolveError } = await supabase.rpc("resolve_chat_report", {
        target_report_id: reportId,
        resolution,
        pause_hours: resolution === "temporary_pause" ? 24 : undefined,
      });

      if (resolveError) {
        throw resolveError;
      }

      setReports((current) =>
        current.filter((report) => report.report_id !== reportId),
      );
    } catch (caughtError) {
      setError(
        getErrorMessage(caughtError) ?? "Nie udało się zapisać decyzji.",
      );
    } finally {
      setBusyReportId(null);
    }
  }

  if (loading) {
    return <p className="mt-8 text-sm text-sage-deep/70">Ładowanie zgłoszeń…</p>;
  }

  return (
    <div className="mt-8 space-y-4">
      {error || syncError ? (
        <p className="rounded-2xl bg-red-50 p-4 text-sm text-red-800" role="alert">
          Nie udało się obsłużyć zgłoszeń: {error ?? syncError}
        </p>
      ) : null}
      {reports.length === 0 ? (
        <p className="rounded-2xl border border-sage/15 bg-card p-5 text-sm text-sage-deep/70">
          Brak oczekujących zgłoszeń.
        </p>
      ) : (
        reports.map((report) => (
          <article
            key={report.report_id}
            className="rounded-3xl border border-sage/15 bg-card p-5 shadow-sm"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs text-sage-deep/60">
                  {new Intl.DateTimeFormat("pl-PL", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  }).format(new Date(report.created_at))}
                </p>
                <h2 className="mt-1 font-serif text-xl text-sage-deep">
                  {reasons[report.reason] ?? report.reason}
                  {report.context_title ? ` · ${report.context_title}` : ""}
                </h2>
              </div>
              <p className="text-xs text-sage-deep/65">
                Zgłaszający: {report.reporter_name} · Zgłoszony:{" "}
                {report.target_name}
              </p>
            </div>
            <blockquote className="mt-4 whitespace-pre-wrap rounded-2xl bg-white p-4 text-sm leading-6 text-sage-deep">
              {report.message_content}
            </blockquote>
            {report.details ? (
              <p className="mt-3 whitespace-pre-wrap text-sm text-sage-deep/75">
                Uwagi zgłaszającego: {report.details}
              </p>
            ) : null}
            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busyReportId !== null}
                onClick={() => void resolveReport(report.report_id, "no_action")}
                className="rounded-full border border-sage/25 px-4 py-2 text-sm text-sage-deep hover:bg-sage/10 disabled:opacity-60"
              >
                Zamknij bez działania
              </button>
              <button
                type="button"
                disabled={busyReportId !== null}
                onClick={() =>
                  void resolveReport(report.report_id, "temporary_pause")
                }
                className="rounded-full bg-sage-deep px-4 py-2 text-sm font-medium text-cream hover:bg-sage disabled:opacity-60"
              >
                Wstrzymaj wiadomości na 24 godziny
              </button>
            </div>
          </article>
        ))
      )}
    </div>
  );
}
