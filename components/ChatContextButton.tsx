"use client";

import { type FormEvent, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { getErrorMessage as extractErrorMessage } from "@/lib/errorMessage";
import { createClient } from "@/lib/supabase/client";

type ChatContextButtonProps = {
  contextId: string;
  contextType: "prayer_intention" | "event" | "general_help";
};

function getErrorMessage(error: unknown, t: (key: string) => string) {
  return `${t("chat.error")} ${extractErrorMessage(error) ?? t("chat.unknownError")}`;
}

export function ChatContextButton({
  contextId,
  contextType,
}: ChatContextButtonProps) {
  const { t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSending(true);

    try {
      const supabase = createClient();
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError && authError.name !== "AuthSessionMissingError") {
        throw authError;
      }

      if (!user) {
        setError(t("chat.loginRequired"));
        return;
      }

      const { data: conversationId, error: sendError } = await supabase.rpc(
        "send_context_chat_message",
        {
          context_id: contextId,
          context_type: contextType,
          content: message,
          client_message_id: crypto.randomUUID(),
        },
      );

      if (sendError) {
        setError(
          sendError.message === "chat_context_unavailable" ||
            sendError.message === "chat_recipient_unavailable"
            ? t("chat.contactUnavailable")
            : getErrorMessage(sendError, t),
        );
        return;
      }

      setSent(true);
      setMessage("");
      setIsOpen(false);
      window.dispatchEvent(
        new CustomEvent("ecclesia:open-chat", {
          detail: { conversationId },
        }),
      );
    } catch (caughtError) {
      setError(
        getErrorMessage(caughtError, t),
      );
    } finally {
      setIsSending(false);
    }
  }

  return (
    <div className="mt-4">
      {sent ? (
        <p className="mb-3 text-sm text-sage-deep" role="status">
          {t("chat.requestSent")}
        </p>
      ) : null}
      <button
        type="button"
        onClick={() => {
          setIsOpen((current) => !current);
          setError(null);
        }}
        className="rounded-full border border-sage/30 px-4 py-2 text-sm font-medium text-sage-deep transition-colors hover:bg-sage/10"
      >
        {isOpen ? t("chat.cancel") : t("chat.contactButton")}
      </button>

      {isOpen ? (
        <form
          onSubmit={handleSubmit}
          className="mt-3 rounded-2xl border border-sage/20 bg-white p-4"
        >
          <label
            htmlFor={`chat-context-message-${contextId}`}
            className="mb-2 block text-sm font-medium text-sage-deep"
          >
            {t("chat.initialMessageLabel")}
          </label>
          <textarea
            id={`chat-context-message-${contextId}`}
            required
            maxLength={2000}
            rows={3}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder={t("chat.initialMessagePlaceholder")}
            className="w-full resize-y rounded-xl border border-sage/25 bg-white px-3 py-2 text-sm text-sage-deep outline-none ring-sage/40 focus:ring-2"
          />
          {error ? (
            <p className="mt-2 text-sm text-red-800" role="alert">
              {error}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={isSending || !message.trim()}
            className="mt-3 rounded-full bg-sage-deep px-4 py-2 text-sm font-medium text-cream transition-colors hover:bg-sage disabled:cursor-wait disabled:opacity-60"
          >
            {isSending ? t("chat.sending") : t("chat.sendRequest")}
          </button>
        </form>
      ) : null}
    </div>
  );
}
