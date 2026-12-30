import { describe, expect, it } from "vitest";
import type { LabelShape } from "../types/annotation";
import { getBounds } from "./geometry";
import { moveVertex, nearestVertex } from "./vertices";

const points = [{ x: 10, y: 10 }, { x: 11, y: 10 }, { x: 20, y: 20 }];
const label: LabelShape = {
  id: "outline",
  name: "Tooth",
  color: "#e24b5b",
  strokeWidth: 4,
  visible: true,
  points,
  bounds: getBounds(points),
  createdAt: "2026-01-01T00:00:00.000Z",
};

describe("outline editing", () => {
  it("picks the closest visible point even when targets overlap", () => {
    expect(nearestVertex(points, [0, 1, 2], { x: 10.3, y: 10 }, 3)).toBe(0);
    expect(nearestVertex(points, [1, 2], { x: 10.3, y: 10 }, 3)).toBe(1);
    expect(nearestVertex(points, [0, 1, 2], { x: 100, y: 110 }, 3)).toBe(-1);
  });

  it("moves only one point and recomputes bounds without mutating the label", () => {
    const moved = moveVertex(label, 0, { x: 5, y: 8 });
    expect(moved).toEqual({ ...label, points: [{ x: 5, y: 8 }, ...points.slice(1)], bounds: { x: 5, y: 8, width: 15, height: 12 } });
    expect(label.points[0]).toEqual({ x: 10, y: 10 });
  });

  it("does not collapse an outline or change it when a point stays put", () => {
    expect(moveVertex(label, 2, { x: 22, y: 10 })).toBe(label);
    expect(moveVertex(label, 0, points[0])).toBe(label);
  });
});
