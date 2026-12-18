"use client";

import { type FormEvent, useEffect, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { getLanguage } from "@/lib/languages";
import {
  formatChatActionError,
  getChatActionError,
  getChatErrorMessage,
  type ChatActionError,
} from "@/lib/chatErrors";
import { createClient } from "@/lib/supabase/client";

type ChatContextButtonProps = {
  contextId: string;
  contextType: "prayer_intention" | "event" | "general_help";
};

export function ChatContextButton({
  contextId,
  contextType,
}: ChatContextButtonProps) {
  const { currentLanguage, t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | ChatActionError | null>(null);
  const [errorUserId, setErrorUserId] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (!errorUserId) return;
    const { data: { subscription } } = createClient().auth.onAuthStateChange((_event, session) => {
      if (session?.user.id !== errorUserId) {
        setError(null);
        setErrorUserId(null);
      }
    });
    return () => subscription.unsubscribe();
  }, [errorUserId]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setErrorUserId(null);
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
        if (sendError.message === "chat_temporarily_unavailable") {
          const actionError = await getChatActionError(sendError, supabase, user.id);
          const { data: currentAuth, error: currentAuthError } = await supabase.auth.getUser();
          if (currentAuthError && currentAuthError.name !== "AuthSessionMissingError") {
            setError(getChatErrorMessage(currentAuthError, t));
          } else if (currentAuth.user?.id === user.id) {
            setErrorUserId(user.id);
            setError(actionError);
          } else {
            setError({ kind: "temporarily-unavailable" });
          }
          return;
        }
        setError(
          sendError.message === "chat_context_unavailable" ||
            sendError.message === "chat_recipient_unavailable"
            ? t("chat.contactUnavailable")
            : getChatErrorMessage(sendError, t),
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
        getChatErrorMessage(caughtError, t),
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
          setErrorUserId(null);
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
              {typeof error === "string"
                ? error
                : formatChatActionError(error, getLanguage(currentLanguage).htmlLang, t)}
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
