import type { CropBox, Point, Size } from "../types/annotation";

export function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export function normalizeBox(start: Point, end: Point): CropBox {
  const x = Math.min(start.x, end.x);
  const y = Math.min(start.y, end.y);

  return {
    x,
    y,
    width: Math.abs(end.x - start.x),
    height: Math.abs(end.y - start.y),
  };
}

export function distance(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function getBounds(points: Point[]): CropBox {
  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  const left = Math.min(...xs);
  const top = Math.min(...ys);

  return {
    x: left,
    y: top,
    width: Math.max(...xs) - left,
    height: Math.max(...ys) - top,
  };
}

export function scalePoint(point: Point, from: Size, to: Size): Point {
  return {
    x: (point.x / from.width) * to.width,
    y: (point.y / from.height) * to.height,
  };
}

export function clampPoint(point: Point, size: Size): Point {
  return {
    x: clamp(point.x, 0, size.width),
    y: clamp(point.y, 0, size.height),
  };
}

export function isMeaningfulBox(box: CropBox, minSize = 16) {
  return box.width >= minSize && box.height >= minSize;
}

export function isMeaningfulPath(points: Point[], minPoints = 4) {
  return points.length >= minPoints && distance(points[0], points[points.length - 1]) > 2;
}
