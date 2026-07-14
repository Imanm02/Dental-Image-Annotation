import { useEffect, useMemo, useState } from "react";
import "./styles.css";
import { AnnotationCanvas } from "./components/AnnotationCanvas";
import { Toolbar } from "./components/Toolbar";
import { SAMPLE_IMAGE } from "./data/sampleImage";
import { downloadAnnotations } from "./lib/download";
import { getBounds } from "./lib/geometry";
import { loadSavedState, saveState } from "./lib/storage";
import type {
  AnnotatedImage,
  CropBox,
  ImageState,
  LabelShape,
  Point,
  ToolMode,
} from "./types/annotation";

function App() {
  const [savedState] = useState(() => loadSavedState());
  const [tool, setTool] = useState<ToolMode>("pen");
  const [labelName, setLabelName] = useState("Tooth");
  const [labelColor, setLabelColor] = useState("#e24b5b");
  const [strokeWidth, setStrokeWidth] = useState(4);
  const [sourceImage, setSourceImage] = useState<AnnotatedImage>(
    () => savedState?.image ?? SAMPLE_IMAGE,
  );
  const [activeCrop, setActiveCrop] = useState<CropBox | null>(
    () => savedState?.activeCrop ?? null,
  );
  const [labels, setLabels] = useState<LabelShape[]>(() => savedState?.labels ?? []);

  const image = useMemo<ImageState>(
    () => ({
      ...sourceImage,
      activeCrop,
    }),
    [activeCrop, sourceImage],
  );

  useEffect(() => {
    saveState({
      image: sourceImage,
      activeCrop,
      labels,
    });
  }, [activeCrop, labels, sourceImage]);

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

  function resetWorkspace(nextImage: AnnotatedImage) {
    setSourceImage(nextImage);
    setActiveCrop(null);
    setLabels([]);
  }

  function handleImageSelect(file: File) {
    if (!file.type.startsWith("image/")) {
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      const src = String(reader.result);
      const imageElement = new window.Image();

      imageElement.onload = () => {
        resetWorkspace({
          id: crypto.randomUUID(),
          name: file.name,
          src,
          naturalSize: {
            width: imageElement.naturalWidth,
            height: imageElement.naturalHeight,
          },
        });
      };

      imageElement.src = src;
    };

    reader.readAsDataURL(file);
  }

  function exportLabels() {
    downloadAnnotations({
      image,
      labels,
      exportedAt: new Date().toISOString(),
    });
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
          imageName={sourceImage.name}
          hasCrop={Boolean(activeCrop)}
          hasLabels={labels.length > 0}
          onToolChange={setTool}
          onLabelNameChange={setLabelName}
          onLabelColorChange={setLabelColor}
          onStrokeWidthChange={setStrokeWidth}
          onImageSelect={handleImageSelect}
          onUseSample={() => resetWorkspace(SAMPLE_IMAGE)}
          onExport={exportLabels}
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
