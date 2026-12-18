import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { getErrorMessage as extractErrorMessage } from "@/lib/errorMessage";

type Translate = (key: string) => string;

export type ChatActionError =
  | { kind: "error"; error: unknown }
  | { kind: "temporarily-unavailable" }
  | { kind: "suspension-check-failed"; details: string | null }
  | { kind: "suspended"; until: string };

function isTemporarilyUnavailable(error: unknown): boolean {
  return error === "chat_temporarily_unavailable" ||
    (typeof error === "object" && error !== null &&
      Reflect.get(error, "message") === "chat_temporarily_unavailable");
}

export function getChatErrorMessage(error: unknown, t: Translate): string {
  if (isTemporarilyUnavailable(error)) return t("chat.temporarilyUnavailable");
  return `${t("chat.error")} ${extractErrorMessage(error) ?? t("chat.unknownError")}`;
}

export async function getChatActionError(
  error: unknown,
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<ChatActionError> {
  if (!isTemporarilyUnavailable(error)) return { kind: "error", error };

  try {
    const { data, error: preferenceError } = await supabase
      .from("chat_preferences")
      .select("suspended_until")
      .eq("user_id", userId)
      .maybeSingle();
    if (preferenceError) throw preferenceError;
    if (!data?.suspended_until) return { kind: "temporarily-unavailable" };

    const until = new Date(data.suspended_until);
    if (Number.isNaN(until.getTime())) {
      return { kind: "suspension-check-failed", details: null };
    }
    if (until.getTime() <= Date.now()) return { kind: "temporarily-unavailable" };

    return { kind: "suspended", until: data.suspended_until };
  } catch (preferenceError) {
    return { kind: "suspension-check-failed", details: extractErrorMessage(preferenceError) };
  }
}

export function formatChatActionError(
  error: ChatActionError,
  locale: string,
  t: Translate,
): string {
  switch (error.kind) {
    case "error":
      return getChatErrorMessage(error.error, t);
    case "temporarily-unavailable":
      return t("chat.temporarilyUnavailable");
    case "suspension-check-failed":
      return `${t("chat.temporarilyUnavailable")} ${t("chat.suspensionCheckFailed")}${error.details ? ` ${error.details}` : ""}`;
    case "suspended": {
      const formatted = new Intl.DateTimeFormat(locale, {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(error.until));
      return t("chat.suspendedUntil").replace("{date}", formatted);
    }
  }
}
