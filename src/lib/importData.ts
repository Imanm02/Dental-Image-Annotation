import { SAMPLE_IMAGE } from "../data/sampleImage";
import { DEFAULT_VIEW_SETTINGS, VIEW_LIMITS } from "../data/viewSettings";
import type { AnnotatedImage, CropBox, LabelShape, Point, Size, ViewSettings, WorkspaceData } from "../types/annotation";
import { getBounds } from "./geometry";
import { isImageSize, isRasterSource } from "./imageFiles";

function record(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function isId(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_-]{1,96}$/.test(value);
}

function isBetween(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;
}

function readImage(value: unknown): AnnotatedImage {
  const { id, name, src, naturalSize } = record(value);
  const { width, height } = record(naturalSize);
  if (!isId(id) || typeof name !== "string" || name.length === 0 || name.length > 512 ||
      typeof src !== "string" || typeof width !== "number" || typeof height !== "number" ||
      !isImageSize(width, height)) {
    throw new Error("The JSON has invalid image details.");
  }

  const isSample = id === SAMPLE_IMAGE.id && src === SAMPLE_IMAGE.src &&
    width === SAMPLE_IMAGE.naturalSize.width && height === SAMPLE_IMAGE.naturalSize.height;
  if (!isSample && !isRasterSource(src)) {
    throw new Error("The JSON must contain an embedded image or the built-in sample.");
  }

  return { id, name, src, naturalSize: { width, height } };
}

function readCrop(value: unknown, size: Size): CropBox | null {
  if (value === null || value === undefined) {
    return null;
  }

  const { x, y, width, height } = record(value);
  // Older exports rounded the crop origin and size separately.
  const tolerance = 0.00015;
  if (!isBetween(x, 0, size.width) || !isBetween(y, 0, size.height) ||
      !isBetween(width, 0.0001, size.width - x + tolerance) ||
      !isBetween(height, 0.0001, size.height - y + tolerance) || x === size.width || y === size.height) {
    throw new Error("The JSON crop falls outside the image.");
  }

  return { x, y, width: Math.min(width, size.width - x), height: Math.min(height, size.height - y) };
}

function readLabels(value: unknown, size: Size): LabelShape[] {
  if (!Array.isArray(value)) {
    throw new Error("The JSON is missing its label list.");
  }

  const ids = new Set<string>();
  return value.map((entry, index) => {
    const { id, name, color, strokeWidth = 4, visible = true, points, createdAt } = record(entry);
    const message = `Label ${index + 1} in the JSON is invalid.`;
    if (!isId(id) || ids.has(id) || typeof name !== "string" || name.length > 32 ||
        typeof color !== "string" || !/^#[\da-f]{6}$/i.test(color) ||
        !isBetween(strokeWidth, 2, 10) || typeof visible !== "boolean" ||
        !Array.isArray(points) || points.length < 3 ||
        typeof createdAt !== "string" || !Number.isFinite(Date.parse(createdAt))) {
      throw new Error(message);
    }

    const checkedPoints = points.map((point): Point => {
      const { x, y } = record(point);
      if (!isBetween(x, 0, size.width) || !isBetween(y, 0, size.height)) {
        throw new Error(`Label ${index + 1} has a point outside the image.`);
      }
      return { x, y };
    });

    ids.add(id);
    return { id, name, color, strokeWidth, visible, points: checkedPoints, bounds: getBounds(checkedPoints), createdAt };
  });
}

function readView(value: unknown): ViewSettings {
  if (value === undefined) {
    return DEFAULT_VIEW_SETTINGS;
  }

  const { brightness, contrast } = record(value);
  if (!isBetween(brightness, VIEW_LIMITS.brightness.min, VIEW_LIMITS.brightness.max) ||
      !isBetween(contrast, VIEW_LIMITS.contrast.min, VIEW_LIMITS.contrast.max)) {
    throw new Error("The JSON has invalid brightness or contrast settings.");
  }
  return { brightness, contrast };
}

export function readWorkspace(imageValue: unknown, crop: unknown, labels: unknown, view: unknown): WorkspaceData {
  const image = readImage(imageValue);
  return {
    image,
    activeCrop: readCrop(crop, image.naturalSize),
    labels: readLabels(labels, image.naturalSize),
    viewSettings: readView(view),
  };
}

export function parseAnnotationExport(text: string): WorkspaceData {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new Error("That file is not valid JSON.");
  }

  const { image, labels, view } = record(value);
  return readWorkspace(image, record(image).activeCrop, labels, view);
}
