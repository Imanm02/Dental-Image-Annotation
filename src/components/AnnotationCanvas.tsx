import type { PointerEvent as ReactPointerEvent } from "react";
import { useId, useRef, useState } from "react";
import {
  clampPointToBox,
  distance,
  isMeaningfulBox,
  isMeaningfulPath,
  isPointInBox,
  normalizeBox,
} from "../lib/geometry";
import { panView, zoomView, ZOOM_STEP } from "../lib/viewport";
import type { CropBox, ImageState, LabelShape, Point, ToolMode, ViewSettings } from "../types/annotation";
import { CanvasControls } from "./CanvasControls";

type CanvasPointerEvent = ReactPointerEvent<SVGSVGElement>;
type Draft = { pointerId: number } & (
  | { kind: "pen"; points: Point[] }
  | { kind: "crop"; start: Point; current: Point }
  | { kind: "pan"; start: Point; matrix: DOMMatrix; view: CropBox }
);

type AnnotationCanvasProps = {
  image: ImageState;
  labels: LabelShape[];
  tool: ToolMode;
  selectedLabelId: string | null;
  viewSettings: ViewSettings;
  onToolChange: (tool: ToolMode) => void;
  onAddLabel: (points: Point[]) => void;
  onCrop: (box: CropBox) => void;
};

function toPath(points: Point[], close = true) {
  if (points.length === 0) return "";
  return `M ${points.map(({ x, y }) => `${x.toFixed(2)} ${y.toFixed(2)}`).join(" L ")}${close ? " Z" : ""}`;
}

function toImagePoint(event: CanvasPointerEvent, matrix?: DOMMatrix): Point | undefined {
  const inverse = matrix ?? event.currentTarget.getScreenCTM()?.inverse();
  if (!inverse) return;
  const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(inverse);
  if (Number.isFinite(x) && Number.isFinite(y)) return { x, y };
}

export function AnnotationCanvas({
  image, labels, tool, selectedLabelId, viewSettings, onToolChange, onAddLabel, onCrop,
}: AnnotationCanvasProps) {
  const clipId = useId();
  const draftRef = useRef<Draft | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [viewport, setViewport] = useState<CropBox | null>(null);
  const frame = image.activeCrop ?? { x: 0, y: 0, ...image.naturalSize };
  const view = viewport ?? frame;
  const zoom = frame.width / view.width;
  const draftCrop = draft?.kind === "crop" ? normalizeBox(draft.start, draft.current) : null;

  function showDraft(next: Draft | null) {
    draftRef.current = next;
    setDraft(next);
  }

  function handlePointerDown(event: CanvasPointerEvent) {
    if (event.button !== 0 || draftRef.current) return;

    const matrix = event.currentTarget.getScreenCTM()?.inverse();
    if (!matrix) return;
    const point = toImagePoint(event, matrix);
    if (!point || !isPointInBox(point, view) || (tool === "pan" && zoom <= 1)) return;

    const pointerId = event.pointerId;
    event.currentTarget.setPointerCapture(pointerId);
    if (tool === "pen") showDraft({ kind: "pen", pointerId, points: [point] });
    if (tool === "crop") showDraft({ kind: "crop", pointerId, start: point, current: point });
    if (tool === "pan") showDraft({ kind: "pan", pointerId, start: point, matrix, view });
  }

  function handlePointerMove(event: CanvasPointerEvent) {
    const current = draftRef.current;
    if (!current || current.pointerId !== event.pointerId) return;

    if (current.kind === "pan") {
      // Keep the drag in the starting view's coordinate system as the view moves.
      const point = toImagePoint(event, current.matrix);
      if (point) {
        setViewport(panView(current.view, frame, { x: current.start.x - point.x, y: current.start.y - point.y }));
      }
      return;
    }

    const raw = toImagePoint(event);
    if (!raw) return;
    const point = clampPointToBox(raw, view);

    if (current.kind === "pen") {
      const last = current.points[current.points.length - 1];
      const spacing = Math.min(3, view.width / 200);
      if (distance(last, point) >= spacing) showDraft({ ...current, points: [...current.points, point] });
    } else {
      showDraft({ ...current, current: point });
    }
  }

  function finishDraft(event: CanvasPointerEvent) {
    handlePointerMove(event);
    const current = draftRef.current;
    if (!current || current.pointerId !== event.pointerId) return;

    showDraft(null);
    if (current.kind === "pen" && isMeaningfulPath(current.points)) onAddLabel(current.points);
    if (current.kind === "crop") {
      const box = normalizeBox(current.start, current.current);
      if (isMeaningfulBox(box)) onCrop(box);
    }
  }

  function cancelDraft(event: CanvasPointerEvent) {
    if (draftRef.current?.pointerId === event.pointerId) showDraft(null);
  }

  function changeTool(next: ToolMode) {
    showDraft(null);
    onToolChange(next);
  }

  function changeZoom(direction: -1 | 1) {
    showDraft(null);
    setViewport((current) => zoomView(current ?? frame, frame, ZOOM_STEP ** direction));
  }

  return (
    <div className="canvas-body">
      <CanvasControls tool={tool} zoom={zoom} onToolChange={changeTool} onZoom={changeZoom} onFit={() => {
        showDraft(null);
        setViewport(null);
      }} />
      <div className="canvas-frame">
        <div className="canvas-shell">
          <svg
            className={`annotation-canvas tool-${tool}${draft?.kind === "pan" ? " dragging" : ""}`}
            viewBox={`${view.x} ${view.y} ${view.width} ${view.height}`}
            role="img"
            aria-label={image.name}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishDraft}
            onPointerCancel={cancelDraft}
            onLostPointerCapture={cancelDraft}
          >
            <defs>
              <clipPath id={clipId}>
                <rect x={view.x} y={view.y} width={view.width} height={view.height} />
              </clipPath>
            </defs>
            <g clipPath={`url(#${clipId})`} pointerEvents="none">
              <image
                href={image.src}
                x="0"
                y="0"
                width={image.naturalSize.width}
                height={image.naturalSize.height}
                preserveAspectRatio="none"
                style={{ filter: `brightness(${viewSettings.brightness}%) contrast(${viewSettings.contrast}%)` }}
              />

              {labels.filter((label) => label.visible).map((label) => (
                <g key={label.id}>
                  {selectedLabelId === label.id && (
                    <path d={toPath(label.points)} fill="none" stroke="#ffffff" strokeWidth={label.strokeWidth + 6}
                      strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                  )}
                  <path d={toPath(label.points)} fill={label.color} fillOpacity="0.22" stroke={label.color}
                    strokeWidth={label.strokeWidth} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                </g>
              ))}

              {draft?.kind === "pen" && (
                <path d={toPath(draft.points, false)} fill="none" stroke="#f9f871" strokeWidth="3"
                  strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
              )}

              {draftCrop && (
                <rect x={draftCrop.x} y={draftCrop.y} width={draftCrop.width} height={draftCrop.height}
                  fill="#38bdf8" fillOpacity="0.16" stroke="#38bdf8" strokeWidth="3" vectorEffect="non-scaling-stroke" />
              )}
            </g>
          </svg>
        </div>
      </div>
    </div>
  );
}
