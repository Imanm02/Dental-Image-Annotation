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
  visible: boolean;
  points: Point[];
  bounds: CropBox;
  createdAt: string;
};

export type AnnotatedImage = {
  id: string;
  name: string;
  src: string;
  naturalSize: Size;
};

export type ImageState = AnnotatedImage & {
  activeCrop: CropBox | null;
};

export type AnnotationExport = {
  image: ImageState;
  labels: LabelShape[];
  exportedAt: string;
};
