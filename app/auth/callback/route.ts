import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { origin, searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/";
  const acceptChurchLeaderInvitation =
    searchParams.get("acceptChurchLeaderInvitation") === "1";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      if (acceptChurchLeaderInvitation) {
        const { data: acceptedCount, error: invitationError } = await supabase
          .rpc("accept_church_leader_invitation");
        const accepted = Number(acceptedCount);

        if (
          invitationError ||
          !Number.isFinite(accepted) ||
          accepted < 1
        ) {
          console.error(
            "Could not accept church leader invitation:",
            invitationError?.message ?? "No pending invitation was found.",
          );
          return NextResponse.json(
            {
              error:
                "Nie udało się aktywować zaproszenia lidera. Skontaktuj się z pastorem lub administracją ecclesia.app.",
            },
            { status: 500 },
          );
        }
      }

      const destination = new URL(next, origin);

      return NextResponse.redirect(
        destination.origin === origin ? destination : new URL("/", origin),
      );
    }
  }

  const loginUrl = new URL("/login", origin);
  loginUrl.searchParams.set("error", "Could not verify email");

  return NextResponse.redirect(loginUrl);
}
