import type {
  AnnotationExport,
  CropBox,
  ImageState,
  LabelShape,
  Point,
  Size,
  ViewSettings,
} from "../types/annotation";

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

  return {
    image: {
      ...image,
      activeCrop: image.activeCrop ? roundBox(image.activeCrop) : null,
    },
    view,
    summary: {
      labelCount: labels.length,
      visibleLabelCount,
      hiddenLabelCount: labels.length - visibleLabelCount,
      imageWidth: image.naturalSize.width,
      imageHeight: image.naturalSize.height,
      activeCrop: image.activeCrop ? roundBox(image.activeCrop) : null,
    },
    labels: labels.map((label) => ({
      ...label,
      bounds: roundBox(label.bounds),
      points: label.points.map(roundPoint),
      pointCount: label.points.length,
      area: round(label.bounds.width * label.bounds.height),
      normalizedPoints: label.points.map((point) => normalizePoint(point, image.naturalSize)),
      normalizedBounds: normalizeBox(label.bounds, image.naturalSize),
    })),
    exportedAt: new Date().toISOString(),
  };
}
