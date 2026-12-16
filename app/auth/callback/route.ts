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
        return NextResponse.json(
          { error: "Zaproszenia liderów są tymczasowo niedostępne. Skontaktuj się z administracją." },
          { status: 503 },
        );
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
