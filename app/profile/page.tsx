import {
  ChurchMembershipManager,
  type ChurchMembership,
  type MembershipRequest,
} from "@/components/ChurchMembershipManager";
import { ProfileForm } from "@/components/ProfileForm";
import { getLanguage } from "@/lib/languages";
import { createClient } from "@/lib/supabase/server";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { Suspense } from "react";

export default function ProfilePage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12 sm:px-6">
      <Suspense
        fallback={
          <section className="w-full max-w-2xl rounded-3xl border border-sage/15 bg-card p-6 shadow-sm sm:p-8">
            <p className="text-sm text-sage-deep/70">Ładowanie profilu…</p>
          </section>
        }
      >
        <ProfileContent />
      </Suspense>
    </main>
  );
}

async function ProfileContent() {
  await io();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [
    { data: profile, error: profileError },
    { data: churches, error: churchesError },
    { data: memberships, error: membershipsError },
    { data: membershipRequests, error: membershipRequestsError },
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select(
        "first_name, last_name, city, bio, birth_date, baptism_date, wedding_date, allow_birthday_wishes, show_birthday_in_church, show_anniversaries_in_church, preferred_language",
      )
      .eq("id", user.id)
      .maybeSingle(),
    supabase.from("churches").select("id, name, city").order("name"),
    supabase
      .from("church_memberships")
      .select("id, user_id, church_id, status, is_primary, church_role, leader_role, role_in_church")
      .eq("user_id", user.id),
    supabase.rpc("get_church_membership_requests"),
  ]);

  const queryError = profileError ?? churchesError ?? membershipsError;

  if (queryError) {
    return (
      <section className="w-full max-w-2xl rounded-3xl border border-sage/15 bg-card p-6 shadow-sm sm:p-8">
        <h1 className="font-serif text-3xl text-sage-deep">Mój profil</h1>
        <p
          className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800"
          role="alert"
        >
          Nie udało się pobrać danych profilu: {queryError.message}
        </p>
      </section>
    );
  }

  return (
    <section className="w-full max-w-2xl rounded-3xl border border-sage/15 bg-card p-6 shadow-sm sm:p-8">
      <p className="text-sm font-medium tracking-wide text-sage uppercase">
        Twoje konto
      </p>
      <h1 className="mt-2 font-serif text-3xl text-sage-deep sm:text-4xl">
        Mój profil
      </h1>
      <p className="mt-2 text-sm text-sage-deep/70">{user.email}</p>
      <ProfileForm
        key={user.id}
        userId={user.id}
        initialProfile={{
          first_name: profile?.first_name ?? "",
          last_name: profile?.last_name ?? "",
          city: profile?.city ?? "",
          bio: profile?.bio ?? "",
          birth_date: profile?.birth_date ?? "",
          baptism_date: profile?.baptism_date ?? "",
          wedding_date: profile?.wedding_date ?? "",
          allow_birthday_wishes: profile?.allow_birthday_wishes ?? false,
          show_birthday_in_church: profile?.show_birthday_in_church ?? false,
          show_anniversaries_in_church:
            profile?.show_anniversaries_in_church ?? false,
          preferred_language: getLanguage(profile?.preferred_language).code,
        }}
      />
      <ChurchMembershipManager
        userId={user.id}
        churches={churches ?? []}
        initialMemberships={(memberships ?? []) as ChurchMembership[]}
        initialRequests={(membershipRequests ?? []) as MembershipRequest[]}
        requestError={membershipRequestsError?.message ?? null}
      />
    </section>
  );
}
