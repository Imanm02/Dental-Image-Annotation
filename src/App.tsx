import { useMemo, useState } from "react";
import "./styles.css";
import { AnnotationCanvas } from "./components/AnnotationCanvas";
import { Toolbar } from "./components/Toolbar";
import { SAMPLE_IMAGE } from "./data/sampleImage";
import { getBounds } from "./lib/geometry";
import type { CropBox, ImageState, LabelShape, Point, ToolMode } from "./types/annotation";

function App() {
  const [tool, setTool] = useState<ToolMode>("pen");
  const [labelName, setLabelName] = useState("Tooth");
  const [labelColor, setLabelColor] = useState("#e24b5b");
  const [strokeWidth, setStrokeWidth] = useState(4);
  const [activeCrop, setActiveCrop] = useState<CropBox | null>(null);
  const [labels, setLabels] = useState<LabelShape[]>([]);

  const image = useMemo<ImageState>(
    () => ({
      id: SAMPLE_IMAGE.id,
      name: SAMPLE_IMAGE.name,
      src: SAMPLE_IMAGE.src,
      naturalSize: {
        width: SAMPLE_IMAGE.width,
        height: SAMPLE_IMAGE.height,
      },
      activeCrop,
    }),
    [activeCrop],
  );

  function addLabel(points: Point[]) {
    const trimmedName = labelName.trim();

    setLabels((currentLabels) => [
      ...currentLabels,
      {
        id: crypto.randomUUID(),
        name: trimmedName.length > 0 ? trimmedName : "Tooth",
        color: labelColor,
        strokeWidth,
        points,
        bounds: getBounds(points),
        createdAt: new Date().toISOString(),
      },
    ]);
  }

  function undoLastLabel() {
    setLabels((currentLabels) => currentLabels.slice(0, -1));
  }

  return (
    <main className="app-shell">
      <header className="app-header">
        <div>
          <p className="eyebrow">Zharfa Front end Task</p>
          <h1>Dental image annotation</h1>
        </div>
        <div className="status-strip" aria-label="Annotation status">
          <span>{labels.length} labels</span>
          <span>{activeCrop ? "Crop on" : "Full image"}</span>
        </div>
      </header>

      <div className="annotation-layout">
        <Toolbar
          tool={tool}
          labelName={labelName}
          labelColor={labelColor}
          strokeWidth={strokeWidth}
          hasCrop={Boolean(activeCrop)}
          hasLabels={labels.length > 0}
          onToolChange={setTool}
          onLabelNameChange={setLabelName}
          onLabelColorChange={setLabelColor}
          onStrokeWidthChange={setStrokeWidth}
          onUndo={undoLastLabel}
          onClear={() => setLabels([])}
          onResetCrop={() => setActiveCrop(null)}
        />

        <section className="image-panel" aria-label="Image annotation area">
          <div className="panel-heading">
            <div>
              <h2>Image</h2>
              <p>{image.name}</p>
            </div>
            <span>{tool === "pen" ? "Draw label" : "Select crop"}</span>
          </div>

          <AnnotationCanvas
            image={image}
            labels={labels}
            tool={tool}
            onAddLabel={addLabel}
            onCrop={setActiveCrop}
          />
        </section>

        <section className="label-panel" aria-label="Saved labels">
          <h2>Labels</h2>
          {labels.length === 0 ? (
            <p className="empty-note">No labels yet</p>
          ) : (
            <ol className="label-list">
              {labels.map((label, index) => (
                <li key={label.id}>
                  <span className="label-color" style={{ background: label.color }} />
                  <div>
                    <strong>
                      {index + 1}. {label.name}
                    </strong>
                    <span>
                      {label.points.length} points, {Math.round(label.bounds.width)} x{" "}
                      {Math.round(label.bounds.height)}
                    </span>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </main>
  );
}

export default App;
