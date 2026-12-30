import { afterEach, describe, expect, it, vi } from "vitest";
import { SAMPLE_IMAGE } from "../data/sampleImage";
import { DEFAULT_VIEW_SETTINGS } from "../data/viewSettings";
import { loadSavedState, saveState } from "./storage";

const state = { image: SAMPLE_IMAGE, activeCrop: null, labels: [], viewSettings: DEFAULT_VIEW_SETTINGS };

afterEach(() => vi.unstubAllGlobals());

describe("workspace storage", () => {
  it("saves and reads the same workspace", () => {
    const values = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    });

    expect(loadSavedState()).toEqual({ data: null, failed: false });
    expect(saveState(state)).toBe(true);
    expect(loadSavedState()).toEqual({ data: state, failed: false });
  });

  it("reports quota errors without throwing or replacing the previous save", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => JSON.stringify(state),
      setItem: () => { throw new DOMException("Storage is full", "QuotaExceededError"); },
    });

    expect(saveState({ ...state, viewSettings: { brightness: 111, contrast: 115 } })).toBe(false);
    expect(loadSavedState()).toEqual({ data: state, failed: false });
  });

  it("reports an invalid saved workspace", () => {
    vi.stubGlobal("localStorage", { getItem: () => '{"image":42,"labels":[]}' });
    expect(loadSavedState()).toEqual({ data: null, failed: true });
  });
});
