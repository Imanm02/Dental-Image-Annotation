import type { ViewSettings } from "../types/annotation";

export const VIEW_LIMITS = {
  brightness: { min: 60, max: 140 },
  contrast: { min: 75, max: 180 },
};

export const DEFAULT_VIEW_SETTINGS: ViewSettings = {
  brightness: 100,
  contrast: 115,
};
