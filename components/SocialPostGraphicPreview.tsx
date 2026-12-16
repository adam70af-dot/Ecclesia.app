import { formatEventDateTime } from "@/lib/formatEventDateTime";

type GraphicPost = {
  suggested_image_text: string;
  source_content: string;
  facebook_content: string;
  source_type: string;
  source_title: string;
  source_date: string | null;
};

type SocialPostGraphicPreviewProps = {
  post: GraphicPost;
  churchName: string;
};

export function SocialPostGraphicPreview({
  post,
  churchName,
}: SocialPostGraphicPreviewProps) {
  const graphicText =
    post.suggested_image_text || post.source_content || post.facebook_content;
  const visibleGraphicText =
    graphicText.length > 180
      ? `${graphicText.slice(0, 177).trimEnd()}...`
      : graphicText;
  const verseReference =
    post.source_type === "verse" ? post.source_title.trim() : "";

  return (
    <article className="overflow-hidden rounded-3xl border border-emerald-900/10 bg-gradient-to-br from-emerald-950 via-emerald-900 to-amber-800 p-6 text-white shadow-sm sm:p-8">
      <p className="text-xs font-semibold tracking-[0.2em] text-amber-200 uppercase">
        {churchName}
      </p>
      <p className="mt-6 max-w-2xl whitespace-pre-wrap font-serif text-3xl leading-tight sm:text-4xl">
        “{visibleGraphicText}”
      </p>
      {verseReference ? (
        <p className="mt-4 font-sans text-sm font-semibold text-amber-200">
          — {verseReference}
        </p>
      ) : null}
      {post.source_date ? (
        <p className="mt-3 text-sm text-emerald-50/85">
          📅 {formatEventDateTime(post.source_date)}
        </p>
      ) : null}
      <p className="mt-8 text-xs font-medium tracking-widest text-amber-200 uppercase">
        Szablon graficzny • podgląd
      </p>
    </article>
  );
}
