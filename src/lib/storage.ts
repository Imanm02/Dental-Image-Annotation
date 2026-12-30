import type { WorkspaceData } from "../types/annotation";
import { readWorkspace } from "./importData";

const STORAGE_KEY = "dental-image-annotation-state";

export function loadSavedState(): { data: WorkspaceData | null; failed: boolean } {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) {
      return { data: null, failed: false };
    }

    const { image, activeCrop, labels, viewSettings } = JSON.parse(saved);
    return { data: readWorkspace(image, activeCrop, labels, viewSettings), failed: false };
  } catch {
    return { data: null, failed: true };
  }
}

export function saveState(state: WorkspaceData): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
