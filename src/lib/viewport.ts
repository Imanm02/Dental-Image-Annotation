import type { CropBox, Point } from "../types/annotation";
import { clamp } from "./geometry";

export const MAX_ZOOM = 8;
export const ZOOM_STEP = Math.SQRT2;

export function panView(view: CropBox, frame: CropBox, offset: Point): CropBox {
  return {
    ...view,
    x: clamp(view.x + offset.x, frame.x, frame.x + frame.width - view.width),
    y: clamp(view.y + offset.y, frame.y, frame.y + frame.height - view.height),
  };
}

export function zoomView(view: CropBox, frame: CropBox, factor: number): CropBox {
  const scale = clamp((frame.width / view.width) * factor, 1, MAX_ZOOM);
  if (scale <= 1 + Number.EPSILON * 4) {
    return frame;
  }

  const next = { ...view, width: frame.width / scale, height: frame.height / scale };
  return panView(next, frame, {
    x: (view.width - next.width) / 2,
    y: (view.height - next.height) / 2,
  });
}
