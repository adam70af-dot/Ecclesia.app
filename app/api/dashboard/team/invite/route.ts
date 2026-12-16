import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    { error: "Zapraszanie liderów e-mailem jest tymczasowo niedostępne." },
    { status: 503 },
  );
}
