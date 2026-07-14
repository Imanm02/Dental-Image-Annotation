import { useEffect, useMemo, useState } from "react";
import "./styles.css";
import { AnnotationCanvas } from "./components/AnnotationCanvas";
import { LabelPanel } from "./components/LabelPanel";
import { Toolbar } from "./components/Toolbar";
import { SAMPLE_IMAGE } from "./data/sampleImage";
import { DEFAULT_VIEW_SETTINGS } from "./data/viewSettings";
import { downloadAnnotations } from "./lib/download";
import { buildAnnotationExport } from "./lib/exportData";
import { getBounds } from "./lib/geometry";
import { loadSavedState, saveState } from "./lib/storage";
import type {
  AnnotatedImage,
  CropBox,
  ImageState,
  LabelShape,
  Point,
  ToolMode,
  ViewSettings,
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
  const [selectedLabelId, setSelectedLabelId] = useState<string | null>(null);
  const [viewSettings, setViewSettings] = useState<ViewSettings>(
    () => savedState?.viewSettings ?? DEFAULT_VIEW_SETTINGS,
  );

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
      viewSettings,
    });
  }, [activeCrop, labels, sourceImage, viewSettings]);

  function addLabel(points: Point[]) {
    const trimmedName = labelName.trim();
    const id = crypto.randomUUID();

    setLabels((currentLabels) => [
      ...currentLabels,
      {
        id,
        name: trimmedName.length > 0 ? trimmedName : "Tooth",
        color: labelColor,
        strokeWidth,
        visible: true,
        points,
        bounds: getBounds(points),
        createdAt: new Date().toISOString(),
      },
    ]);
    setSelectedLabelId(id);
  }

  function undoLastLabel() {
    setLabels((currentLabels) => currentLabels.slice(0, -1));
    setSelectedLabelId(null);
  }

  function resetWorkspace(nextImage: AnnotatedImage) {
    setSourceImage(nextImage);
    setActiveCrop(null);
    setLabels([]);
    setSelectedLabelId(null);
    setViewSettings(DEFAULT_VIEW_SETTINGS);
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
    downloadAnnotations(buildAnnotationExport(image, labels, viewSettings));
  }

  function renameLabel(id: string, name: string) {
    setLabels((currentLabels) =>
      currentLabels.map((label) => (label.id === id ? { ...label, name } : label)),
    );
  }

  function toggleLabel(id: string) {
    setLabels((currentLabels) =>
      currentLabels.map((label) =>
        label.id === id ? { ...label, visible: !label.visible } : label,
      ),
    );
  }

  function deleteLabel(id: string) {
    setLabels((currentLabels) => currentLabels.filter((label) => label.id !== id));
    setSelectedLabelId((currentId) => (currentId === id ? null : currentId));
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
          viewSettings={viewSettings}
          hasCrop={Boolean(activeCrop)}
          hasLabels={labels.length > 0}
          onToolChange={setTool}
          onLabelNameChange={setLabelName}
          onLabelColorChange={setLabelColor}
          onStrokeWidthChange={setStrokeWidth}
          onViewSettingsChange={setViewSettings}
          onResetView={() => setViewSettings(DEFAULT_VIEW_SETTINGS)}
          onImageSelect={handleImageSelect}
          onUseSample={() => resetWorkspace(SAMPLE_IMAGE)}
          onExport={exportLabels}
          onUndo={undoLastLabel}
          onClear={() => {
            setLabels([]);
            setSelectedLabelId(null);
          }}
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
            selectedLabelId={selectedLabelId}
            viewSettings={viewSettings}
            onAddLabel={addLabel}
          onCrop={setActiveCrop}
          onSelectLabel={setSelectedLabelId}
        />
      </section>

        <LabelPanel
          labels={labels}
          selectedLabelId={selectedLabelId}
          onSelectLabel={setSelectedLabelId}
          onRenameLabel={renameLabel}
          onToggleLabel={toggleLabel}
          onDeleteLabel={deleteLabel}
        />
      </div>
    </main>
  );
}

export default App;
