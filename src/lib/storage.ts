import { DEFAULT_VIEW_SETTINGS } from "../data/viewSettings";
import type { AnnotatedImage, CropBox, LabelShape, ViewSettings } from "../types/annotation";

const STORAGE_KEY = "dental-image-annotation-state";

export type SavedAnnotationState = {
  image: AnnotatedImage;
  activeCrop: CropBox | null;
  labels: LabelShape[];
  viewSettings: ViewSettings;
  savedAt: string;
};

function isSavedState(value: unknown): value is SavedAnnotationState {
  if (!value || typeof value !== "object") {
    return false;
  }

  const state = value as Partial<SavedAnnotationState>;

  return Boolean(
    state.image &&
      typeof state.image.id === "string" &&
      typeof state.image.name === "string" &&
      typeof state.image.src === "string" &&
      state.image.naturalSize &&
      typeof state.image.naturalSize.width === "number" &&
      typeof state.image.naturalSize.height === "number" &&
      Array.isArray(state.labels),
  );
}

export function loadSavedState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (!saved) {
      return null;
    }

    const parsed = JSON.parse(saved);

    if (!isSavedState(parsed)) {
      return null;
    }

    return {
      ...parsed,
      labels: parsed.labels.map((label) => ({
        ...label,
        strokeWidth: label.strokeWidth ?? 4,
        visible: label.visible ?? true,
      })),
      viewSettings: parsed.viewSettings ?? DEFAULT_VIEW_SETTINGS,
    };
  } catch {
    return null;
  }
}

export function saveState(state: Omit<SavedAnnotationState, "savedAt">) {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      ...state,
      savedAt: new Date().toISOString(),
    }),
  );
}
