import type { PointerEvent as ReactPointerEvent } from "react";
import { useMemo, useRef, useState } from "react";
import {
  clampPoint,
  distance,
  isMeaningfulBox,
  isMeaningfulPath,
  normalizeBox,
} from "../lib/geometry";
import type {
  CropBox,
  ImageState,
  LabelShape,
  Point,
  ToolMode,
  ViewSettings,
} from "../types/annotation";

type Draft =
  | {
      kind: "pen";
      pointerId: number;
      points: Point[];
    }
  | {
      kind: "crop";
      pointerId: number;
      start: Point;
      current: Point;
    };

type AnnotationCanvasProps = {
  image: ImageState;
  labels: LabelShape[];
  tool: ToolMode;
  selectedLabelId: string | null;
  viewSettings: ViewSettings;
  onAddLabel: (points: Point[]) => void;
  onCrop: (box: CropBox) => void;
  onSelectLabel: (id: string) => void;
};

function toPath(points: Point[], close = true) {
  if (points.length === 0) {
    return "";
  }

  const path = points.map((point) => `${point.x.toFixed(2)} ${point.y.toFixed(2)}`);

  return `M ${path.join(" L ")}${close ? " Z" : ""}`;
}

export function AnnotationCanvas({
  image,
  labels,
  tool,
  selectedLabelId,
  viewSettings,
  onAddLabel,
  onCrop,
  onSelectLabel,
}: AnnotationCanvasProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);

  const viewBox = useMemo<CropBox>(() => {
    return (
      image.activeCrop ?? {
        x: 0,
        y: 0,
        width: image.naturalSize.width,
        height: image.naturalSize.height,
      }
    );
  }, [image.activeCrop, image.naturalSize.height, image.naturalSize.width]);

  const draftCrop = draft?.kind === "crop" ? normalizeBox(draft.start, draft.current) : null;
  const draftPath = draft?.kind === "pen" ? toPath(draft.points, false) : "";

  function getPoint(event: ReactPointerEvent<SVGSVGElement>): Point {
    const svg = svgRef.current;

    if (!svg) {
      return { x: 0, y: 0 };
    }

    const rect = svg.getBoundingClientRect();
    const x = viewBox.x + ((event.clientX - rect.left) / rect.width) * viewBox.width;
    const y = viewBox.y + ((event.clientY - rect.top) / rect.height) * viewBox.height;

    return clampPoint({ x, y }, image.naturalSize);
  }

  function handlePointerDown(event: ReactPointerEvent<SVGSVGElement>) {
    if (event.button !== 0) {
      return;
    }

    event.currentTarget.setPointerCapture(event.pointerId);
    const point = getPoint(event);

    if (tool === "pen") {
      setDraft({
        kind: "pen",
        pointerId: event.pointerId,
        points: [point],
      });
      return;
    }

    setDraft({
      kind: "crop",
      pointerId: event.pointerId,
      start: point,
      current: point,
    });
  }

  function handlePointerMove(event: ReactPointerEvent<SVGSVGElement>) {
    if (!draft || draft.pointerId !== event.pointerId) {
      return;
    }

    const point = getPoint(event);

    if (draft.kind === "pen") {
      const lastPoint = draft.points[draft.points.length - 1];

      if (distance(lastPoint, point) < 3) {
        return;
      }

      setDraft({
        ...draft,
        points: [...draft.points, point],
      });
      return;
    }

    setDraft({
      ...draft,
      current: point,
    });
  }

  function finishDraft(event: ReactPointerEvent<SVGSVGElement>) {
    if (!draft || draft.pointerId !== event.pointerId) {
      return;
    }

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    if (draft.kind === "pen" && isMeaningfulPath(draft.points)) {
      onAddLabel(draft.points);
    }

    if (draft.kind === "crop") {
      const box = normalizeBox(draft.start, draft.current);

      if (isMeaningfulBox(box)) {
        onCrop(box);
      }
    }

    setDraft(null);
  }

  return (
    <div className="canvas-shell">
      <svg
        ref={svgRef}
        className="annotation-canvas"
        viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.width} ${viewBox.height}`}
        role="img"
        aria-label={image.name}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDraft}
        onPointerCancel={() => setDraft(null)}
      >
        <image
          href={image.src}
          x="0"
          y="0"
          width={image.naturalSize.width}
          height={image.naturalSize.height}
          preserveAspectRatio="none"
          style={{
            filter: `brightness(${viewSettings.brightness}%) contrast(${viewSettings.contrast}%)`,
          }}
        />

        {labels
          .filter((label) => label.visible)
          .map((label) => (
            <g key={label.id}>
              {selectedLabelId === label.id ? (
                <path
                  d={toPath(label.points)}
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth={label.strokeWidth + 6}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                  pointerEvents="none"
                />
              ) : null}
              <path
                d={toPath(label.points)}
                fill={label.color}
                fillOpacity="0.22"
                stroke={label.color}
                strokeWidth={label.strokeWidth}
                strokeLinejoin="round"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
                onPointerDown={(event) => event.stopPropagation()}
                onClick={(event) => {
                  event.stopPropagation();
                  onSelectLabel(label.id);
                }}
              />
            </g>
          ))}

        {draftPath ? (
          <path
            d={draftPath}
            fill="none"
            stroke="#f9f871"
            strokeWidth="3"
            strokeLinejoin="round"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        ) : null}

        {draftCrop ? (
          <rect
            x={draftCrop.x}
            y={draftCrop.y}
            width={draftCrop.width}
            height={draftCrop.height}
            fill="#38bdf8"
            fillOpacity="0.16"
            stroke="#38bdf8"
            strokeWidth="3"
            vectorEffect="non-scaling-stroke"
          />
        ) : null}
      </svg>
    </div>
  );
}
