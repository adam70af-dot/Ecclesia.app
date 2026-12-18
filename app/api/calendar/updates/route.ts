import { loadCalendarData } from "@/lib/calendarData";
import { io } from "next/cache";

export async function GET() {
  await io();
  try {
    const { events } = await loadCalendarData();
    return Response.json({ events }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Failed to refresh calendar.", error);
    return Response.json(
      { error: "calendar_refresh_failed" },
      { status: 500, headers: { "Cache-Control": "private, no-store" } },
    );
  }
}
