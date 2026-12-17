import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/database.types";
import { mediaRoles } from "@/lib/churchRoles";
import { NextResponse } from "next/server";

const sourceTypes = ["event", "verse", "announcement"] as const;
type SourceType = (typeof sourceTypes)[number];
type SocialMediaPostInsert =
  Database["public"]["Tables"]["social_media_posts"]["Insert"];
type SocialMediaPostRow =
  Database["public"]["Tables"]["social_media_posts"]["Row"];
type EventPostDetails = {
  startDate: string | null;
  city: string | null;
  location: string | null;
};

type GeneratePostBody = {
  churchId?: unknown;
  title?: unknown;
  announcementTitle?: unknown;
  selectedEventTitle?: unknown;
  description?: unknown;
  sourceType?: unknown;
  announcementText?: unknown;
  eventDescription?: unknown;
  selectedEventId?: unknown;
  sourceEventId?: unknown;
};

function isRecord(value: unknown): value is GeneratePostBody {
  return typeof value === "object" && value !== null;
}

function getMissingColumn(error: {
  code?: string;
  message?: string;
  details?: string;
}): string | null {
  const message = `${error.message ?? ""} ${error.details ?? ""}`;
  const postgrestMatch = message.match(/the ['"]([^'"]+)['"] column/i);
  const postgresMatch = message.match(
    /column\s+(?:[\w.]+\.)?([a-z_][\w]*)\s+does not exist/i,
  );
  const isMissingColumn =
    error.code === "42703" ||
    error.code === "PGRST204" ||
    /column .* does not exist|could not find the .* column/i.test(message);

  if (!isMissingColumn) {
    return null;
  }

  return postgrestMatch?.[1] ?? postgresMatch?.[1] ?? "";
}

function removeMissingOptionalPostColumn(
  payload: SocialMediaPostInsert,
  column: string,
) {
  switch (column) {
    case "church_id":
      delete payload.church_id;
      return true;
    case "created_by":
      delete payload.created_by;
      return true;
    case "event_id":
      delete payload.event_id;
      return true;
    case "facebook_content":
      delete payload.facebook_content;
      return true;
    case "hashtags":
      delete payload.hashtags;
      return true;
    case "image_url":
      delete payload.image_url;
      return true;
    case "instagram_content":
      delete payload.instagram_content;
      return true;
    case "post_type":
      delete payload.post_type;
      return true;
    case "published_at":
      delete payload.published_at;
      return true;
    case "source_content":
      delete payload.source_content;
      return true;
    case "source_date":
      delete payload.source_date;
      return true;
    case "source_event_id":
      delete payload.source_event_id;
      return true;
    case "source_title":
      delete payload.source_title;
      return true;
    case "source_type":
      delete payload.source_type;
      return true;
    case "status":
      delete payload.status;
      return true;
    case "suggested_image_text":
      delete payload.suggested_image_text;
      return true;
    case "title":
      delete payload.title;
      return true;
    default:
      return false;
  }
}

function makeHashtag(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]/g, "");
}

function formatEventDateForPost(dateString: string | null) {
  if (!dateString) {
    return null;
  }

  const date = new Date(dateString);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  const formattedDate = new Intl.DateTimeFormat("pl-PL", {
    timeZone: "Europe/Warsaw",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
  const formattedTime = new Intl.DateTimeFormat("pl-PL", {
    timeZone: "Europe/Warsaw",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);

  return `${formattedDate} o godz. ${formattedTime}`;
}

function buildHashtags(
  title: string,
  description: string,
  sourceType: SourceType,
  city: string | null,
) {
  const sourceTag = {
    event: "#WydarzeniaKościelne",
    verse: "#SłowoBoże",
    announcement: "#ŻycieWspólnoty",
  }[sourceType];
  const baseTags = [
    "#Kościół",
    "#Wspólnota",
    "#Wiara",
    "#Nadzieja",
    "#Modlitwa",
    "#BógJestDobry",
    sourceTag,
    city ? `#${makeHashtag(city)}` : "#Polska",
  ];
  const topicTags = `${title} ${description}`
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word.length >= 5)
    .slice(0, 4)
    .map((word) => `#${makeHashtag(word)}`)
    .filter((tag) => tag.length > 1);
  const fallbackTags = [
    "#RazemWBogu",
    "#DobraNowina",
    "#WspólnaDroga",
    "#KościółLokalny",
  ];
  const hashtags = [...new Set([...baseTags, ...topicTags])].slice(0, 12);

  for (const tag of fallbackTags) {
    if (hashtags.length >= 8) {
      break;
    }

    if (!hashtags.includes(tag)) {
      hashtags.push(tag);
    }
  }

  return hashtags;
}

function generateContent(
  title: string,
  description: string,
  sourceType: SourceType,
  churchName: string,
  city: string | null,
  eventDetails?: EventPostDetails,
) {
  const questions: Record<SourceType, string> = {
    event: "Na co najbardziej czekasz i kogo zaprosisz ze sobą?",
    verse: "Które słowo z tego wersetu przemawia dziś do Ciebie?",
    announcement: "Komu możesz przekazać tę wiadomość?",
  };
  const openingEmoji: Record<SourceType, string> = {
    event: "📅",
    verse: "📖",
    announcement: "✨",
  };
  const eventDate = formatEventDateForPost(eventDetails?.startDate ?? null);
  const eventCity = eventDetails?.city || city;
  const location = [
    churchName,
    eventCity,
    eventDetails?.location,
  ]
    .filter(Boolean)
    .join(" · ");
  const eventDateLine = eventDate ? `\n\n🗓️ ${eventDate}` : "";
  const content_fb = `${openingEmoji[sourceType]} ${title}\n\n${description}${eventDateLine}\n\n📍 ${location}\n\n${questions[sourceType]}`;
  const excerpt =
    description.length > 220
      ? `${description.slice(0, 217).trimEnd()}…`
      : description;
  const content_ig = `${openingEmoji[sourceType]} ${title}\n\n${excerpt}${eventDateLine}`;
  const hashtags = buildHashtags(title, description, sourceType, eventCity);
  const suggested_image_text =
    sourceType === "verse"
      ? description.length > 160
        ? `${description.slice(0, 157).trimEnd()}…`
        : description
      : eventDate
        ? `${title.slice(0, Math.max(1, 159 - eventDate.length)).trimEnd()}\n${eventDate}`
        : title.length > 90
          ? `${title.slice(0, 87).trimEnd()}…`
          : title;

  return { content_fb, content_ig, hashtags, suggested_image_text };
}

export async function POST(request: Request) {
  const requestOrigin = new URL(request.url).origin;
  const requestHeaderOrigin = request.headers.get("origin");

  if (requestHeaderOrigin && requestHeaderOrigin !== requestOrigin) {
    return NextResponse.json(
      { error: "Żądanie pochodzi z niedozwolonej witryny." },
      { status: 403 },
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

  if (!isRecord(body)) {
    return NextResponse.json(
      { error: "Nieprawidłowa treść żądania." },
      { status: 400 },
    );
  }

  const churchId =
    typeof body.churchId === "string" ? body.churchId.trim() : "";
  const requestedTitle =
    typeof body.title === "string" ? body.title.trim() : "";
  const announcementTitle =
    typeof body.announcementTitle === "string"
      ? body.announcementTitle.trim()
      : "";
  const selectedEventTitle =
    typeof body.selectedEventTitle === "string"
      ? body.selectedEventTitle.trim()
      : "";
  const title =
    requestedTitle ||
    announcementTitle ||
    selectedEventTitle ||
    "Szkic posta AI";
  const description =
    typeof body.description === "string" ? body.description.trim() : "";
  const announcementText =
    typeof body.announcementText === "string"
      ? body.announcementText.trim()
      : "";
  const eventDescription =
    typeof body.eventDescription === "string" ? body.eventDescription.trim() : "";
  const sourceContent =
    announcementText || eventDescription || description || "";
  const requestedSourceType =
    typeof body.sourceType === "string" ? body.sourceType.trim() : "";
  const sourceType = requestedSourceType || "announcement";
  const selectedEventId =
    (typeof body.selectedEventId === "string"
      ? body.selectedEventId.trim()
      : "") ||
    (typeof body.sourceEventId === "string" ? body.sourceEventId.trim() : "");

  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      churchId,
    ) ||
    title.length === 0 ||
    title.length > 160 ||
    sourceContent.length === 0 ||
    sourceContent.length > 3000 ||
    !sourceTypes.includes(sourceType as SourceType) ||
    selectedEventId.length > 160 ||
    (sourceType === "event" && !selectedEventId)
  ) {
    return NextResponse.json(
      {
        error:
          "Podaj kościół, tytuł, opis i prawidłowy typ źródła. Tytuł może mieć do 160 znaków, a opis do 3000 znaków.",
      },
      { status: 400 },
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) {
    return NextResponse.json(
      { error: `Nie udało się potwierdzić sesji: ${authError.message}` },
      { status: 401 },
    );
  }

  if (!user) {
    return NextResponse.json(
      { error: "Zaloguj się, aby wygenerować post." },
      { status: 401 },
    );
  }

  const { data: membership, error: membershipError } = await supabase
    .from("church_memberships")
    .select("church_id")
    .eq("user_id", user.id)
    .eq("church_id", churchId)
    .eq("status", "approved")
    .in("church_role", [...mediaRoles])
    .maybeSingle();

  if (membershipError) {
    return NextResponse.json(
      { error: `Nie udało się sprawdzić uprawnień: ${membershipError.message}` },
      { status: 500 },
    );
  }

  if (!membership) {
    return NextResponse.json(
      { error: "Brak uprawnień do generowania postów dla tego kościoła." },
      { status: 403 },
    );
  }

  let selectedEvent: {
    title: string;
    description: string | null;
    event_date: string;
    start_date: string;
    starts_at: string;
    city: string | null;
    address: string | null;
    location: string | null;
  } | null = null;

  if (sourceType === "event") {
    const { data, error: eventError } = await supabase
      .from("events")
      .select("title, description, event_date, city, address")
      .eq("id", selectedEventId)
      .eq("church_id", churchId)
      .maybeSingle();

    if (eventError) {
      return NextResponse.json(
        { error: `Nie udało się pobrać wydarzenia: ${eventError.message}` },
        { status: 500 },
      );
    }

    if (!data) {
      return NextResponse.json(
        { error: "Nie znaleziono wybranego wydarzenia dla tego kościoła." },
        { status: 404 },
      );
    }

    selectedEvent = {
      ...data,
      start_date: data.event_date,
      starts_at: data.event_date,
      location: data.address,
    };
  }

  const { data: church, error: churchError } = await supabase
    .from("churches")
    .select("name, city")
    .eq("id", churchId)
    .maybeSingle();

  if (churchError) {
    return NextResponse.json(
      { error: `Nie udało się pobrać danych kościoła: ${churchError.message}` },
      { status: 500 },
    );
  }

  if (!church) {
    return NextResponse.json(
      { error: "Nie znaleziono wskazanego kościoła." },
      { status: 404 },
    );
  }

  const postTitle = selectedEvent?.title.trim() || title;
  const postContent = selectedEvent
    ? selectedEvent.description?.trim() ||
      `Zapraszamy na wydarzenie „${selectedEvent.title}”.`
    : sourceContent;
  const eventDate = selectedEvent
    ? selectedEvent.start_date ||
      selectedEvent.starts_at ||
      selectedEvent.event_date
    : null;
  const generated = generateContent(
    postTitle,
    postContent,
    sourceType as SourceType,
    church.name,
    selectedEvent?.city || church.city,
    selectedEvent
      ? {
          startDate: eventDate,
          city: selectedEvent.city,
          location: selectedEvent.location,
        }
      : undefined,
  );
  const sourceDate =
    eventDate ??
    (sourceType === "announcement" && !selectedEventId
      ? new Date().toISOString()
      : null);
  let post: SocialMediaPostRow | null = null;

  try {
    const payload: SocialMediaPostInsert = {
      church_id: churchId,
      created_by: user.id,
      title:
        postTitle ||
        announcementTitle ||
        selectedEventTitle ||
        "Szkic posta AI",
      source_type: sourceType || "announcement",
      source_title: postTitle,
      source_content: postContent,
      source_event_id: selectedEventId || null,
      event_id: selectedEventId || null,
      source_date: sourceDate,
      facebook_content: generated.content_fb,
      instagram_content: generated.content_ig,
      content_fb: generated.content_fb,
      content_ig: generated.content_ig,
      hashtags: generated.hashtags.join(" "),
      suggested_image_text: generated.suggested_image_text,
      status: "draft",
    };
    const sourceMetadataColumns = new Set([
      "source_title",
      "source_content",
      "source_event_id",
      "source_date",
    ]);

    for (let attempt = 0; attempt <= Object.keys(payload).length; attempt += 1) {
      const { data, error: insertError } = await supabase
        .from("social_media_posts")
        .insert(payload)
        .select("*")
        .single();

      if (!insertError) {
        post = data;
        break;
      }

      const missingColumn = getMissingColumn(insertError);

      if (missingColumn === null) {
        throw new Error(insertError.message);
      }

      if (!missingColumn || sourceMetadataColumns.has(missingColumn)) {
        const fallbackPayload: SocialMediaPostInsert = {
          church_id: churchId,
          source_type: sourceType,
          source_title: postTitle,
          source_content: postContent,
          facebook_content: generated.content_fb,
          instagram_content: generated.content_ig,
          content_fb: generated.content_fb,
          content_ig: generated.content_ig,
          status: "draft",
        };
        const fallbackColumns = new Set([
          "church_id",
          "status",
          "content_fb",
          "content_ig",
        ]);

        if (missingColumn === "source_title") {
          delete fallbackPayload.source_title;
        }

        if (missingColumn === "source_content") {
          delete fallbackPayload.source_content;
        }

        for (
          let fallbackAttempt = 0;
          fallbackAttempt <= Object.keys(fallbackPayload).length;
          fallbackAttempt += 1
        ) {
          const { data: fallbackData, error: fallbackError } = await supabase
            .from("social_media_posts")
            .insert(fallbackPayload)
            .select("*")
            .single();

          if (!fallbackError) {
            post = {
              ...fallbackData,
              source_type: sourceType,
              source_title: title,
              source_content: sourceContent,
              source_event_id: selectedEventId || null,
              source_date: sourceDate,
              facebook_content: generated.content_fb,
              instagram_content: generated.content_ig,
              content_fb: generated.content_fb,
              content_ig: generated.content_ig,
              hashtags: generated.hashtags.join(" "),
              suggested_image_text: generated.suggested_image_text,
              status: "draft",
            };
            break;
          }

          const missingFallbackColumn = getMissingColumn(fallbackError);

          if (
            missingFallbackColumn &&
            !fallbackColumns.has(missingFallbackColumn) &&
            removeMissingOptionalPostColumn(
              fallbackPayload,
              missingFallbackColumn,
            )
          ) {
            continue;
          }

          throw new Error(fallbackError.message);
        }

        if (!post) {
          throw new Error("Nie udało się zapisać szkicu w formacie podstawowym.");
        }

        break;
      }

      if (removeMissingOptionalPostColumn(payload, missingColumn)) {
        continue;
      }

      throw new Error(insertError.message);
    }

    if (!post) {
      throw new Error("Nie udało się zapisać szkicu w obsługiwanym formacie.");
    }
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Nieznany błąd zapisu szkicu.";
    return NextResponse.json(
      { error: `Nie udało się zapisać szkicu: ${message}` },
      { status: 500 },
    );
  }

  return NextResponse.json(
    { ...generated, post },
    { status: 201 },
  );
}
