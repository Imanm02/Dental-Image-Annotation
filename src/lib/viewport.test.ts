import { describe, expect, it } from "vitest";
import { MAX_ZOOM, panView, zoomView } from "./viewport";

const crop = { x: 150, y: 60, width: 400, height: 240 };

describe("image viewport", () => {
  it("zooms around the center of a crop without changing its aspect ratio", () => {
    expect(zoomView(crop, crop, 2)).toEqual({ x: 250, y: 120, width: 200, height: 120 });
  });

  it("caps zoom and returns the exact frame when fitting the image", () => {
    const zoomed = zoomView(crop, crop, 100);
    expect(zoomed.width).toBe(crop.width / MAX_ZOOM);
    expect(zoomView(zoomed, crop, 0.01)).toEqual(crop);
  });

  it("keeps pan and zoom within the crop edges", () => {
    const zoomed = zoomView(crop, crop, 2);
    const panned = panView(zoomed, crop, { x: -500, y: 500 });
    expect(panned).toEqual({ x: 150, y: 180, width: 200, height: 120 });
    expect(zoomView(panned, crop, 0.75)).toMatchObject({ x: crop.x });
  });
});
