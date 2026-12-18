"use client";

import { useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/context/LanguageContext";
import { createClient } from "@/lib/supabase/client";

function getErrorMessage(error: unknown) {
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }

  return "Unknown error";
}

export function DeleteAccountSection() {
  const { t } = useLanguage();
  const router = useRouter();
  const [acknowledged, setAcknowledged] = useState(false);
  const [pending, setPending] = useState(false);
  const [accountDeleted, setAccountDeleted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDeleteAccount() {
    if (
      !acknowledged ||
      pending ||
      !window.confirm(t("profilePage.deleteAccountConfirmation"))
    ) {
      return;
    }

    setPending(true);
    setError(null);

    try {
      const supabase = createClient();
      const { error: deleteError } = await supabase.rpc("delete_my_account");

      if (deleteError) {
        throw deleteError;
      }

      setAccountDeleted(true);
      const { error: signOutError } = await supabase.auth.signOut({
        scope: "local",
      });

      if (signOutError) {
        setError(
          `${t("profilePage.deleteAccountSessionError")} ${signOutError.message}`,
        );
        return;
      }

      router.replace("/");
    } catch (deleteError) {
      setError(
        `${t("profilePage.deleteAccountError")} ${getErrorMessage(deleteError)}`,
      );
      setPending(false);
    }
  }

  function handleAcknowledgementChange(
    event: ChangeEvent<HTMLInputElement>,
  ) {
    setAcknowledged(event.target.checked);
  }

  return (
    <section className="mt-10 border-t border-red-200 pt-8">
      <h2 className="font-serif text-2xl text-red-800">
        {t("profilePage.deleteAccountTitle")}
      </h2>
      <p className="mt-3 text-sm leading-6 text-sage-deep/80">
        {t("profilePage.deleteAccountDescription")}
      </p>
      <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm leading-6 text-amber-900">
        {t("profilePage.deleteAccountContentWarning")}
      </p>

      {error ? (
        <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800" role="alert">
          {error}
        </p>
      ) : null}

      {accountDeleted && error ? null : (
        <>
          <label className="mt-5 flex items-start gap-3 text-sm text-sage-deep">
            <input
              type="checkbox"
              checked={acknowledged}
              disabled={pending || accountDeleted}
              onChange={handleAcknowledgementChange}
              className="mt-1 size-4 accent-red-700"
            />
            <span>{t("profilePage.deleteAccountAcknowledgement")}</span>
          </label>
          <button
            type="button"
            disabled={!acknowledged || pending || accountDeleted}
            onClick={() => void handleDeleteAccount()}
            className="mt-4 rounded-xl bg-red-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {pending
              ? t("profilePage.deleteAccountPending")
              : t("profilePage.deleteAccountButton")}
          </button>
        </>
      )}
    </section>
  );
}
