export type ToolMode = "pen" | "edit" | "crop" | "pan";

export type Point = {
  x: number;
  y: number;
};

export type Size = {
  width: number;
  height: number;
};

export type CropBox = Point & Size;

export type ViewSettings = {
  brightness: number;
  contrast: number;
};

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

export type WorkspaceData = {
  image: AnnotatedImage;
  activeCrop: CropBox | null;
  labels: LabelShape[];
  viewSettings: ViewSettings;
};

export type AnnotationExport = {
  image: ImageState;
  view: ViewSettings;
  summary: {
    labelCount: number;
    visibleLabelCount: number;
    hiddenLabelCount: number;
    imageWidth: number;
    imageHeight: number;
    activeCrop: CropBox | null;
  };
  labels: Array<
    LabelShape & {
      pointCount: number;
      area: number;
      normalizedPoints: Point[];
      normalizedBounds: CropBox;
    }
  >;
  exportedAt: string;
};
