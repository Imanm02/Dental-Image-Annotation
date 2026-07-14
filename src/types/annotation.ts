export type ToolMode = "pen" | "crop";

export type Point = {
  x: number;
  y: number;
};

export type Size = {
  width: number;
  height: number;
};

export type CropBox = Point & Size;

export type LabelShape = {
  id: string;
  name: string;
  color: string;
  strokeWidth: number;
  points: Point[];
  bounds: CropBox;
  createdAt: string;
};

export type ImageState = {
  id: string;
  name: string;
  src: string;
  naturalSize: Size;
  activeCrop: CropBox | null;
};

export type AnnotationExport = {
  image: ImageState;
  labels: LabelShape[];
};
