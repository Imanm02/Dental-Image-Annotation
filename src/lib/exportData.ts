import type {
  AnnotationExport,
  CropBox,
  ImageState,
  LabelShape,
  Point,
  Size,
  ViewSettings,
} from "../types/annotation";
import { getBounds, normalizeBox as boxBetween } from "./geometry";

function round(value: number) {
  return Number(value.toFixed(4));
}

function roundPoint(point: Point): Point {
  return {
    x: round(point.x),
    y: round(point.y),
  };
}

function roundBox(box: CropBox): CropBox {
  return {
    x: round(box.x),
    y: round(box.y),
    width: round(box.width),
    height: round(box.height),
  };
}

function normalizePoint(point: Point, size: Size): Point {
  return {
    x: round(point.x / size.width),
    y: round(point.y / size.height),
  };
}

function normalizeBox(box: CropBox, size: Size): CropBox {
  return {
    x: round(box.x / size.width),
    y: round(box.y / size.height),
    width: round(box.width / size.width),
    height: round(box.height / size.height),
  };
}

export function buildAnnotationExport(
  image: ImageState,
  labels: LabelShape[],
  view: ViewSettings,
): AnnotationExport {
  const visibleLabelCount = labels.filter((label) => label.visible).length;
  const crop = image.activeCrop;
  // Round both edges so an exported crop cannot extend beyond the image.
  const activeCrop = crop ? roundBox(boxBetween(roundPoint(crop), roundPoint({
    x: crop.x + crop.width,
    y: crop.y + crop.height,
  }))) : null;

  return {
    image: {
      ...image,
      activeCrop,
    },
    view,
    summary: {
      labelCount: labels.length,
      visibleLabelCount,
      hiddenLabelCount: labels.length - visibleLabelCount,
      imageWidth: image.naturalSize.width,
      imageHeight: image.naturalSize.height,
      activeCrop,
    },
    labels: labels.map((label) => {
      const points = label.points.map(roundPoint);
      const bounds = getBounds(points);
      return {
        ...label,
        bounds: roundBox(bounds),
        points,
        pointCount: points.length,
        area: round(bounds.width * bounds.height),
        normalizedPoints: points.map((point) => normalizePoint(point, image.naturalSize)),
        normalizedBounds: normalizeBox(bounds, image.naturalSize),
      };
    }),
    exportedAt: new Date().toISOString(),
  };
}
