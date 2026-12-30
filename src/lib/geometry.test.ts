import { describe, expect, it } from "vitest";
import { clampPoint, getBounds, isMeaningfulBox, isMeaningfulPath, normalizeBox } from "./geometry";

describe("image geometry", () => {
  it("normalizes a crop dragged in reverse", () => {
    const start = { x: 70, y: 120 };
    const end = { x: 20, y: 45 };

    expect(normalizeBox(start, end)).toEqual({ x: 20, y: 45, width: 50, height: 75 });
    expect(normalizeBox(end, start)).toEqual(normalizeBox(start, end));
  });

  it("clamps points to the source edges", () => {
    expect(clampPoint({ x: -3, y: 110 }, { width: 80, height: 100 })).toEqual({ x: 0, y: 100 });
  });

  it("finds the bounds of unordered points", () => {
    expect(getBounds([{ x: 30, y: 5 }, { x: 23, y: 24 }, { x: 10, y: 12 }])).toEqual({
      x: 10,
      y: 5,
      width: 20,
      height: 19,
    });
  });

  it("ignores clicks and small drafts", () => {
    expect(isMeaningfulBox({ x: 0, y: 0, width: 60, height: 15 })).toBe(false);
    expect(isMeaningfulPath([{ x: 10, y: 20 }])).toBe(false);
    expect(isMeaningfulPath([
      { x: 0, y: 0 }, { x: 8, y: 0 }, { x: 8, y: 8 }, { x: 0, y: 8 },
    ])).toBe(true);
  });
});
