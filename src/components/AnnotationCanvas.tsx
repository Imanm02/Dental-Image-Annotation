import type { KeyboardEvent, PointerEvent as ReactPointerEvent } from "react";
import { useEffect, useId, useRef, useState } from "react";
import {
  clampPointToBox,
  distance,
  isMeaningfulBox,
  isMeaningfulPath,
  isPointInBox,
  normalizeBox,
} from "../lib/geometry";
import { panView, zoomView, ZOOM_STEP } from "../lib/viewport";
import { nearestVertex } from "../lib/vertices";
import type { CropBox, ImageState, LabelShape, Point, Size, ToolMode, ViewSettings } from "../types/annotation";
import { CanvasControls } from "./CanvasControls";

type CanvasPointerEvent = ReactPointerEvent<SVGSVGElement>;
type Draft = { pointerId: number } & (
  | { kind: "pen"; points: Point[] }
  | { kind: "crop"; start: Point; current: Point }
  | { kind: "pan"; start: Point; matrix: DOMMatrix; view: CropBox }
  | { kind: "vertex"; labelId: string; index: number; offset: Point; point: Point }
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
  onSelectLabel: (id: string | null) => void;
  onMoveVertex: (id: string, index: number, point: Point) => void;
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
  onSelectLabel, onMoveVertex,
}: AnnotationCanvasProps) {
  const clipId = useId();
  const canvasRef = useRef<SVGSVGElement | null>(null);
  const [canvasSize, setCanvasSize] = useState<Size | null>(null);
  const draftRef = useRef<Draft | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [viewport, setViewport] = useState<CropBox | null>(null);
  const [pointSelection, setPointSelection] = useState<{ labelId: string; index: number } | null>(null);
  const frame = image.activeCrop ?? { x: 0, y: 0, ...image.naturalSize };
  const view = viewport ?? frame;
  const zoom = frame.width / view.width;
  const screenUnit = canvasSize?.width && canvasSize.height
    ? Math.max(view.width / canvasSize.width, view.height / canvasSize.height)
    : 1;
  const draftCrop = draft?.kind === "crop" ? normalizeBox(draft.start, draft.current) : null;
  const editing = tool === "edit" ? labels.find((label) => label.id === selectedLabelId && label.visible) : undefined;
  const indices = editing?.points.flatMap((point, index) => isPointInBox(point, view) ? [index] : []) ?? [];
  const activeIndex = pointSelection?.labelId === editing?.id && pointSelection && indices.includes(pointSelection.index)
    ? pointSelection.index
    : indices[0];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setCanvasSize({ width, height });
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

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
    if (tool === "edit") {
      const radius = (event.pointerType === "touch" ? 18 : 12) * Math.hypot(matrix.a, matrix.b);
      const index = editing ? nearestVertex(editing.points, indices, point, radius) : -1;
      if (editing && index >= 0) {
        const vertex = editing.points[index];
        event.currentTarget.setPointerCapture(pointerId);
        event.currentTarget.focus({ preventScroll: true });
        setPointSelection({ labelId: editing.id, index });
        showDraft({ kind: "vertex", pointerId, labelId: editing.id, index, point: vertex,
          offset: { x: vertex.x - point.x, y: vertex.y - point.y } });
      } else if (event.target instanceof Element) {
        const id = event.target.closest("[data-outline]")?.getAttribute("data-outline") ?? null;
        setPointSelection(null);
        onSelectLabel(id);
      }
      return;
    }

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
    const point = current.kind === "vertex"
      ? clampPointToBox({ x: raw.x + current.offset.x, y: raw.y + current.offset.y }, view)
      : clampPointToBox(raw, view);

    if (current.kind === "pen") {
      const last = current.points[current.points.length - 1];
      const spacing = Math.min(3, view.width / 200);
      if (distance(last, point) >= spacing) showDraft({ ...current, points: [...current.points, point] });
    } else if (current.kind === "crop") {
      showDraft({ ...current, current: point });
    } else {
      showDraft({ ...current, point });
    }
  }

  function finishDraft(event: CanvasPointerEvent) {
    handlePointerMove(event);
    const current = draftRef.current;
    if (!current || current.pointerId !== event.pointerId) return;

    showDraft(null);
    if (current.kind === "pen" && isMeaningfulPath(current.points)) onAddLabel(current.points);
    if (current.kind === "vertex" && editing?.id === current.labelId) {
      onMoveVertex(current.labelId, current.index, current.point);
    }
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

  function stepPoint(direction: -1 | 1) {
    if (!editing || activeIndex === undefined) return;
    const index = indices[(indices.indexOf(activeIndex) + direction + indices.length) % indices.length];
    setPointSelection({ labelId: editing.id, index });
  }

  function handleKeyDown(event: KeyboardEvent<SVGSVGElement>) {
    if (event.key === "Escape" && draftRef.current) {
      showDraft(null);
      return;
    }
    if (draftRef.current || event.ctrlKey || event.metaKey || event.altKey) return;
    const step = event.shiftKey ? 10 : 1;
    const x = event.key === "ArrowLeft" ? -step : event.key === "ArrowRight" ? step : 0;
    const y = event.key === "ArrowUp" ? -step : event.key === "ArrowDown" ? step : 0;
    if (!x && !y) return;

    if (editing && activeIndex !== undefined) {
      event.preventDefault();
      const point = editing.points[activeIndex];
      onMoveVertex(editing.id, activeIndex, clampPointToBox({ x: point.x + x, y: point.y + y }, view));
    } else if (tool === "pan" && zoom > 1) {
      event.preventDefault();
      setViewport(panView(view, frame, { x: x * view.width / 16, y: y * view.height / 16 }));
    }
  }

  function displayPoint(label: LabelShape, index: number): Point {
    return draft?.kind === "vertex" && draft.labelId === label.id && draft.index === index
      ? draft.point
      : label.points[index];
  }

  const activePoint = editing && activeIndex !== undefined ? displayPoint(editing, activeIndex) : null;

  return (
    <div className="canvas-body">
      <CanvasControls tool={tool} zoom={zoom} onToolChange={changeTool} onZoom={changeZoom} onFit={() => {
        showDraft(null);
        setViewport(null);
      }} pointNavigation={tool === "edit" ? {
        index: activeIndex ?? -1,
        total: editing?.points.length ?? 0,
        countInView: indices.length,
        onStep: stepPoint,
      } : undefined} />
      <div className="canvas-frame">
        <div className="canvas-shell">
          <svg
            ref={canvasRef}
            className={`annotation-canvas tool-${tool}${draft?.kind === "pan" || draft?.kind === "vertex" ? " dragging" : ""}`}
            viewBox={`${view.x} ${view.y} ${view.width} ${view.height}`}
            role={tool === "edit" || tool === "pan" ? "group" : "img"}
            aria-label={tool === "edit" ? `Edit outline on ${image.name}` : tool === "pan" ? `Pan ${image.name}` : image.name}
            aria-keyshortcuts={tool === "edit" || tool === "pan" ? "ArrowUp ArrowDown ArrowLeft ArrowRight" : undefined}
            tabIndex={tool === "edit" || tool === "pan" ? 0 : undefined}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishDraft}
            onPointerCancel={cancelDraft}
            onLostPointerCapture={cancelDraft}
            onKeyDown={handleKeyDown}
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

              {labels.filter((label) => label.visible).map((label) => {
                const points = draft?.kind === "vertex" && draft.labelId === label.id
                  ? label.points.map((_, index) => displayPoint(label, index))
                  : label.points;
                const path = toPath(points);
                return (
                  <g key={label.id}>
                    {selectedLabelId === label.id && (
                      <path d={path} fill="none" stroke="#ffffff" strokeWidth={label.strokeWidth + 6}
                        strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                    )}
                    <path d={path} fill={label.color} fillOpacity="0.22" stroke={label.color}
                      strokeWidth={label.strokeWidth} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke"
                      data-outline={label.id} pointerEvents={tool === "edit" ? "visiblePainted" : "none"} />
                  </g>
                );
              })}

              {editing && indices.filter((index) => index !== activeIndex).map((index) => {
                const { x, y } = editing.points[index];
                return <circle key={index} cx={x} cy={y} r={2.75 * screenUnit} fill="#ffffff"
                  stroke="#1e3452" strokeWidth="1.25" vectorEffect="non-scaling-stroke" />;
              })}

              {activePoint && (
                <circle data-active-vertex="" aria-hidden="true" cx={activePoint.x} cy={activePoint.y}
                  r={5.5 * screenUnit} fill="#1167e8" stroke="#ffffff" strokeWidth="2" vectorEffect="non-scaling-stroke" />
              )}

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
