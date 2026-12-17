"use client";

import Link from "next/link";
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
  const [color, setColor] = useState(
    page?.suggested_colors[0] ?? STANDARD_COLORS[0],
  );
  const [tool, setTool] = useState<PaintingTool>(
    page?.difficulty === "hard" ? "brush" : "fill",
  );
  const [brushSize, setBrushSize] = useState<BrushSize>("medium");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isDrawing = useRef(false);
  const lastPoint = useRef<CanvasPoint | null>(null);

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

      if (artworkData) {
        const artwork = new Image();
        artwork.onload = () => {
          if (active) {
            context.drawImage(artwork, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
          }
        };
        artwork.onerror = () => {
          if (active) {
            setError(t("kids.templateLoadError"));
          }
        };
        artwork.src = artworkData;
      }
    };
    image.onerror = () => {
      if (active) {
        setError(t("kids.templateLoadError"));
      }
    };
    image.src = page.file_path;

    return () => {
      active = false;
    };
  }, [artworkData, page, t]);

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
    if (!canvas || !parentId || !profile || !page) {
      return;
    }

    setError(null);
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
          <button
            type="button"
            className="rounded-xl border border-sage/30 px-4 py-3 text-sm font-semibold text-sage-deep hover:bg-sage/10 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={!page}
            onClick={downloadArtwork}
          >
            {t("kids.downloadArtwork")}
          </button>
          {parentId ? (
            <button
              type="button"
              className="rounded-xl bg-sage px-5 py-3 font-semibold text-white hover:bg-sage-deep disabled:cursor-not-allowed disabled:opacity-50"
              disabled={!profile || !page || pending}
              onClick={() => void saveArtwork()}
            >
              {pending ? t("kids.saving") : t("kids.saveArtwork")}
            </button>
          ) : (
            <Link
              href="/login"
              className="rounded-xl bg-sage px-5 py-3 text-sm font-semibold text-white hover:bg-sage-deep"
            >
              {t("kids.loginToSave")}
            </Link>
          )}
        </div>
      </div>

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
