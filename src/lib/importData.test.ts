import { describe, expect, it } from "vitest";
import { SAMPLE_IMAGE } from "../data/sampleImage";
import { DEFAULT_VIEW_SETTINGS } from "../data/viewSettings";
import type { LabelShape } from "../types/annotation";
import { buildAnnotationExport } from "./exportData";
import { getBounds } from "./geometry";
import { parseAnnotationExport } from "./importData";

const points = [{ x: 120, y: 50 }, { x: 200, y: 100 }, { x: 40, y: 130 }];
const label: LabelShape = {
  id: "first-outline",
  name: "Tooth",
  color: "#3b82f6",
  strokeWidth: 6,
  visible: false,
  points,
  bounds: getBounds(points),
  createdAt: "2026-01-01T00:00:00.000Z",
};

describe("annotation import", () => {
  it("restores an export without trusting its derived fields", () => {
    const crop = { x: 100, y: 50, width: 520, height: 370 };
    const view = { brightness: 108, contrast: 132 };
    const payload = buildAnnotationExport({ ...SAMPLE_IMAGE, activeCrop: crop }, [label], view);
    payload.labels[0].bounds = { x: 0, y: 0, width: 1, height: 1 };
    payload.labels[0].normalizedPoints = [];
    payload.summary.labelCount = 0;

    expect(parseAnnotationExport(JSON.stringify(payload))).toEqual({
      image: SAMPLE_IMAGE,
      activeCrop: crop,
      labels: [label],
      viewSettings: view,
    });
  });

  it("restores older exports without view or visibility fields", () => {
    const { visible: _visible, ...oldLabel } = label;
    const result = parseAnnotationExport(JSON.stringify({ image: SAMPLE_IMAGE, labels: [oldLabel] }));

    expect(result.viewSettings).toEqual(DEFAULT_VIEW_SETTINGS);
    expect(result.activeCrop).toBeNull();
    expect(result.labels[0].visible).toBe(true);
  });

  it("keeps an edge crop within the image after export rounding", () => {
    const crop = { x: 100.0001, y: 0, width: 1100, height: 500 };
    const result = parseAnnotationExport(JSON.stringify({ image: { ...SAMPLE_IMAGE, activeCrop: crop }, labels: [] }));

    expect(result.activeCrop!.x + result.activeCrop!.width).toBe(1200);
  });

  it.each([
    "https://example.com/image.png",
    "//example.com/image.png",
    "/another.svg",
    "data:image/svg+xml;base64,PHN2Zy8+",
    "data:image/png;base64,PHN2Zy8+",
  ])("rejects an unsupported image source: %s", (src) => {
    expect(() => parseAnnotationExport(JSON.stringify({ image: { ...SAMPLE_IMAGE, src }, labels: [] })))
      .toThrow("embedded image");
  });

  it("rejects off-image geometry and duplicate IDs", () => {
    const read = (image: unknown, labels: unknown) => parseAnnotationExport(JSON.stringify({ image, labels }));
    expect(() => read(SAMPLE_IMAGE, [label, label])).toThrow("Label 2");
    expect(() => read(SAMPLE_IMAGE, [{ ...label, points: [...points, { x: 1201, y: 0 }] }]))
      .toThrow("point outside the image");
    expect(() => read({ ...SAMPLE_IMAGE, activeCrop: { x: 1000, y: 0, width: 250, height: 450 } }, []))
      .toThrow("falls outside");
    expect(() => read({ ...SAMPLE_IMAGE, activeCrop: { x: 0, y: 0, width: 0.0001, height: 10 } }, []))
      .toThrow("crop is too small");
  });

  it("rejects invalid JSON, image dimensions, labels and view settings", () => {
    expect(() => parseAnnotationExport("{image:")).toThrow("not valid JSON");
    expect(() => parseAnnotationExport(JSON.stringify({ image: { ...SAMPLE_IMAGE, naturalSize: { width: 0, height: 120 } }, labels: [] })))
      .toThrow("invalid image details");
    expect(() => parseAnnotationExport(JSON.stringify({ image: SAMPLE_IMAGE }))).toThrow("label list");
    expect(() => parseAnnotationExport(JSON.stringify({ image: SAMPLE_IMAGE, labels: [], view: { brightness: "108", contrast: 132 } })))
      .toThrow("brightness or contrast");
  });
});
