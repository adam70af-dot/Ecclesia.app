import "server-only";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { NextResponse } from "next/server";

const leaderRoles = ["media", "events", "community"] as const;
type LeaderRole = (typeof leaderRoles)[number];

export async function POST(request: Request) {
  const requestOrigin = new URL(request.url).origin;
  const requestHeaderOrigin = request.headers.get("origin");

  if (requestHeaderOrigin && requestHeaderOrigin !== requestOrigin) {
    return NextResponse.json(
      { error: "Żądanie pochodzi z niedozwolonej witryny." },
      { status: 403 },
    );
  }

  const publicEnv = getSupabasePublicEnv();
  const adminKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY;

  if (!publicEnv || !adminKey) {
    return NextResponse.json(
      {
        error:
          "Zaproszenia e-mailowe wymagają konfiguracji serwerowego klucza administracyjnego Supabase.",
      },
      { status: 503 },
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: "Zaloguj się, aby zaprosić lidera." },
      { status: 401 },
    );
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Nieprawidłowa treść żądania." },
      { status: 400 },
    );
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { error: "Nieprawidłowa treść żądania." },
      { status: 400 },
    );
  }

  const payload = body as {
    churchId?: unknown;
    email?: unknown;
    leaderRole?: unknown;
  };
  const churchId =
    typeof payload.churchId === "string" ? payload.churchId : "";
  const email =
    typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
  const leaderRole = payload.leaderRole;

  if (
    !churchId ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    typeof leaderRole !== "string" ||
    !leaderRoles.includes(leaderRole as LeaderRole)
  ) {
    return NextResponse.json(
      { error: "Podaj prawidłowy e-mail, kościół i rolę lidera." },
      { status: 400 },
    );
  }

  const { data: invitationId, error: reservationError } = await supabase.rpc(
    "reserve_church_leader_invitation",
    {
      target_church_id: churchId,
      target_email: email,
      target_leader_role: leaderRole,
    },
  );

  if (reservationError || typeof invitationId !== "string") {
    const message =
      reservationError?.message ??
      "Nie udało się zarezerwować stanowiska lidera.";
    const status = message.toLowerCase().includes("maximum") ? 409 : 400;

    return NextResponse.json({ error: message }, { status });
  }

  const adminClient = createSupabaseClient(publicEnv.url, adminKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
  const callbackUrl = new URL("/auth/callback", requestOrigin);
  callbackUrl.searchParams.set("next", "/dashboard/team");
  callbackUrl.searchParams.set("acceptChurchLeaderInvitation", "1");

  const { data: invitation, error: invitationError } =
    await adminClient.auth.admin.inviteUserByEmail(email, {
      data: { church_id: churchId },
      redirectTo: callbackUrl.toString(),
    });

  if (invitationError || !invitation.user) {
    const cleanupResult = await adminClient
      .from("church_leader_invitations")
      .update({ status: "failed" })
      .eq("id", invitationId)
      .eq("status", "reserved");

    if (cleanupResult.error) {
      console.error(
        "Failed to release a church leader invitation reservation:",
        cleanupResult.error.message,
      );
    }

    return NextResponse.json(
      {
        error:
          invitationError?.message ??
          "Supabase nie zwrócił konta dla wysłanego zaproszenia.",
      },
      { status: 502 },
    );
  }

  const { data: updatedInvitation, error: updateError } = await adminClient
    .from("church_leader_invitations")
    .update({
      status: "sent",
      auth_user_id: invitation.user.id,
    })
    .eq("id", invitationId)
    .eq("status", "reserved")
    .select("id")
    .maybeSingle();

  if (updateError || !updatedInvitation) {
    console.error(
      "Failed to attach a sent church leader invitation to its auth user:",
      updateError?.message ?? "Invitation reservation was not found.",
    );

    const cleanupResult = await adminClient
      .from("church_leader_invitations")
      .update({ status: "failed" })
      .eq("id", invitationId)
      .eq("status", "reserved");

    if (cleanupResult.error) {
      console.error(
        "Failed to release a church leader invitation reservation:",
        cleanupResult.error.message,
      );
    }

    return NextResponse.json(
      {
        error:
          "Wiadomość została wysłana, ale nie udało się zapisać zaproszenia. Skontaktuj się z administracją.",
      },
      { status: 500 },
    );
  }

  return NextResponse.json({
    message:
      "Zaproszenie zostało wysłane. Zarezerwowane stanowisko zostanie aktywowane po przyjęciu zaproszenia.",
  });
}
