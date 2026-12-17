import { createClient } from "@/lib/supabase/server";
import { TERMS_VERSION } from "@/lib/terms";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { origin, searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/";
  const acceptChurchLeaderInvitation =
    searchParams.get("acceptChurchLeaderInvitation") === "1";

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      const user = data.session?.user;
      const acceptedTermsAt = user?.user_metadata.accepted_terms_at;
      const termsVersion = user?.user_metadata.terms_version;

      if (
        user &&
        typeof acceptedTermsAt === "string" &&
        termsVersion === TERMS_VERSION
      ) {
        const { error: profileError } = await supabase.from("profiles").upsert(
          {
            id: user.id,
            accepted_terms_at: acceptedTermsAt,
            terms_version: termsVersion,
            ...(typeof user.user_metadata.preferred_language === "string"
              ? { preferred_language: user.user_metadata.preferred_language }
              : {}),
          },
          { onConflict: "id" },
        );

        if (profileError) {
          return NextResponse.json(
            { error: "Nie udało się zapisać akceptacji Regulaminu w profilu." },
            { status: 500 },
          );
        }
      }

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
