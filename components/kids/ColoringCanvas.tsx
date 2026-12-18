"use client";

import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import type { Database } from "@/lib/database.types";
import { createClient } from "@/lib/supabase/client";

type ColoringPage = Database["public"]["Tables"]["coloring_pages"]["Row"];
type KidProfile = Database["public"]["Tables"]["kids_profiles"]["Row"];
type Artwork = Database["public"]["Tables"]["kids_artworks"]["Row"];

type ColoringCanvasProps = {
  parentId: string | null;
  profile: KidProfile | null;
  page: ColoringPage | null;
  artworkData: string | null;
  onSaved: (artwork: Artwork) => void;
};

const CANVAS_WIDTH = 794;
const CANVAS_HEIGHT = 1123;
const MAX_REGION_SIZE = Math.floor(CANVAS_WIDTH * CANVAS_HEIGHT * 0.4);
const OUTLINE_PIXEL_THRESHOLD = 230;
const STANDARD_COLORS = [
  "#facc15",
  "#f97316",
  "#ef4444",
  "#ec4899",
  "#8b5cf6",
  "#86efac",
  "#15803d",
  "#7dd3fc",
  "#1d4ed8",
  "#8b5e3c",
  "#6b7280",
  "#111827",
];
const BRUSH_SIZES = { small: 4, medium: 12, large: 28 } as const;
type PaintingTool = "fill" | "brush" | "eraser";
type BrushSize = keyof typeof BRUSH_SIZES;
type CanvasPoint = { x: number; y: number };

export function ColoringCanvas({
  parentId,
  profile,
  page,
  artworkData,
  onSaved,
}: ColoringCanvasProps) {
  const { t } = useLanguage();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const originalImageData = useRef<ImageData | null>(null);
  const translateRef = useRef(t);
  const [color, setColor] = useState(
    page?.suggested_colors[0] ?? STANDARD_COLORS[0],
  );
  const [tool, setTool] = useState<PaintingTool>(
    page?.difficulty === "hard" ? "brush" : "fill",
  );
  const [brushSize, setBrushSize] = useState<BrushSize>("medium");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [hasStartedColoring, setHasStartedColoring] = useState(false);
  const [showPublishForm, setShowPublishForm] = useState(false);
  const [publicChildName, setPublicChildName] = useState("");
  const [publicChildAge, setPublicChildAge] = useState("");
  const [parentConsent, setParentConsent] = useState(false);
  const publishDisabled =
    !parentId || !profile || !page || !hasStartedColoring || pending;
  const isDrawing = useRef(false);
  const lastPoint = useRef<CanvasPoint | null>(null);

  useEffect(() => {
    translateRef.current = t;
  }, [t]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d", { willReadFrequently: true });

    if (!canvas || !context || !page) {
      if (context) {
        context.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      }
      return;
    }

    originalImageData.current = null;
    let active = true;
    const image = new Image();
    image.onload = () => {
      if (!active) {
        return;
      }

      context.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      context.drawImage(image, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      originalImageData.current = context.getImageData(
        0,
        0,
        CANVAS_WIDTH,
        CANVAS_HEIGHT,
      );

      if (!artworkData) {
        return;
      }

      const artwork = new Image();
      artwork.onload = () => {
        if (active) {
          context.drawImage(artwork, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
          setHasStartedColoring(true);
        }
      };
      artwork.onerror = () => {
        if (active) {
        setError(translateRef.current("kids.templateLoadError"));
        }
      };
      artwork.src = artworkData;
    };
    image.onerror = () => {
      if (active) {
        setError(translateRef.current("kids.templateLoadError"));
      }
    };
    image.src = page.file_path;

    return () => {
      active = false;
    };
  }, [artworkData, page]);

  function getCanvasPoint(
    event: React.PointerEvent<HTMLCanvasElement>,
  ): CanvasPoint | null {
    const canvas = canvasRef.current;

    if (!canvas) {
      return null;
    }

    const bounds = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - bounds.left) / bounds.width) * canvas.width,
      y: ((event.clientY - bounds.top) / bounds.height) * canvas.height,
    };
  }

  function fillArea(point: CanvasPoint) {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d", { willReadFrequently: true });

    if (!canvas || !context || !page) {
      return;
    }

    const x = Math.floor(point.x);
    const y = Math.floor(point.y);

    if (x < 0 || y < 0 || x >= canvas.width || y >= canvas.height) {
      return;
    }

    const image = context.getImageData(0, 0, canvas.width, canvas.height);
    const { data } = image;
    const start = y * canvas.width + x;
    const startOffset = start * 4;
    const target = [data[startOffset], data[startOffset + 1], data[startOffset + 2]];

    if (target[0] < 135 && target[1] < 135 && target[2] < 135) {
      return;
    }

    const visited = new Uint8Array(canvas.width * canvas.height);
    const stack = new Uint32Array(canvas.width * canvas.height);
    const region = new Uint32Array(MAX_REGION_SIZE);
    let stackSize = 1;
    let regionSize = 0;
    stack[0] = start;
    visited[start] = 1;

    while (stackSize > 0) {
      const pixel = stack[--stackSize];
      const offset = pixel * 4;

      if (
        Math.abs(data[offset] - target[0]) > 48 ||
        Math.abs(data[offset + 1] - target[1]) > 48 ||
        Math.abs(data[offset + 2] - target[2]) > 48
      ) {
        continue;
      }

      if (regionSize === MAX_REGION_SIZE) {
        return;
      }
      region[regionSize++] = pixel;

      const neighbors = [
        pixel % canvas.width > 0 ? pixel - 1 : -1,
        pixel % canvas.width < canvas.width - 1 ? pixel + 1 : -1,
        pixel >= canvas.width ? pixel - canvas.width : -1,
        pixel < canvas.width * (canvas.height - 1)
          ? pixel + canvas.width
          : -1,
      ];

      for (const neighbor of neighbors) {
        if (neighbor >= 0 && !visited[neighbor]) {
          visited[neighbor] = 1;
          stack[stackSize++] = neighbor;
        }
      }
    }

    const fill = hexToRgb(color);
    for (let index = 0; index < regionSize; index += 1) {
      const offset = region[index] * 4;
      data[offset] = fill[0];
      data[offset + 1] = fill[1];
      data[offset + 2] = fill[2];
      data[offset + 3] = 255;
    }
    context.putImageData(image, 0, 0);
    setHasStartedColoring(true);
  }

  function protectOutlines(
    start: CanvasPoint,
    end: CanvasPoint,
    radius: number,
  ) {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d", { willReadFrequently: true });
    const original = originalImageData.current;

    if (!canvas || !context || !original) {
      return;
    }

    const left = Math.max(0, Math.floor(Math.min(start.x, end.x) - radius));
    const top = Math.max(0, Math.floor(Math.min(start.y, end.y) - radius));
    const right = Math.min(
      canvas.width,
      Math.ceil(Math.max(start.x, end.x) + radius + 1),
    );
    const bottom = Math.min(
      canvas.height,
      Math.ceil(Math.max(start.y, end.y) + radius + 1),
    );
    const width = right - left;
    const height = bottom - top;

    if (width <= 0 || height <= 0) {
      return;
    }

    const image = context.getImageData(left, top, width, height);

    // Restore dark template pixels after each stroke so ink lines stay visible.
    for (let y = top; y < bottom; y += 1) {
      for (let x = left; x < right; x += 1) {
        const originalOffset = (y * canvas.width + x) * 4;
        if (
          original.data[originalOffset] >= OUTLINE_PIXEL_THRESHOLD ||
          original.data[originalOffset + 1] >= OUTLINE_PIXEL_THRESHOLD ||
          original.data[originalOffset + 2] >= OUTLINE_PIXEL_THRESHOLD
        ) {
          continue;
        }

        const targetOffset = ((y - top) * width + (x - left)) * 4;
        image.data.set(
          original.data.subarray(originalOffset, originalOffset + 4),
          targetOffset,
        );
      }
    }

    context.putImageData(image, left, top);
  }

  function eraseStroke(start: CanvasPoint, end: CanvasPoint, radius: number) {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d", { willReadFrequently: true });
    const original = originalImageData.current;

    if (!canvas || !context || !original) {
      return;
    }

    const left = Math.max(0, Math.floor(Math.min(start.x, end.x) - radius));
    const top = Math.max(0, Math.floor(Math.min(start.y, end.y) - radius));
    const right = Math.min(
      canvas.width,
      Math.ceil(Math.max(start.x, end.x) + radius + 1),
    );
    const bottom = Math.min(
      canvas.height,
      Math.ceil(Math.max(start.y, end.y) + radius + 1),
    );
    const width = right - left;
    const height = bottom - top;

    if (width <= 0 || height <= 0) {
      return;
    }

    const image = context.getImageData(left, top, width, height);
    const deltaX = end.x - start.x;
    const deltaY = end.y - start.y;
    const lengthSquared = deltaX * deltaX + deltaY * deltaY;
    const radiusSquared = radius * radius;

    // Restore template pixels so the eraser preserves the printed outlines.
    for (let y = top; y < bottom; y += 1) {
      for (let x = left; x < right; x += 1) {
        const projection =
          lengthSquared === 0
            ? 0
            : Math.min(
                1,
                Math.max(
                  0,
                  ((x - start.x) * deltaX + (y - start.y) * deltaY) /
                    lengthSquared,
                ),
              );
        const nearestX = start.x + projection * deltaX;
        const nearestY = start.y + projection * deltaY;
        const distanceX = x - nearestX;
        const distanceY = y - nearestY;

        if (distanceX * distanceX + distanceY * distanceY > radiusSquared) {
          continue;
        }

        const targetOffset = ((y - top) * width + (x - left)) * 4;
        const originalOffset = (y * canvas.width + x) * 4;
        image.data.set(
          original.data.subarray(originalOffset, originalOffset + 4),
          targetOffset,
        );
      }
    }

    context.putImageData(image, left, top);
  }

  function handlePointerDown(event: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d", { willReadFrequently: true });
    const point = getCanvasPoint(event);

    if (!canvas || !context || !point || !page) {
      return;
    }

    if (tool === "fill") {
      fillArea(point);
      return;
    }

    event.preventDefault();
    const bounds = canvas.getBoundingClientRect();
    const lineWidth = BRUSH_SIZES[brushSize] * (canvas.width / bounds.width);
    if (tool === "eraser") {
      eraseStroke(point, point, lineWidth / 2);
    } else {
      setHasStartedColoring(true);
      context.fillStyle = color;
      context.beginPath();
      context.arc(point.x, point.y, lineWidth / 2, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = color;
      context.lineWidth = lineWidth;
      context.lineCap = "round";
      context.lineJoin = "round";
      context.beginPath();
      context.moveTo(point.x, point.y);
      protectOutlines(point, point, lineWidth / 2 + 1);
    }
    canvas.setPointerCapture(event.pointerId);
    lastPoint.current = point;
    isDrawing.current = true;
  }

  function handlePointerMove(event: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    const point = getCanvasPoint(event);
    const previousPoint = lastPoint.current;

    if (!canvas || !context || !point || !previousPoint || !isDrawing.current) {
      return;
    }

    const bounds = canvas.getBoundingClientRect();
    const lineWidth = BRUSH_SIZES[brushSize] * (canvas.width / bounds.width);
    if (tool === "eraser") {
      eraseStroke(previousPoint, point, lineWidth / 2);
    } else {
      setHasStartedColoring(true);
      context.strokeStyle = color;
      context.lineWidth = lineWidth;
      context.lineCap = "round";
      context.lineJoin = "round";
      context.beginPath();
      context.moveTo(previousPoint.x, previousPoint.y);
      context.lineTo(point.x, point.y);
      context.stroke();
      protectOutlines(
        previousPoint,
        point,
        lineWidth / 2 + 1,
      );
    }
    lastPoint.current = point;
  }

  function handlePointerUp(event: React.PointerEvent<HTMLCanvasElement>) {
    if (!isDrawing.current) {
      return;
    }

    handlePointerMove(event);
    isDrawing.current = false;
    lastPoint.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  async function saveArtwork() {
    const canvas = canvasRef.current;
    if (!canvas || !parentId || !profile || !page || !hasStartedColoring) {
      return;
    }

    setError(null);
    setSuccess(null);
    setPending(true);

    try {
      const dataUrl = canvas.toDataURL("image/png");
      if (new TextEncoder().encode(dataUrl).byteLength > 5_000_000) {
        throw new Error(t("kids.artworkTooLarge"));
      }

      const supabase = createClient();
      const { data, error: insertError } = await supabase
        .from("kids_artworks")
        .insert({
          parent_id: parentId,
          kids_profile_id: profile.id,
          coloring_page_id: page.id,
          title: `${t("kids.artworkTitle")} — ${profile.display_name}`,
          artwork_data: dataUrl,
        })
        .select("*")
        .single();

      if (insertError) {
        throw insertError;
      }
      onSaved(data);
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : t("kids.artworkSaveError"),
      );
    } finally {
      setPending(false);
    }
  }

  async function publishArtwork(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const canvas = canvasRef.current;

    if (
      !canvas ||
      !parentId ||
      !profile ||
      !page ||
      !hasStartedColoring ||
      !parentConsent
    ) {
      return;
    }

    const ageText = publicChildAge.trim();
    const age = ageText === "" ? null : Number(ageText);
    if (age !== null && (!Number.isInteger(age) || age < 0 || age > 18)) {
      setError(t("kids.galleryAgeInvalid"));
      return;
    }

    setError(null);
    setSuccess(null);
    setPending(true);

    try {
      const dataUrl = canvas.toDataURL("image/png");
      if (new TextEncoder().encode(dataUrl).byteLength > 5_000_000) {
        throw new Error(t("kids.artworkTooLarge"));
      }

      const supabase = createClient();
      const { data, error: publishError } = await supabase
        .rpc("publish_kids_artwork", {
          p_kids_profile_id: profile.id,
          p_coloring_page_id: page.id,
          p_title: t("kids.artworkTitle"),
          p_artwork_data: dataUrl,
          p_public_child_name: publicChildName.trim() || undefined,
          p_public_child_age: age ?? undefined,
          p_parent_consent: parentConsent,
        });

      if (publishError) {
        throw publishError;
      }
      if (!data) {
        throw new Error(t("kids.artworkPublishError"));
      }

      onSaved(data);
      setShowPublishForm(false);
      setParentConsent(false);
      setSuccess(t("kids.artworkPublished"));
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : t("kids.artworkPublishError"),
      );
    } finally {
      setPending(false);
    }
  }

  function downloadArtwork() {
    const canvas = canvasRef.current;
    if (!canvas || !page) {
      return;
    }

    try {
      const link = document.createElement("a");
      link.href = canvas.toDataURL("image/png");
      link.download = `${page.title.toLowerCase().replace(/[^a-z0-9-]+/g, "-")}.png`;
      link.click();
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : t("kids.artworkDownloadError"),
      );
    }
  }

  return (
    <section className="rounded-3xl border border-sage/15 bg-card p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl text-sage-deep">
            {t("kids.editorTitle")}
          </h2>
          <p className="mt-1 text-sm text-sage-deep/70">
            {t("kids.fillHint")}
          </p>
          {page ? (
            <p className="mt-1 text-xs font-medium text-sage">
              {t(
                page.difficulty === "easy"
                  ? "kids.difficultyEasy"
                  : "kids.difficultyHard",
              )}
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          <div
            className="group relative inline-flex"
            tabIndex={!page || !hasStartedColoring ? 0 : undefined}
            aria-describedby={
              !page || !hasStartedColoring
                ? "kids-download-tooltip"
                : undefined
            }
          >
            <button
              type="button"
              className="rounded-xl border border-sage/30 px-4 py-3 text-sm font-semibold text-sage-deep hover:bg-sage/10 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={!page || !hasStartedColoring}
              onClick={downloadArtwork}
            >
              {t("kids.downloadArtwork")}
            </button>
            {!page || !hasStartedColoring ? (
              <span
                id="kids-download-tooltip"
                role="tooltip"
                className="absolute left-0 top-full z-30 mt-2 hidden w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-sage/20 bg-cream p-3 text-xs leading-5 text-sage-deep shadow-lg group-hover:block group-focus-within:block"
              >
                {t("kids.downloadArtworkTooltip")}
              </span>
            ) : null}
          </div>
          {parentId ? (
            <button
              type="button"
              className="rounded-xl bg-sage px-5 py-3 font-semibold text-white hover:bg-sage-deep disabled:cursor-not-allowed disabled:opacity-50"
              disabled={!profile || !page || !hasStartedColoring || pending}
              onClick={() => void saveArtwork()}
            >
              {pending ? t("kids.saving") : t("kids.saveArtwork")}
            </button>
          ) : null}
          <div
            className="group relative inline-flex"
            tabIndex={publishDisabled ? 0 : undefined}
            aria-describedby={publishDisabled ? "kids-publish-tooltip" : undefined}
          >
            <button
              type="button"
              className="rounded-xl border border-sage/30 px-4 py-3 text-sm font-semibold text-sage-deep hover:bg-sage/10 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={publishDisabled}
              aria-expanded={showPublishForm}
              onClick={() => {
                setError(null);
                setShowPublishForm((current) => !current);
              }}
            >
              {pending
                ? t("kids.publishingArtwork")
                : t("kids.publishArtwork")}
            </button>
            {publishDisabled ? (
              <span
                id="kids-publish-tooltip"
                role="tooltip"
                className="absolute right-0 top-full z-30 mt-2 hidden w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-sage/20 bg-cream p-3 text-xs leading-5 text-sage-deep shadow-lg group-hover:block group-focus-within:block"
              >
                {t("kids.publishTooltip")}
              </span>
            ) : null}
          </div>
        </div>
      </div>

      {showPublishForm && parentId ? (
        <form
          className="mt-4 space-y-4 rounded-2xl border border-sage/20 bg-white p-4"
          onSubmit={(event) => void publishArtwork(event)}
        >
          <div>
            <h3 className="font-semibold text-sage-deep">
              {t("kids.galleryTitle")}
            </h3>
            <p className="mt-1 text-sm text-sage-deep/70">
              {t("kids.galleryPrivacyNote")}
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-sage-deep">
              {t("kids.galleryChildName")}
              <input
                type="text"
                maxLength={40}
                value={publicChildName}
                onChange={(event) => setPublicChildName(event.target.value)}
                className="mt-1 w-full rounded-xl border border-sage/25 px-3 py-2"
              />
              <span className="mt-1 block text-xs font-normal text-sage-deep/65">
                {t("kids.galleryChildNameHint")}
              </span>
            </label>
            <label className="block text-sm font-medium text-sage-deep">
              {t("kids.galleryChildAge")}
              <input
                type="number"
                min={0}
                max={18}
                step={1}
                value={publicChildAge}
                onChange={(event) => setPublicChildAge(event.target.value)}
                className="mt-1 w-full rounded-xl border border-sage/25 px-3 py-2"
              />
            </label>
          </div>
          <label className="flex items-start gap-3 text-sm text-sage-deep">
            <input
              type="checkbox"
              checked={parentConsent}
              onChange={(event) => setParentConsent(event.target.checked)}
              className="mt-1 h-4 w-4 accent-sage"
              required
            />
            <span>{t("kids.galleryConsent")}</span>
          </label>
          <button
            type="submit"
            className="rounded-xl bg-sage px-5 py-3 font-semibold text-white hover:bg-sage-deep disabled:cursor-not-allowed disabled:opacity-50"
            disabled={!parentConsent || pending}
          >
            {pending ? t("kids.publishingArtwork") : t("kids.publishArtwork")}
          </button>
        </form>
      ) : null}

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-sage-deep">
            {t("kids.basicColors")}
          </legend>
          <div className="flex flex-wrap gap-2">
            {STANDARD_COLORS.map((item) => (
              <button
                key={item}
                type="button"
                aria-label={`${t("kids.basicColors")}: ${item}`}
                aria-pressed={color === item}
                className={`h-8 w-8 rounded-full border-2 ${
                  color === item
                    ? "border-sage-deep ring-2 ring-sage/30"
                    : "border-white"
                }`}
                style={{ backgroundColor: item }}
                onClick={() => setColor(item)}
              />
            ))}
          </div>
        </fieldset>
        {page ? (
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-sage-deep">
              {t("kids.specialColors")}
            </legend>
            <div className="flex flex-wrap gap-2">
              {page.suggested_colors.map((item, index) => (
                <button
                  key={`${item}-${index}`}
                  type="button"
                  aria-label={`${t("kids.specialColors")}: ${item}`}
                  aria-pressed={color === item}
                  className={`h-8 w-8 rounded-full border-2 ${
                    color === item
                      ? "border-sage-deep ring-2 ring-sage/30"
                      : "border-white"
                  }`}
                  style={{ backgroundColor: item }}
                  onClick={() => setColor(item)}
                />
              ))}
            </div>
          </fieldset>
        ) : null}
      </div>

      <div className="mt-4 flex flex-wrap items-end gap-4">
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-sage-deep">
            {t("kids.paintMethod")}
          </legend>
          <div className="flex gap-2">
            {(["fill", "brush", "eraser"] as const).map((method) => (
              <button
                key={method}
                type="button"
                aria-pressed={tool === method}
                className={`rounded-xl border px-3 py-2 text-sm ${
                  tool === method
                    ? "border-sage bg-sage/15 font-semibold text-sage-deep"
                    : "border-sage/20 text-sage-deep/80 hover:bg-white"
                }`}
                onClick={() => setTool(method)}
              >
                {t(
                  method === "fill"
                    ? "kids.fillTool"
                    : method === "brush"
                      ? "kids.brushTool"
                      : "kids.eraserTool",
                )}
              </button>
            ))}
          </div>
        </fieldset>

        {tool !== "fill" ? (
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-sage-deep">
              {t("kids.brushSize")}
            </legend>
            <div className="flex gap-2">
              {(["small", "medium", "large"] as const).map((size) => (
                <button
                  key={size}
                  type="button"
                  aria-pressed={brushSize === size}
                  className={`rounded-xl border px-3 py-2 text-sm ${
                    brushSize === size
                      ? "border-sage bg-sage/15 font-semibold text-sage-deep"
                      : "border-sage/20 text-sage-deep/80 hover:bg-white"
                  }`}
                  onClick={() => setBrushSize(size)}
                >
                  {t(`kids.brush${size[0].toUpperCase()}${size.slice(1)}`)}
                </button>
              ))}
            </div>
          </fieldset>
        ) : null}
      </div>

      {page ? (
        <div className="mt-5 overflow-hidden rounded-xl border border-sage/20 bg-white">
          <canvas
            ref={canvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            className="block h-auto w-full touch-none"
            aria-label={`${t("kids.editorTitle")}: ${page.title}`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
          />
        </div>
      ) : (
        <p className="mt-5 rounded-xl bg-sage/10 p-4 text-sm text-sage-deep/80">
          {t("kids.chooseTemplateFirst")}
        </p>
      )}

      {error ? (
        <p className="mt-3 text-sm text-red-700" role="alert">
          {error}
        </p>
      ) : null}
      {success ? (
        <p className="mt-3 text-sm text-green-800" role="status">
          {success}
        </p>
      ) : null}
    </section>
  );
}

function hexToRgb(hex: string): [number, number, number] {
  const normalized = hex.replace("#", "");
  return [
    Number.parseInt(normalized.slice(0, 2), 16),
    Number.parseInt(normalized.slice(2, 4), 16),
    Number.parseInt(normalized.slice(4, 6), 16),
  ];
}
