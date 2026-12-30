import { Crop, Hand, Maximize, PenTool, ZoomIn, ZoomOut } from "lucide-react";
import { MAX_ZOOM } from "../lib/viewport";
import type { ToolMode } from "../types/annotation";

const TOOLS = [
  { id: "pen", name: "Pen", Icon: PenTool },
  { id: "crop", name: "Crop", Icon: Crop },
  { id: "pan", name: "Pan", Icon: Hand },
] as const;

type CanvasControlsProps = {
  tool: ToolMode;
  zoom: number;
  onToolChange: (mode: ToolMode) => void;
  onZoom: (direction: -1 | 1) => void;
  onFit: () => void;
};

export function CanvasControls({ tool, zoom, onToolChange, onZoom, onFit }: CanvasControlsProps) {
  const percentage = Math.round(100 * zoom);

  return (
    <div className="canvas-controls">
      <div className="canvas-button-group" role="group" aria-label="Drawing tool">
        {TOOLS.map(({ id, name, Icon }) => (
          <button key={id} type="button" title={name} aria-label={name}
            aria-pressed={tool === id} onClick={() => onToolChange(id)}>
            <Icon size={18} aria-hidden="true" />
          </button>
        ))}
      </div>
      <div className="canvas-button-group zoom-controls" role="group" aria-label="Image zoom">
        <button type="button" title="Zoom out" aria-label="Zoom out" onClick={() => onZoom(-1)} disabled={percentage <= 100}>
          <ZoomOut size={18} aria-hidden="true" />
        </button>
        <output aria-label="Zoom level">{percentage}%</output>
        <button type="button" title="Zoom in" aria-label="Zoom in" onClick={() => onZoom(1)} disabled={percentage >= MAX_ZOOM * 100}>
          <ZoomIn size={18} aria-hidden="true" />
        </button>
        <button type="button" title="Fit image" aria-label="Fit image" onClick={onFit} disabled={percentage <= 100}>
          <Maximize size={18} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
