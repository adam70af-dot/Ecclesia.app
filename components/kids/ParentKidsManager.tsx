"use client";

import { useState, type FormEvent } from "react";
import { useLanguage } from "@/context/LanguageContext";
import type { Database } from "@/lib/database.types";
import { createClient } from "@/lib/supabase/client";

type KidProfile = Database["public"]["Tables"]["kids_profiles"]["Row"];

type ParentKidsManagerProps = {
  parentId: string;
  profiles: KidProfile[];
  selectedProfileId: string | null;
  onSelect: (profileId: string | null) => void;
  onProfilesChange: (profiles: KidProfile[]) => void;
  onPendingChange: (pending: boolean) => void;
};

export function ParentKidsManager({
  parentId,
  profiles,
  selectedProfileId,
  onSelect,
  onProfilesChange,
  onPendingChange,
}: ParentKidsManagerProps) {
  const { t } = useLanguage();
  const [displayName, setDisplayName] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function addProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    onPendingChange(true);
    setPending(true);

    try {
      const supabase = createClient();
      const { data, error: insertError } = await supabase
        .from("kids_profiles")
        .insert({ parent_id: parentId, display_name: displayName.trim() })
        .select("*")
        .single();

      if (insertError) {
        throw insertError;
      }

      onProfilesChange([...profiles, data]);
      onSelect(data.id);
      setDisplayName("");
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : t("kids.profileSaveError"),
      );
    } finally {
      setPending(false);
      onPendingChange(false);
    }
  }

  async function removeProfile(profile: KidProfile) {
    if (!window.confirm(`${t("kids.removeConfirm")} ${profile.display_name}?`)) {
      return;
    }

    setError(null);
    onPendingChange(true);
    setPending(true);

    try {
      const supabase = createClient();
      const { error: deleteError } = await supabase
        .from("kids_profiles")
        .delete()
        .eq("id", profile.id)
        .eq("parent_id", parentId);

      if (deleteError) {
        throw deleteError;
      }

      const nextProfiles = profiles.filter((item) => item.id !== profile.id);
      onProfilesChange(nextProfiles);

      if (selectedProfileId === profile.id) {
        onSelect(nextProfiles[0]?.id ?? null);
      }
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : t("kids.profileDeleteError"),
      );
    } finally {
      setPending(false);
      onPendingChange(false);
    }
  }

  return (
    <section className="rounded-3xl border border-sage/15 bg-card p-5 shadow-sm sm:p-6">
      <h2 className="font-serif text-2xl text-sage-deep">
        {t("kids.profilesTitle")}
      </h2>
      <p className="mt-2 text-sm text-sage-deep/70">
        {t("kids.parentNotice")}
      </p>

      {profiles.length > 0 ? (
        <ul className="mt-4 flex flex-wrap gap-2">
          {profiles.map((profile) => (
            <li
              key={profile.id}
              className="flex items-center gap-1 rounded-full border border-sage/20 bg-white p-1"
            >
              <button
                type="button"
                aria-pressed={selectedProfileId === profile.id}
                className={`rounded-full px-4 py-2 text-sm font-medium ${
                  selectedProfileId === profile.id
                    ? "bg-sage text-white"
                    : "text-sage-deep hover:bg-sage/10"
                }`}
                onClick={() => onSelect(profile.id)}
              >
                {profile.display_name}
              </button>
              <button
                type="button"
                aria-label={`${t("kids.removeProfile")} ${profile.display_name}`}
                className="rounded-full px-3 py-2 text-sm text-red-700 hover:bg-red-50 disabled:opacity-50"
                disabled={pending}
                onClick={() => void removeProfile(profile)}
              >
                {t("kids.removeProfile")}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-sm text-sage-deep/70">
          {t("kids.noProfiles")}
        </p>
      )}

      <form
        className="mt-5 flex flex-col gap-3 sm:flex-row"
        onSubmit={(event) => void addProfile(event)}
      >
        <label className="sr-only" htmlFor="kids-display-name">
          {t("kids.childName")}
        </label>
        <input
          id="kids-display-name"
          className="min-w-0 flex-1 rounded-xl border border-sage/25 bg-white px-4 py-3 text-sage-deep outline-none focus:border-sage"
          maxLength={80}
          required
          value={displayName}
          onChange={(event) => setDisplayName(event.target.value)}
          placeholder={t("kids.childName")}
        />
        <button
          type="submit"
          className="rounded-xl bg-sage px-5 py-3 font-semibold text-white hover:bg-sage-deep disabled:cursor-not-allowed disabled:opacity-50"
          disabled={pending || !displayName.trim()}
        >
          {pending ? t("kids.saving") : t("kids.addProfile")}
        </button>
      </form>

      {error ? (
        <p className="mt-3 text-sm text-red-700" role="alert">
          {error}
        </p>
      ) : null}
    </section>
  );
}
