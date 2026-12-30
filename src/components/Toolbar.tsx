import {
  Crop,
  Download,
  FolderOpen,
  Image,
  PenTool,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  Undo2,
} from "lucide-react";
import { VIEW_LIMITS } from "../data/viewSettings";
import { IMAGE_ACCEPT } from "../lib/imageFiles";
import type { ToolMode, ViewSettings } from "../types/annotation";

const LABEL_COLORS = ["#e24b5b", "#2bb673", "#3b82f6", "#f59e0b", "#a855f7"];

type ToolbarProps = {
  tool: ToolMode;
  labelName: string;
  labelColor: string;
  strokeWidth: number;
  imageName: string;
  viewSettings: ViewSettings;
  hasCrop: boolean;
  hasLabels: boolean;
  notice: { text: string; error?: boolean } | null;
  onToolChange: (tool: ToolMode) => void;
  onLabelNameChange: (name: string) => void;
  onLabelColorChange: (color: string) => void;
  onStrokeWidthChange: (width: number) => void;
  onViewSettingsChange: (settings: ViewSettings) => void;
  onResetView: () => void;
  onImageSelect: (file: File) => void;
  onUseSample: () => void;
  onImport: (file: File) => void;
  onExport: () => void;
  onUndo: () => void;
  onClear: () => void;
  onResetCrop: () => void;
};

export function Toolbar({
  tool,
  labelName,
  labelColor,
  strokeWidth,
  imageName,
  viewSettings,
  hasCrop,
  hasLabels,
  notice,
  onToolChange,
  onLabelNameChange,
  onLabelColorChange,
  onStrokeWidthChange,
  onViewSettingsChange,
  onResetView,
  onImageSelect,
  onUseSample,
  onImport,
  onExport,
  onUndo,
  onClear,
  onResetCrop,
}: ToolbarProps) {
  return (
    <aside className="tool-panel" aria-label="Annotation tools">
      <section className="tool-section">
        <h2>Image</h2>
        <p className="image-name">{imageName}</p>
        <label className="file-trigger" title="Choose image">
          <Image size={18} aria-hidden="true" />
          <span>Choose image</span>
          <input
            className="sr-only"
            type="file"
            accept={IMAGE_ACCEPT}
            onChange={(event) => {
              const file = event.target.files?.[0];

              if (file) {
                onImageSelect(file);
                event.currentTarget.value = "";
              }
            }}
          />
        </label>
        <button className="tool-button" type="button" title="Use sample" onClick={onUseSample}>
          <RotateCcw size={18} aria-hidden="true" />
          <span>Use sample</span>
        </button>
        <label className="file-trigger" title="Open JSON">
          <FolderOpen size={18} aria-hidden="true" />
          <span>Open JSON</span>
          <input
            className="sr-only"
            type="file"
            accept="application/json,.json"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) {
                onImport(file);
                event.currentTarget.value = "";
              }
            }}
          />
        </label>
        {notice && (
          <p className={`file-notice${notice.error ? " error" : ""}`} role={notice.error ? "alert" : "status"}>
            {notice.text}
          </p>
        )}
      </section>

      <section className="tool-section">
        <h2>View</h2>
        <label className="field-label" htmlFor="brightness">
          Brightness <span>{viewSettings.brightness}%</span>
        </label>
        <input
          id="brightness"
          type="range"
          {...VIEW_LIMITS.brightness}
          value={viewSettings.brightness}
          onChange={(event) =>
            onViewSettingsChange({
              ...viewSettings,
              brightness: Number(event.target.value),
            })
          }
        />
        <label className="field-label" htmlFor="contrast">
          Contrast <span>{viewSettings.contrast}%</span>
        </label>
        <input
          id="contrast"
          type="range"
          {...VIEW_LIMITS.contrast}
          value={viewSettings.contrast}
          onChange={(event) =>
            onViewSettingsChange({
              ...viewSettings,
              contrast: Number(event.target.value),
            })
          }
        />
        <button className="tool-button" type="button" title="Reset view" onClick={onResetView}>
          <SlidersHorizontal size={18} aria-hidden="true" />
          <span>Reset view</span>
        </button>
      </section>

      <section className="tool-section">
        <h2>Tools</h2>
        <div className="segmented-control" role="group" aria-label="Tool mode">
          <button
            className={tool === "pen" ? "tool-button active" : "tool-button"}
            type="button"
            title="Pen"
            aria-pressed={tool === "pen"}
            onClick={() => onToolChange("pen")}
          >
            <PenTool size={18} aria-hidden="true" />
            <span>Pen</span>
          </button>
          <button
            className={tool === "crop" ? "tool-button active" : "tool-button"}
            type="button"
            title="Crop"
            aria-pressed={tool === "crop"}
            onClick={() => onToolChange("crop")}
          >
            <Crop size={18} aria-hidden="true" />
            <span>Crop</span>
          </button>
        </div>
      </section>

      <section className="tool-section">
        <h2>Label</h2>
        <label className="field-label" htmlFor="label-name">
          Name
        </label>
        <input
          id="label-name"
          value={labelName}
          onChange={(event) => onLabelNameChange(event.target.value)}
          maxLength={32}
        />

        <div className="swatch-row" role="group" aria-label="Label color">
          {LABEL_COLORS.map((color) => (
            <button
              key={color}
              className={labelColor === color ? "color-swatch selected" : "color-swatch"}
              type="button"
              title={color}
              aria-label={`Use ${color}`}
              style={{ background: color }}
              onClick={() => onLabelColorChange(color)}
            />
          ))}
        </div>

        <label className="field-label" htmlFor="stroke-width">
          Pen size
        </label>
        <input
          id="stroke-width"
          type="range"
          min="2"
          max="10"
          value={strokeWidth}
          onChange={(event) => onStrokeWidthChange(Number(event.target.value))}
        />
      </section>

      <section className="tool-section">
        <h2>Actions</h2>
        <div className="action-grid">
          <button type="button" title="Undo" onClick={onUndo} disabled={!hasLabels}>
            <Undo2 size={18} aria-hidden="true" />
            <span>Undo</span>
          </button>
          <button type="button" title="Reset crop" onClick={onResetCrop} disabled={!hasCrop}>
            <RotateCcw size={18} aria-hidden="true" />
            <span>Reset crop</span>
          </button>
          <button type="button" title="Clear labels" onClick={onClear} disabled={!hasLabels}>
            <Trash2 size={18} aria-hidden="true" />
            <span>Clear</span>
          </button>
          <button type="button" title="Download JSON" onClick={onExport}>
            <Download size={18} aria-hidden="true" />
            <span>Download JSON</span>
          </button>
        </div>
      </section>
    </aside>
  );
}
