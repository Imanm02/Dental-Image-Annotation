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
  if (points.length === 0) {
    return {
      x: 0,
      y: 0,
      width: 0,
      height: 0,
    };
  }

  let { x: left, y: top } = points[0];
  let right = left;
  let bottom = top;

  for (const { x, y } of points) {
    left = Math.min(left, x);
    top = Math.min(top, y);
    right = Math.max(right, x);
    bottom = Math.max(bottom, y);
  }

  return {
    x: left,
    y: top,
    width: right - left,
    height: bottom - top,
  };
}

export function scalePoint(point: Point, from: Size, to: Size): Point {
  return {
    x: (point.x / from.width) * to.width,
    y: (point.y / from.height) * to.height,
  };
}

export function clampPoint(point: Point, size: Size): Point {
  return clampPointToBox(point, { x: 0, y: 0, ...size });
}

export function clampPointToBox(point: Point, box: CropBox): Point {
  return {
    x: clamp(point.x, box.x, box.x + box.width),
    y: clamp(point.y, box.y, box.y + box.height),
  };
}

export function isPointInBox(point: Point, box: CropBox): boolean {
  return point.x >= box.x && point.x <= box.x + box.width &&
    point.y >= box.y && point.y <= box.y + box.height;
}

export function isMeaningfulBox(box: CropBox, minSize = 16) {
  return box.width >= minSize && box.height >= minSize;
}

export function isMeaningfulPath(points: Point[], minPoints = 4) {
  if (points.length < minPoints) {
    return false;
  }

  const bounds = getBounds(points);

  return bounds.width >= 8 && bounds.height >= 8;
}
