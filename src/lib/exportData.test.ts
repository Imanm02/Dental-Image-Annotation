import { describe, expect, it } from "vitest";
import { SAMPLE_IMAGE } from "../data/sampleImage";
import { DEFAULT_VIEW_SETTINGS } from "../data/viewSettings";
import type { LabelShape } from "../types/annotation";
import { buildAnnotationExport } from "./exportData";
import { getBounds } from "./geometry";

const points = [
  { x: 123.45678, y: 180 }, { x: 336, y: 180 }, { x: 336, y: 360 }, { x: 132, y: 360 },
];
const label: LabelShape = {
  id: "test-outline",
  name: "Tooth",
  color: "#e24b5b",
  strokeWidth: 4,
  points,
  bounds: getBounds(points),
  createdAt: "2026-01-01T00:00:00.000Z",
  visible: true,
};

describe("annotation export", () => {
  it("uses full-image coordinates and keeps crop and view separate", () => {
    const crop = { x: 200.12346, y: 150, width: 720, height: 300 };
    const view = { brightness: 90, contrast: 120 };
    const payload = buildAnnotationExport({ ...SAMPLE_IMAGE, activeCrop: crop }, [label], view);

    expect(payload.image.activeCrop).toEqual({ ...crop, x: 200.1235 });
    expect(payload.summary.activeCrop).toEqual(payload.image.activeCrop);
    expect(payload.view).toEqual(view);
    expect(payload.labels[0].points[0]).toEqual({ x: 123.4568, y: 180 });
    expect(payload.labels[0].normalizedPoints[0]).toEqual({ x: 0.1029, y: 0.25 });
    expect(payload.labels[0].normalizedBounds.height).toBe(0.25);
    expect(payload.labels[0].pointCount).toBe(4);
    expect(payload.labels[0].area).toBe(38257.7796);
    expect(label.points[0].x).toBe(123.45678);
  });

  it("keeps hidden labels and records both visibility counts", () => {
    const payload = buildAnnotationExport(
      { ...SAMPLE_IMAGE, activeCrop: null },
      [label, { ...label, id: "hidden-outline", visible: false }],
      DEFAULT_VIEW_SETTINGS,
    );

    expect(payload.summary).toEqual({
      activeCrop: null,
      imageWidth: 1200,
      imageHeight: 720,
      labelCount: 2,
      visibleLabelCount: 1,
      hiddenLabelCount: 1,
    });
    expect(payload.labels.map(({ visible }) => visible)).toEqual([true, false]);
    expect(new Date(payload.exportedAt).toISOString()).toBe(payload.exportedAt);
  });
});
