import type { LabelShape, Point } from "../types/annotation";
import { distance, getBounds } from "./geometry";

export function nearestVertex(points: Point[], indices: number[], target: Point, radius: number) {
  let nearest = -1;
  let best = radius;
  for (const index of indices) {
    const gap = distance(points[index], target);
    if (gap < best) {
      nearest = index;
      best = gap;
    }
  }
  return nearest;
}

export function moveVertex(label: LabelShape, index: number, point: Point): LabelShape {
  const previous = label.points[index];
  if (!previous || (previous.x === point.x && previous.y === point.y)) return label;

  const points = label.points.map((vertex, i) => i === index ? point : vertex);
  const bounds = getBounds(points);
  if (bounds.width === 0 || bounds.height === 0) return label;
  return { ...label, points, bounds };
}
