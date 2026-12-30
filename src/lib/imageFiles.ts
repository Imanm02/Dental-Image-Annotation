import type { AnnotatedImage, Size } from "../types/annotation";

const RASTER_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif", "image/bmp", "image/avif"];
const MAX_IMAGE_BYTES = 25 * 1024 * 1024;
const MAX_IMAGE_PIXELS = 64_000_000;

export const IMAGE_ACCEPT = RASTER_TYPES.join(",");
export const MAX_JSON_BYTES = 48 * 1024 * 1024;

export function isImageSize(width: unknown, height: unknown): boolean {
  return (
    typeof width === "number" && Number.isSafeInteger(width) && width > 0 &&
    typeof height === "number" && Number.isSafeInteger(height) && height > 0 &&
    width * height <= MAX_IMAGE_PIXELS
  );
}

export function isRasterSource(src: string) {
  const comma = src.indexOf(",");
  const type = RASTER_TYPES.find((type) => src.startsWith(`data:${type};base64,`));
  if (!type) {
    return false;
  }

  const data = src.slice(comma + 1);
  if (data.length === 0 || data.length % 4 !== 0 || data.length > Math.ceil(MAX_IMAGE_BYTES / 3) * 4) {
    return false;
  }

  const padding = data.endsWith("==") ? 2 : data.endsWith("=") ? 1 : 0;
  if ((data.length / 4) * 3 - padding > MAX_IMAGE_BYTES ||
      /[^A-Za-z0-9+/]/.test(data.slice(0, data.length - padding))) {
    return false;
  }

  const header = atob(data.slice(0, 24));
  switch (type) {
    case "image/png": return header.startsWith("\x89PNG\r\n\x1a\n");
    case "image/jpeg": return header.startsWith("\xff\xd8\xff");
    case "image/webp": return header.startsWith("RIFF") && header.slice(8, 12) === "WEBP";
    case "image/gif": return header.startsWith("GIF87a") || header.startsWith("GIF89a");
    case "image/bmp": return header.startsWith("BM");
    case "image/avif": return header.slice(4, 8) === "ftyp" && /^avi[fs]$/.test(header.slice(8, 12));
    default: return false;
  }
}

export async function readImageSize(src: string): Promise<Size> {
  const image = new Image();
  image.src = src;
  try {
    await image.decode();
  } catch {
    throw new Error("The image could not be opened.");
  }

  const { naturalWidth: width, naturalHeight: height } = image;
  if (!isImageSize(width, height)) {
    throw new Error("Choose an image with no more than 64 megapixels.");
  }
  return { width, height };
}

export async function openLocalImage(file: File): Promise<AnnotatedImage> {
  if (!RASTER_TYPES.includes(file.type)) {
    throw new Error("Choose a PNG, JPEG, WebP, GIF, BMP, or AVIF image.");
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error("Choose an image no larger than 25 MiB.");
  }

  const src = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("The image file could not be read."));
    reader.readAsDataURL(file);
  });

  if (!isRasterSource(src)) {
    throw new Error("The file does not match its image format.");
  }

  return { id: crypto.randomUUID(), name: file.name, src, naturalSize: await readImageSize(src) };
}
