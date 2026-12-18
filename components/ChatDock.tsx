"use client";

import {
  type FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { User } from "@supabase/supabase-js";
import { useLanguage } from "@/context/LanguageContext";
import { getLanguage } from "@/lib/languages";
import type { Database } from "@/lib/database.types";
import {
  formatChatActionError,
  getChatActionError,
  getChatErrorMessage,
  type ChatActionError,
} from "@/lib/chatErrors";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/client";
import { displayChatEmoticons } from "@/lib/chatEmoticons";

type Conversation =
  Database["public"]["Functions"]["list_my_chat_conversations"]["Returns"][number];
type Message =
  Database["public"]["Functions"]["list_chat_messages"]["Returns"][number];
type TrustedContact = Pick<
  Database["public"]["Tables"]["chat_trusted_contacts"]["Row"],
  "participant_one_id" | "participant_two_id" | "requested_by" | "status"
>;
type ReportReason = "harassment" | "threat" | "spam" | "other";

const reportReasons: ReportReason[] = ["harassment", "threat", "spam", "other"];

function statusLabel(status: string, t: (key: string) => string) {
  const key = `chat.status.${status}`;
  const translated = t(key);
  return translated === key ? status : translated;
}

function TrustedIcon({ label }: { label: string }) {
  return (
    <span role="img" aria-label={label} title={label} className="inline-flex shrink-0 text-emerald-700">
      <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
        <path fillRule="evenodd" d="M10 1.5 3.5 4v5c0 4.1 2.5 7.5 6.5 9.5 4-2 6.5-5.4 6.5-9.5V4L10 1.5Zm3.2 6.8a.75.75 0 0 0-1.1-1L9 10.7 7.9 9.6a.75.75 0 1 0-1.1 1.1l1.7 1.7a.75.75 0 0 0 1.1 0l3.6-4.1Z" clipRule="evenodd" />
      </svg>
    </span>
  );
}

export function ChatDock() {
  const { currentLanguage, t } = useLanguage();
  const supabaseConfigured = getSupabasePublicEnv() !== null;
  const supabase = useMemo(
    () => (supabaseConfigured ? createClient() : null),
    [supabaseConfigured],
  );
  const [user, setUser] = useState<User | null>(null);
  const [authLoaded, setAuthLoaded] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [messagingEnabled, setMessagingEnabled] = useState(false);
  const [consentChecked, setConsentChecked] = useState(false);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversationId, setSelectedConversationId] = useState<
    string | null
  >(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [messageDraft, setMessageDraft] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isSavingPreference, setIsSavingPreference] = useState(false);
  const [isBlockedByMe, setIsBlockedByMe] = useState(false);
  const [trustedContacts, setTrustedContacts] = useState<TrustedContact[] | null>(null);
  const [trustLoadError, setTrustLoadError] = useState<string | null>(null);
  const [isSavingTrust, setIsSavingTrust] = useState(false);
  const [reportingMessageId, setReportingMessageId] = useState<string | null>(
    null,
  );
  const [reportReason, setReportReason] =
    useState<ReportReason>("harassment");
  const [reportDetails, setReportDetails] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | ChatActionError | null>(null);
  const selectedConversationIdRef = useRef<string | null>(null);
  const isOpenRef = useRef(isOpen);
  const conversationsFetchSequence = useRef(0);
  const messagesFetchSequence = useRef(0);
  const trustFetchSequence = useRef(0);
  const activeUserIdRef = useRef<string | null>(null);
  const sessionUserIdRef = useRef<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const selectedConversation =
    conversations.find(
      (conversation) =>
        conversation.conversation_id === selectedConversationId,
    ) ?? null;
  const unreadCount = conversations.reduce(
    (total, conversation) => total + conversation.unread_count,
    0,
  );
  const selectedTrust = trustedContacts?.find(
    (contact) =>
      user && selectedConversation &&
      [contact.participant_one_id, contact.participant_two_id].includes(user.id) &&
      [contact.participant_one_id, contact.participant_two_id].includes(selectedConversation.partner_id),
  );
  const canReport = trustedContacts !== null && selectedTrust?.status !== "trusted";

  useEffect(() => {
    if (selectedTrust?.status !== "trusted") return;
    let active = true;
    queueMicrotask(() => {
      if (active) {
        setReportingMessageId(null);
        setReportDetails("");
      }
    });
    return () => { active = false; };
  }, [selectedTrust?.status]);

  useEffect(() => {
    selectedConversationIdRef.current = selectedConversationId;
    messagesFetchSequence.current += 1;
  }, [selectedConversationId]);

  useEffect(() => {
    isOpenRef.current = isOpen;
  }, [isOpen]);

  const refreshConversations = useCallback(async () => {
    if (!supabase || !user) {
      setConversations([]);
      return;
    }
    if (activeUserIdRef.current !== user.id) return;

    const requestId = ++conversationsFetchSequence.current;
    const { data, error: loadError } = await supabase.rpc(
      "list_my_chat_conversations",
    );
    if (requestId !== conversationsFetchSequence.current || activeUserIdRef.current !== user.id) return;

    if (loadError) {
      setError(`${t("chat.error")} ${loadError.message}`);
      return;
    }

    setConversations(data ?? []);
  }, [supabase, t, user]);

  const refreshTrustedContacts = useCallback(async () => {
    if (!supabase || !user || activeUserIdRef.current !== user.id) return;
    const requestId = ++trustFetchSequence.current;
    const { data, error: loadError } = await supabase
      .from("chat_trusted_contacts")
      .select("participant_one_id, participant_two_id, requested_by, status");
    if (requestId !== trustFetchSequence.current || activeUserIdRef.current !== user.id) return;
    if (loadError) {
      setTrustedContacts(null);
      setTrustLoadError(getChatErrorMessage(loadError, t));
      return;
    }
    if (!data || data.some((contact) =>
      ![contact.participant_one_id, contact.participant_two_id].includes(user.id) ||
      ![contact.participant_one_id, contact.participant_two_id].includes(contact.requested_by) ||
      !["pending", "trusted"].includes(contact.status)
    )) {
      setTrustedContacts(null);
      setTrustLoadError(t("chat.trustLoadError"));
      return;
    }
    setTrustedContacts(data);
    setTrustLoadError(null);
  }, [supabase, t, user]);

  const loadMessages = useCallback(
    async (conversationId: string, background = false) => {
      if (!supabase || !user || activeUserIdRef.current !== user.id) {
        return;
      }

      const requestId = ++messagesFetchSequence.current;
      if (!background) setIsLoading(true);
      try {
        const { data, error: loadError } = await supabase.rpc(
          "list_chat_messages",
          { target_conversation_id: conversationId },
        );

        if (requestId !== messagesFetchSequence.current ||
          activeUserIdRef.current !== user.id ||
          selectedConversationIdRef.current !== conversationId) return;
        if (loadError) {
          setError(getChatErrorMessage(loadError.message, t));
          return;
        }

        setMessages((current) =>
          JSON.stringify(current) === JSON.stringify(data ?? []) ? current : (data ?? []),
        );
        if (!isOpenRef.current || document.visibilityState !== "visible") return;
        const { error: readError } = await supabase.rpc(
          "mark_chat_conversation_read",
          { target_conversation_id: conversationId },
        );

        if (requestId !== messagesFetchSequence.current ||
          activeUserIdRef.current !== user.id ||
          selectedConversationIdRef.current !== conversationId) return;
        if (readError) {
          setError(getChatErrorMessage(readError.message, t));
        } else {
          await refreshConversations();
        }
      } finally {
        if (!background || requestId === messagesFetchSequence.current) setIsLoading(false);
      }
    },
    [refreshConversations, supabase, t, user],
  );

  const refreshPreference = useCallback(async () => {
    if (!supabase || !user) {
      setMessagingEnabled(false);
      return;
    }

    const { data, error: preferenceError } = await supabase
      .from("chat_preferences")
      .select("messaging_enabled")
      .eq("user_id", user.id)
      .maybeSingle();

    if (preferenceError) {
      setError(`${t("chat.error")} ${preferenceError.message}`);
      return;
    }

    setMessagingEnabled(data?.messaging_enabled ?? false);
  }, [supabase, t, user]);

  useEffect(() => {
    if (!supabase) {
      return;
    }

    let active = true;
    let receivedAuthEvent = false;
    function updateUser(nextUser: User | null) {
      const nextUserId = nextUser?.id ?? null;
      if (activeUserIdRef.current !== nextUserId) {
        trustFetchSequence.current += 1;
        conversationsFetchSequence.current += 1;
        messagesFetchSequence.current += 1;
        activeUserIdRef.current = nextUserId;
        selectedConversationIdRef.current = null;
        setSelectedConversationId(null);
        setConversations([]);
        setMessages([]);
        setIsLoading(false);
        setMessagingEnabled(false);
        setTrustedContacts(null);
        setTrustLoadError(null);
      }
      if (sessionUserIdRef.current !== nextUserId) {
        sessionUserIdRef.current = nextUserId;
        isOpenRef.current = false;
        setIsOpen(false);
        setMessageDraft("");
        setConsentChecked(false);
        setIsBlockedByMe(false);
        setReportingMessageId(null);
        setReportReason("harassment");
        setReportDetails("");
        setNotice(null);
        setError(null);
      }
      setUser(nextUser);
      setAuthLoaded(true);
    }

    void supabase.auth.getUser().then(({ data, error: authError }) => {
      if (!active) {
        return;
      }
      if (receivedAuthEvent) {
        setAuthLoaded(true);
        return;
      }
      if (authError && authError.name !== "AuthSessionMissingError") {
        console.error("Could not check the chat session.", authError);
        setError({ kind: "error", error: authError });
      }
      updateUser(data.user);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      receivedAuthEvent = true;
      updateUser(session?.user ?? null);
    });

    return () => {
      active = false;
      trustFetchSequence.current += 1;
      conversationsFetchSequence.current += 1;
      messagesFetchSequence.current += 1;
      activeUserIdRef.current = null;
      subscription.unsubscribe();
    };
  }, [supabase]);

  useEffect(() => {
    if (!supabase || !user) {
      return;
    }

    queueMicrotask(() => {
      void refreshConversations();
      void refreshPreference();
    });

    const channel = supabase
      .channel(`chat-updates-${user.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "chat_messages" },
        () => {
          void refreshConversations();
          const currentConversationId = selectedConversationIdRef.current;
          if (currentConversationId && isOpenRef.current && document.visibilityState === "visible") {
            void loadMessages(currentConversationId, true);
          }
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "chat_conversations" },
        () => {
          void refreshConversations();
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "chat_trusted_contacts" },
        () => {
          if (isOpen) void refreshTrustedContacts();
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [
    loadMessages,
    refreshConversations,
    refreshPreference,
    refreshTrustedContacts,
    isOpen,
    supabase,
    user,
  ]);

  useEffect(() => {
    if (!user || !supabase) return;
    function refreshVisibleChat() {
      if (document.visibilityState !== "visible") return;
      void refreshConversations();
      if (!isOpenRef.current) return;
      void refreshTrustedContacts();
      const conversationId = selectedConversationIdRef.current;
      if (conversationId) void loadMessages(conversationId, true);
    }
    queueMicrotask(refreshVisibleChat);
    const intervalId = window.setInterval(refreshVisibleChat, 10_000);
    document.addEventListener("visibilitychange", refreshVisibleChat);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", refreshVisibleChat);
    };
  }, [isOpen, loadMessages, refreshConversations, refreshTrustedContacts, supabase, user]);

  useEffect(() => {
    if (!selectedConversationId || !isOpen) {
      return;
    }

    queueMicrotask(() => void loadMessages(selectedConversationId));
  }, [isOpen, loadMessages, selectedConversationId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (!supabase || !user || !selectedConversation) {
      return;
    }

    let active = true;
    void supabase
      .from("chat_blocks")
      .select("blocked_id")
      .eq("blocker_id", user.id)
      .eq("blocked_id", selectedConversation.partner_id)
      .maybeSingle()
      .then(({ data, error: blockError }) => {
        if (!active) {
          return;
        }
        if (blockError) {
          setError(`${t("chat.error")} ${blockError.message}`);
          return;
        }
        setIsBlockedByMe(Boolean(data));
      });

    return () => {
      active = false;
    };
  }, [selectedConversation, supabase, t, user]);

  useEffect(() => {
    function openChat(event: Event) {
      if (!user || activeUserIdRef.current !== user.id) return;
      const detail = (event as CustomEvent<{ conversationId?: string }>).detail;
      setSelectedConversationId(detail?.conversationId ?? null);
      setIsBlockedByMe(false);
      setMessageDraft("");
      setMessages([]);
      setReportingMessageId(null);
      setReportDetails("");
      setIsOpen(true);
      setError(null);
      setNotice(null);
      queueMicrotask(() => void refreshConversations());
    }

    window.addEventListener("ecclesia:open-chat", openChat);
    return () => window.removeEventListener("ecclesia:open-chat", openChat);
  }, [refreshConversations, user]);

  async function saveMessagingPreference() {
    if (!supabase || !user) {
      return;
    }
    if (!messagingEnabled && !consentChecked) {
      setError(t("chat.consentRequired"));
      return;
    }

    setError(null);
    setNotice(null);
    setIsSavingPreference(true);

    try {
      const { error: saveError } = await supabase.rpc(
        "set_chat_messaging_enabled",
        {
          enabled: !messagingEnabled,
          consent_version: "contextual-messaging-v1",
        },
      );

      if (saveError) {
        throw saveError;
      }

      setMessagingEnabled((current) => !current);
      setConsentChecked(false);
      setNotice(
        !messagingEnabled
          ? t("chat.messagingEnabledNotice")
          : t("chat.messagingDisabledNotice"),
      );
      await refreshConversations();
    } catch (caughtError) {
      setError(
        getChatErrorMessage(caughtError, t),
      );
    } finally {
      setIsSavingPreference(false);
    }
  }

  async function handleSendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !user || !selectedConversation || !messageDraft.trim()) {
      return;
    }

    setError(null);
    setIsSending(true);
    try {
      const { error: sendError } = await supabase.rpc("send_chat_message", {
        target_conversation_id: selectedConversation.conversation_id,
        content: messageDraft,
        client_message_id: crypto.randomUUID(),
      });

      if (sendError) {
        throw sendError;
      }

      setMessageDraft("");
      await loadMessages(selectedConversation.conversation_id);
      await refreshConversations();
    } catch (caughtError) {
      const actionError = await getChatActionError(caughtError, supabase, user.id);
      if (activeUserIdRef.current === user.id) setError(actionError);
    } finally {
      setIsSending(false);
    }
  }

  async function handleRequestResponse(accept: boolean) {
    if (!supabase || !user || !selectedConversation) {
      return;
    }

    setError(null);
    try {
      const { error: responseError } = await supabase.rpc(
        "respond_to_chat_request",
        {
          target_conversation_id: selectedConversation.conversation_id,
          accept_request: accept,
        },
      );

      if (responseError) {
        throw responseError;
      }

      setNotice(
        accept ? t("chat.requestAccepted") : t("chat.requestDeclined"),
      );
      await refreshConversations();
    } catch (caughtError) {
      const actionError = await getChatActionError(caughtError, supabase, user.id);
      if (activeUserIdRef.current === user.id) setError(actionError);
    }
  }

  async function handleBlock() {
    if (!supabase || !selectedConversation) {
      return;
    }

    if (!window.confirm(t("chat.blockConfirm"))) {
      return;
    }

    setError(null);
    try {
      const { error: blockError } = await supabase.rpc("block_chat_user", {
        target_user_id: selectedConversation.partner_id,
      });

      if (blockError) {
        throw blockError;
      }

      setIsBlockedByMe(true);
      setNotice(t("chat.userBlockedNotice"));
      await refreshConversations();
      await refreshTrustedContacts();
    } catch (caughtError) {
      setError(
        getChatErrorMessage(caughtError, t),
      );
    }
  }

  async function handleTrustAction(action: "request" | "accept" | "remove") {
    if (!supabase || !selectedConversation || trustedContacts === null || isSavingTrust) return;
    if (action === "request" && !window.confirm(t("chat.trustRequestConfirm"))) return;
    if (action === "remove" && selectedTrust?.status === "trusted" &&
      !window.confirm(t("chat.trustRemoveConfirm"))) return;

    setError(null);
    setNotice(null);
    setIsSavingTrust(true);
    try {
      const functionName = action === "request"
        ? "request_trusted_contact"
        : action === "accept" ? "accept_trusted_contact" : "remove_trusted_contact";
      const { error: trustError } = await supabase.rpc(functionName, {
        target_conversation_id: selectedConversation.conversation_id,
      });
      if (trustError) throw trustError;
      setNotice(t(action === "request" ? "chat.trustRequested" : action === "accept" ? "chat.trustAccepted" : "chat.trustRemoved"));
      await refreshTrustedContacts();
    } catch (caughtError) {
      setError(getChatErrorMessage(caughtError, t));
      await refreshTrustedContacts();
    } finally {
      setIsSavingTrust(false);
    }
  }

  async function handleUnblock() {
    if (!supabase || !selectedConversation) {
      return;
    }

    setError(null);
    try {
      const { error: unblockError } = await supabase.rpc("unblock_chat_user", {
        target_user_id: selectedConversation.partner_id,
      });

      if (unblockError) {
        throw unblockError;
      }

      setIsBlockedByMe(false);
      setNotice(t("chat.unblockedNotice"));
      await refreshConversations();
    } catch (caughtError) {
      setError(
        getChatErrorMessage(caughtError, t),
      );
    }
  }

  async function handleReport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !reportingMessageId || !canReport) {
      return;
    }

    setError(null);
    try {
      const { error: reportError } = await supabase.rpc("report_chat_message", {
        target_message_id: reportingMessageId,
        report_reason: reportReason,
        report_details: reportDetails.trim() || undefined,
      });

      if (reportError) {
        throw reportError;
      }

      setReportingMessageId(null);
      setReportDetails("");
      setNotice(t("chat.reportSubmitted"));
    } catch (caughtError) {
      setError(
        getChatErrorMessage(caughtError, t),
      );
    }
  }

  if (!supabaseConfigured || !authLoaded || !user) {
    return null;
  }

  return (
    <div className="fixed right-4 bottom-4 z-[60]">
      {isOpen ? (
        <section
          aria-label={t("chat.title")}
          className="fixed inset-x-0 bottom-0 flex h-[min(82vh,42rem)] flex-col overflow-hidden border border-sage/20 bg-card shadow-2xl sm:absolute sm:inset-auto sm:right-0 sm:bottom-16 sm:h-[min(42rem,calc(100vh-7rem))] sm:w-[24rem] sm:rounded-3xl"
        >
          <header className="flex items-center justify-between gap-3 border-b border-sage/15 bg-white px-4 py-3">
            {selectedConversation ? (
              <button
                type="button"
                onClick={() => {
                  setSelectedConversationId(null);
                  setMessages([]);
                  setError(null);
                }}
                className="rounded-full px-2 py-1 text-sm text-sage-deep hover:bg-sage/10"
              >
                ← {t("chat.back")}
              </button>
            ) : (
              <h2 className="font-serif text-lg text-sage-deep">
                {t("chat.title")}
              </h2>
            )}
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label={t("chat.close")}
              className="rounded-full px-3 py-1 text-xl leading-none text-sage-deep hover:bg-sage/10"
            >
              ×
            </button>
          </header>

          <>
              {error ? (
                <p
                  className="m-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800"
                  role="alert"
                >
                  {typeof error === "string"
                    ? error
                    : formatChatActionError(error, getLanguage(currentLanguage).htmlLang, t)}
                </p>
              ) : null}
              {notice ? (
                <p
                  className="m-3 rounded-xl bg-sage/10 px-3 py-2 text-sm text-sage-deep"
                  role="status"
                >
                  {notice}
                </p>
              ) : null}
              {trustLoadError ? (
                <p className="m-3 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900" role="alert">
                  {t("chat.trustLoadError")} {trustLoadError}
                </p>
              ) : null}
              {selectedConversation ? (
                <div className="flex min-h-0 flex-1 flex-col">
                  <div className="border-b border-sage/15 px-4 py-3">
                    <p className="flex items-center gap-1.5 font-medium text-sage-deep">
                      <span>
                        {selectedConversation.partner_name ??
                          (selectedConversation.partner_is_anonymous
                            ? t("chat.anonymousPartner")
                            : selectedConversation.status === "pending" &&
                                selectedConversation.initiated_by === user.id
                              ? t("chat.requestSentTo")
                              : t("chat.member"))}
                      </span>
                      {selectedTrust?.status === "trusted" ? <TrustedIcon label={t("chat.trustTrusted")} /> : null}
                    </p>
                    <p className="mt-1 text-xs text-sage-deep/65">
                      {t("chat.context")}:{" "}
                      {selectedConversation.context_title ??
                        t("chat.contextFallback")}
                    </p>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="rounded-full bg-sage/10 px-2.5 py-1 text-xs text-sage-deep">
                        {statusLabel(selectedConversation.status, t)}
                      </span>
                      <details className="relative">
                        <summary className="cursor-pointer rounded-full border border-sage/25 px-3 py-1 text-xs text-sage-deep hover:bg-sage/10">
                          {t("chat.actions")}
                        </summary>
                        <div className="absolute right-0 z-10 mt-1 flex min-w-48 flex-col items-stretch gap-2 rounded-2xl border border-sage/20 bg-white p-3 shadow-lg">
                          {selectedConversation.status === "active" && trustedContacts !== null ? (
                            selectedTrust?.status === "trusted" ? (
                              <>
                                <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs text-emerald-900">
                                  {t("chat.trustTrusted")}
                                </span>
                                <button type="button" disabled={isSavingTrust}
                                  onClick={() => void handleTrustAction("remove")}
                                  className="rounded-full border border-sage/25 px-3 py-1 text-xs text-sage-deep hover:bg-sage/10 disabled:opacity-60">
                                  {t("chat.trustRemove")}
                                </button>
                              </>
                            ) : selectedTrust?.status === "pending" && selectedTrust.requested_by === user.id ? (
                              <>
                                <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs text-amber-900">
                                  {t("chat.trustPending")}
                                </span>
                                <button type="button" disabled={isSavingTrust}
                                  onClick={() => void handleTrustAction("remove")}
                                  className="rounded-full border border-sage/25 px-3 py-1 text-xs text-sage-deep hover:bg-sage/10 disabled:opacity-60">
                                  {t("chat.trustCancel")}
                                </button>
                              </>
                            ) : !selectedTrust ? (
                              <button type="button" disabled={isSavingTrust}
                                onClick={() => void handleTrustAction("request")}
                                className="rounded-full border border-emerald-300 px-3 py-1 text-xs text-emerald-900 hover:bg-emerald-50 disabled:opacity-60">
                                {t("chat.trustRequest")}
                              </button>
                            ) : null
                          ) : null}
                          {isBlockedByMe ? (
                            <button
                              type="button"
                              onClick={() => void handleUnblock()}
                              className="rounded-full border border-sage/25 px-3 py-1 text-xs text-sage-deep hover:bg-sage/10"
                            >
                              {t("chat.unblock")}
                            </button>
                          ) : selectedConversation.status !== "blocked" ? (
                            <button
                              type="button"
                              onClick={() => void handleBlock()}
                              className="rounded-full border border-red-200 px-3 py-1 text-xs text-red-800 hover:bg-red-50"
                            >
                              {t("chat.block")}
                            </button>
                          ) : null}
                        </div>
                      </details>
                    </div>
                  </div>

                  {selectedConversation.status === "active" &&
                  selectedTrust?.status === "pending" &&
                  selectedTrust.requested_by !== user.id ? (
                    <div className="border-b border-sage/15 bg-emerald-50 px-4 py-3">
                      <p className="text-sm font-medium text-emerald-950">{t("chat.trustIncoming")}</p>
                      <p className="mt-1 text-xs leading-5 text-emerald-950">{t("chat.trustMeaning")}</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button type="button" disabled={isSavingTrust}
                          onClick={() => void handleTrustAction("accept")}
                          className="rounded-full bg-sage-deep px-4 py-2 text-xs font-medium text-cream disabled:opacity-60">
                          {t("chat.trustAccept")}
                        </button>
                        <button type="button" disabled={isSavingTrust}
                          onClick={() => void handleTrustAction("remove")}
                          className="rounded-full border border-sage/25 px-4 py-2 text-xs text-sage-deep disabled:opacity-60">
                          {t("chat.decline")}
                        </button>
                      </div>
                    </div>
                  ) : null}

                  {selectedConversation.status === "pending" &&
                  selectedConversation.initiated_by !== user.id ? (
                    <div className="border-b border-sage/15 bg-amber-50 px-4 py-3">
                      <p className="text-sm text-amber-950">
                        {t("chat.requestIntro")}
                      </p>
                      <div className="mt-3 flex gap-2">
                        <button
                          type="button"
                          onClick={() => void handleRequestResponse(true)}
                          className="rounded-full bg-sage-deep px-4 py-2 text-sm font-medium text-cream hover:bg-sage"
                        >
                          {t("chat.accept")}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleRequestResponse(false)}
                          className="rounded-full border border-sage/25 px-4 py-2 text-sm text-sage-deep hover:bg-white"
                        >
                          {t("chat.decline")}
                        </button>
                      </div>
                    </div>
                  ) : null}

                  <div className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-background/50 px-4 py-4">
                    {isLoading ? (
                      <p className="text-sm text-sage-deep/65">
                        {t("chat.loading")}
                      </p>
                    ) : messages.length === 0 ? (
                      <p className="text-sm text-sage-deep/65">
                        {t("chat.noMessages")}
                      </p>
                    ) : (
                      messages.map((message) => {
                        const ownMessage = message.sender_id === user.id;
                        return (
                          <article
                            key={message.id}
                            className={`max-w-[90%] rounded-2xl px-3 py-2 text-sm ${
                              ownMessage
                                ? "ml-auto bg-sage-deep text-cream"
                                : "bg-white text-sage-deep shadow-sm"
                            }`}
                          >
                            <p className="whitespace-pre-wrap break-words">
                              {displayChatEmoticons(message.content)}
                            </p>
                            <div className="mt-1 flex items-center justify-between gap-3 text-[11px] opacity-70">
                              <time dateTime={message.created_at}>
                              {new Intl.DateTimeFormat(
                                getLanguage(currentLanguage).htmlLang,
                                {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                },
                              ).format(new Date(message.created_at))}
                              </time>
                              {!ownMessage && canReport ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setReportingMessageId(message.id);
                                    setError(null);
                                  }}
                                  className="underline underline-offset-2"
                                >
                                  {t("chat.report")}
                                </button>
                              ) : null}
                            </div>
                          </article>
                        );
                      })
                    )}
                    <div ref={messagesEndRef} />
                  </div>

                  {reportingMessageId && canReport ? (
                    <form
                      onSubmit={handleReport}
                      className="border-t border-sage/15 bg-white p-3"
                    >
                      <label
                        htmlFor="chat-report-reason"
                        className="mb-1 block text-xs font-medium text-sage-deep"
                      >
                        {t("chat.reportReason")}
                      </label>
                      <select
                        id="chat-report-reason"
                        value={reportReason}
                        onChange={(event) =>
                          setReportReason(event.target.value as ReportReason)
                        }
                        className="w-full rounded-xl border border-sage/25 bg-white px-3 py-2 text-sm text-sage-deep"
                      >
                        {reportReasons.map((reason) => (
                          <option key={reason} value={reason}>
                            {t(`chat.reasons.${reason}`)}
                          </option>
                        ))}
                      </select>
                      <label
                        htmlFor="chat-report-details"
                        className="sr-only"
                      >
                        {t("chat.reportDetails")}
                      </label>
                      <textarea
                        id="chat-report-details"
                        maxLength={1000}
                        rows={2}
                        value={reportDetails}
                        onChange={(event) => setReportDetails(event.target.value)}
                        placeholder={t("chat.reportDetails")}
                        className="mt-2 w-full resize-y rounded-xl border border-sage/25 bg-white px-3 py-2 text-sm text-sage-deep"
                      />
                      <div className="mt-2 flex gap-2">
                        <button
                          type="submit"
                          className="rounded-full bg-sage-deep px-4 py-2 text-xs font-medium text-cream hover:bg-sage"
                        >
                          {t("chat.reportSubmit")}
                        </button>
                        <button
                          type="button"
                          onClick={() => setReportingMessageId(null)}
                          className="rounded-full border border-sage/25 px-4 py-2 text-xs text-sage-deep"
                        >
                          {t("chat.cancel")}
                        </button>
                      </div>
                    </form>
                  ) : null}

                  {selectedConversation.status === "active" &&
                  messagingEnabled &&
                  !isBlockedByMe ? (
                    <form
                      onSubmit={handleSendMessage}
                      className="flex items-end gap-2 border-t border-sage/15 bg-white p-3"
                    >
                      <label htmlFor="chat-message-draft" className="sr-only">
                        {t("chat.messagePlaceholder")}
                      </label>
                      <textarea
                        id="chat-message-draft"
                        required
                        maxLength={2000}
                        rows={2}
                        value={messageDraft}
                        onChange={(event) => setMessageDraft(event.target.value)}
                        placeholder={t("chat.messagePlaceholder")}
                        className="min-h-11 flex-1 resize-y rounded-xl border border-sage/25 bg-white px-3 py-2 text-sm text-sage-deep outline-none ring-sage/40 focus:ring-2"
                      />
                      <button
                        type="submit"
                        disabled={isSending || !messageDraft.trim()}
                        className={`rounded-full bg-sage-deep px-4 py-2 text-sm font-medium text-cream hover:bg-sage disabled:opacity-60 ${isSending ? "disabled:cursor-wait" : "disabled:cursor-default"}`}
                      >
                        {isSending ? "…" : t("chat.send")}
                      </button>
                    </form>
                  ) : null}
                </div>
              ) : (
                <div className="min-h-0 flex-1 overflow-y-auto">
                  <details className="border-b border-sage/15 px-4 py-3">
                    <summary className="cursor-pointer font-medium text-sage-deep">
                      {t("chat.settingsTitle")}
                    </summary>
                    <p className="mt-2 text-xs leading-5 text-sage-deep/75">
                      {t("chat.enableDescription")}
                    </p>
                    {!messagingEnabled ? (
                      <label className="mt-3 flex items-start gap-2 text-xs leading-5 text-sage-deep/80">
                        <input
                          type="checkbox"
                          checked={consentChecked}
                          onChange={(event) =>
                            setConsentChecked(event.target.checked)
                          }
                          className="mt-1 accent-sage-deep"
                        />
                        <span>{t("chat.consentLabel")}</span>
                      </label>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => void saveMessagingPreference()}
                      disabled={isSavingPreference}
                      className="mt-3 rounded-full border border-sage/25 px-4 py-2 text-xs font-medium text-sage-deep hover:bg-sage/10 disabled:cursor-wait disabled:opacity-60"
                    >
                      {isSavingPreference
                        ? t("chat.saving")
                        : messagingEnabled
                          ? t("chat.disable")
                          : t("chat.enable")}
                    </button>
                  </details>

                  <section className="px-3 py-3">
                    <h3 className="px-1 text-sm font-semibold text-sage-deep">
                      {t("chat.conversations")}
                    </h3>
                    {conversations.length === 0 ? (
                      <p className="px-1 py-4 text-sm text-sage-deep/65">
                        {t("chat.empty")}
                      </p>
                    ) : (
                      <ul className="mt-2 space-y-1">
                        {conversations.map((conversation) => {
                          const incomingRequest =
                            conversation.status === "pending" &&
                            conversation.initiated_by !== user.id;
                          const trust = trustedContacts?.find(
                            (contact) =>
                              [contact.participant_one_id, contact.participant_two_id].includes(conversation.partner_id) &&
                              [contact.participant_one_id, contact.participant_two_id].includes(user.id),
                          );
                          return (
                            <li key={conversation.conversation_id}>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedConversationId(
                                    conversation.conversation_id,
                                  );
                                  setIsBlockedByMe(false);
                                  setMessages([]);
                                  setMessageDraft("");
                                  setReportingMessageId(null);
                                  setReportDetails("");
                                  setNotice(null);
                                  setError(null);
                                }}
                                className="w-full rounded-2xl px-3 py-3 text-left transition-colors hover:bg-sage/10"
                              >
                                <span className="flex items-center justify-between gap-2">
                                  <span className="flex min-w-0 items-center gap-1.5 text-sm font-medium text-sage-deep">
                                    <span className="truncate">
                                      {conversation.partner_name ??
                                        (conversation.partner_is_anonymous
                                          ? t("chat.anonymousPartner")
                                          : incomingRequest
                                            ? t("chat.member")
                                            : t("chat.requestSentTo"))}
                                    </span>
                                    {trust?.status === "trusted" ? <TrustedIcon label={t("chat.trustTrusted")} /> : null}
                                  </span>
                                  {conversation.unread_count > 0 ? (
                                    <span className="rounded-full bg-sage-deep px-2 py-0.5 text-xs text-white">
                                      {conversation.unread_count}
                                    </span>
                                  ) : null}
                                </span>
                                <span className="mt-1 block truncate text-xs text-sage-deep/65">
                                  {conversation.context_title ??
                                    t("chat.contextFallback")}
                                  {" · "}
                                  {statusLabel(conversation.status, t)}
                                  {trust?.status === "trusted"
                                    ? ` · ${t("chat.trustTrusted")}`
                                    : trust?.status === "pending" && trust.requested_by !== user.id
                                      ? ` · ${t("chat.trustIncomingShort")}`
                                      : ""}
                                </span>
                                {conversation.last_message ? (
                                  <span className="mt-1 block truncate text-xs text-sage-deep/60">
                                    {displayChatEmoticons(conversation.last_message)}
                                  </span>
                                ) : null}
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </section>
                </div>
              )}
          </>
        </section>
      ) : null}

      <button
        type="button"
        onClick={() => {
          setIsOpen((current) => !current);
          setError(null);
        }}
        aria-expanded={isOpen}
        aria-label={t("chat.launcher")}
        className="relative flex h-14 items-center gap-2 rounded-full bg-sage-deep px-5 text-sm font-semibold text-cream shadow-lg transition-colors hover:bg-sage"
      >
        <span aria-hidden="true">✉</span>
        <span>{t("chat.launcher")}</span>
        {unreadCount > 0 ? (
          <span className="absolute -top-1 -right-1 flex h-6 min-w-6 items-center justify-center rounded-full bg-rose-700 px-1 text-xs text-white">
            {unreadCount}
          </span>
        ) : null}
      </button>
    </div>
  );
}
