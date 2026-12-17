"use client";

import { ProfileForm, type ProfileFormValues } from "@/components/ProfileForm";
import { useLanguage } from "@/context/LanguageContext";
import type { LanguageCode } from "@/lib/languages";
import { createPortal } from "react-dom";
import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
const getSnapshot = () => true;
const getServerSnapshot = () => false;

type ProfileCompletionModalProps = {
  userId: string;
  preferredLanguage: LanguageCode;
  onClose: () => void;
  onSaved: (profile: ProfileFormValues) => void;
};

export function ProfileCompletionModal({
  userId,
  preferredLanguage,
  onClose,
  onSaved,
}: ProfileCompletionModalProps) {
  const { t } = useLanguage();
  const mounted = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  const initialProfile: ProfileFormValues = {
    first_name: "",
    last_name: "",
    city: "",
    bio: "",
    birth_date: "",
    baptism_date: "",
    wedding_date: "",
    allow_birthday_wishes: false,
    show_birthday_in_church: false,
    show_anniversaries_in_church: false,
    preferred_language: preferredLanguage,
  };

  if (!mounted) {
    return null;
  }

  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-slate-950/45 p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-completion-title"
        className="my-auto max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-sage/15 bg-cream p-5 shadow-xl sm:p-8"
      >
        <div className="flex items-start justify-between gap-4">
          <h2
            id="profile-completion-title"
            className="font-serif text-3xl text-sage-deep"
          >
            {t("auth.profile")}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("common.close")}
            className="rounded-full border border-sage/25 px-3 py-1 text-xl leading-7 text-sage-deep hover:bg-white"
          >
            ×
          </button>
        </div>
        <ProfileForm
          key={userId}
          userId={userId}
          initialProfile={initialProfile}
          requireFirstName
          onSaved={onSaved}
        />
      </section>
    </div>,
    document.body,
  );
}
