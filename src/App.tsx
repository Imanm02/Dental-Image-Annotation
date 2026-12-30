import { useEffect, useRef, useState } from "react";
import "./styles.css";
import { AnnotationCanvas } from "./components/AnnotationCanvas";
import { LabelPanel } from "./components/LabelPanel";
import { Toolbar } from "./components/Toolbar";
import { SAMPLE_IMAGE } from "./data/sampleImage";
import { DEFAULT_VIEW_SETTINGS } from "./data/viewSettings";
import { downloadAnnotations } from "./lib/download";
import { buildAnnotationExport } from "./lib/exportData";
import { getBounds } from "./lib/geometry";
import { MAX_JSON_BYTES, openLocalImage, readImageSize } from "./lib/imageFiles";
import { parseAnnotationExport } from "./lib/importData";
import { loadSavedState, saveState } from "./lib/storage";
import { moveVertex } from "./lib/vertices";
import type {
  Point,
  ToolMode,
  WorkspaceData,
} from "./types/annotation";

const DEFAULT_WORKSPACE: WorkspaceData = {
  image: SAMPLE_IMAGE,
  activeCrop: null,
  labels: [],
  viewSettings: DEFAULT_VIEW_SETTINGS,
};

function App() {
  const [savedState] = useState(() => loadSavedState());
  const [workspace, setWorkspace] = useState(() => savedState.data ?? DEFAULT_WORKSPACE);
  const [tool, setTool] = useState<ToolMode>("pen");
  const [labelName, setLabelName] = useState("Tooth");
  const [labelColor, setLabelColor] = useState("#e24b5b");
  const [strokeWidth, setStrokeWidth] = useState(4);
  const [selectedLabelId, setSelectedLabelId] = useState<string | null>(null);
  const [fileNotice, setFileNotice] = useState<{ text: string; error?: boolean } | null>(null);
  const [storageNotice, setStorageNotice] = useState(
    savedState.failed ? "The last workspace could not be restored." : "",
  );
  const [canvasRevision, setCanvasRevision] = useState(0);
  const fileRequest = useRef(0);

  const { image: sourceImage, activeCrop, labels, viewSettings } = workspace;
  const image = { ...sourceImage, activeCrop };
  const visibleLabelCount = labels.filter((label) => label.visible).length;
  const imageSizeLabel = `${image.naturalSize.width} x ${image.naturalSize.height}`;

  useEffect(() => {
    if (workspace === DEFAULT_WORKSPACE || workspace === savedState.data) {
      return;
    }
    setStorageNotice(saveState(workspace) ? "" : "Changes could not be saved in this browser. Download JSON before closing.");
  }, [savedState, workspace]);

  function addLabel(points: Point[]) {
    const trimmedName = labelName.trim();
    const id = crypto.randomUUID();
    const label = {
      id,
      name: trimmedName.length > 0 ? trimmedName : "Tooth",
      color: labelColor,
      strokeWidth,
      visible: true,
      points,
      bounds: getBounds(points),
      createdAt: new Date().toISOString(),
    };

    setWorkspace((current) => ({ ...current, labels: [...current.labels, label] }));
    setSelectedLabelId(id);
  }

  function undoLastLabel() {
    setWorkspace((current) => ({ ...current, labels: current.labels.slice(0, -1) }));
    setSelectedLabelId(null);
  }

  function replaceWorkspace(next: WorkspaceData) {
    setWorkspace(next);
    setSelectedLabelId(null);
    setTool("pen");
    setCanvasRevision((revision) => revision + 1);
  }

  async function openWorkspace(load: () => Promise<WorkspaceData>, notice: string) {
    const request = ++fileRequest.current;
    setFileNotice({ text: "Opening file..." });
    try {
      const next = await load();
      if (request === fileRequest.current) {
        replaceWorkspace(next);
        setFileNotice({ text: notice });
      }
    } catch (error) {
      if (request === fileRequest.current) {
        setFileNotice({ text: error instanceof Error ? error.message : "The file could not be opened.", error: true });
      }
    }
  }

  function importAnnotations(file: File) {
    return openWorkspace(async () => {
      if (file.size > MAX_JSON_BYTES) {
        throw new Error("Choose a JSON file no larger than 48 MiB.");
      }
      const next = parseAnnotationExport(await file.text());
      const size = await readImageSize(next.image.src);
      if (size.width !== next.image.naturalSize.width || size.height !== next.image.naturalSize.height) {
        throw new Error("The embedded image size does not match the JSON.");
      }
      return next;
    }, "Annotations opened.");
  }

  function exportLabels() {
    downloadAnnotations(buildAnnotationExport(image, labels, viewSettings));
  }

  function renameLabel(id: string, name: string) {
    setWorkspace((current) => ({
      ...current,
      labels: current.labels.map((label) => (label.id === id ? { ...label, name } : label)),
    }));
  }

  function toggleLabel(id: string) {
    setWorkspace((current) => ({
      ...current,
      labels: current.labels.map((label) =>
        label.id === id ? { ...label, visible: !label.visible } : label,
      ),
    }));
  }

  function deleteLabel(id: string) {
    setWorkspace((current) => ({ ...current, labels: current.labels.filter((label) => label.id !== id) }));
    setSelectedLabelId((currentId) => (currentId === id ? null : currentId));
  }

  return (
    <main className="app-shell">
      <header className="app-header">
        <div className="brand-area">
          <div className="brand-mark" aria-hidden="true">
            DI
          </div>
          <div>
            <p className="eyebrow">Dental labeling workbench</p>
            <h1>Dental Image Annotation</h1>
          </div>
        </div>

        <div className="status-strip" aria-label="Annotation status">
          <article>
            <span>Labels</span>
            <strong>{labels.length}</strong>
          </article>
          <article>
            <span>Visible</span>
            <strong>{visibleLabelCount}</strong>
          </article>
          <article>
            <span>View</span>
            <strong>{activeCrop ? "Crop" : "Full"}</strong>
          </article>
        </div>
      </header>

      <div className="annotation-layout">
        <Toolbar
          labelName={labelName}
          labelColor={labelColor}
          strokeWidth={strokeWidth}
          imageName={sourceImage.name}
          viewSettings={viewSettings}
          hasCrop={Boolean(activeCrop)}
          hasLabels={labels.length > 0}
          notice={fileNotice}
          onLabelNameChange={setLabelName}
          onLabelColorChange={setLabelColor}
          onStrokeWidthChange={setStrokeWidth}
          onViewSettingsChange={(next) => setWorkspace((current) => ({ ...current, viewSettings: next }))}
          onResetView={() => setWorkspace((current) => ({ ...current, viewSettings: DEFAULT_VIEW_SETTINGS }))}
          onImageSelect={(file) => openWorkspace(async () => ({
            ...DEFAULT_WORKSPACE,
            image: await openLocalImage(file),
          }), "Image opened.")}
          onUseSample={() => {
            fileRequest.current++;
            replaceWorkspace({ ...DEFAULT_WORKSPACE });
            setFileNotice(null);
          }}
          onImport={importAnnotations}
          onExport={exportLabels}
          onUndo={undoLastLabel}
          onClear={() => {
            setWorkspace((current) => ({ ...current, labels: [] }));
            setSelectedLabelId(null);
          }}
          onResetCrop={() => setWorkspace((current) => ({ ...current, activeCrop: null }))}
        />

        <section className="image-panel" aria-label="Image annotation area">
          <div className="panel-heading">
            <div>
              <p className="panel-kicker">Image workspace</p>
              <h2>{image.name}</h2>
            </div>
            <div className="workspace-meta" aria-label="Image details">
              <span>{imageSizeLabel}</span>
              <span>{viewSettings.contrast}% contrast</span>
            </div>
          </div>

          {storageNotice && <p className="storage-notice" role="alert">{storageNotice}</p>}

          <AnnotationCanvas
            key={`${canvasRevision}:${JSON.stringify(activeCrop)}`}
            image={image}
            labels={labels}
            tool={tool}
            selectedLabelId={selectedLabelId}
            viewSettings={viewSettings}
            onToolChange={setTool}
            onAddLabel={addLabel}
            onCrop={(box) => setWorkspace((current) => ({ ...current, activeCrop: box }))}
            onSelectLabel={setSelectedLabelId}
            onMoveVertex={(id, index, point) => setWorkspace((current) => ({
              ...current,
              labels: current.labels.map((label) => label.id === id ? moveVertex(label, index, point) : label),
            }))}
          />
        </section>

        <aside className="review-panel" aria-label="Review panel">
          <div className="review-card">
            <p className="panel-kicker">Current file</p>
            <h2>{image.name}</h2>
            <div className="review-grid">
              <span>Size</span>
              <strong>{imageSizeLabel}</strong>
              <span>Brightness</span>
              <strong>{viewSettings.brightness}%</strong>
              <span>Contrast</span>
              <strong>{viewSettings.contrast}%</strong>
              <span>Crop</span>
              <strong>{activeCrop ? "Active" : "None"}</strong>
            </div>
          </div>

          <LabelPanel
            labels={labels}
            selectedLabelId={selectedLabelId}
            onSelectLabel={setSelectedLabelId}
            onEditLabel={(id) => {
              setSelectedLabelId(id);
              setTool("edit");
            }}
            onRenameLabel={renameLabel}
            onToggleLabel={toggleLabel}
            onDeleteLabel={deleteLabel}
          />
        </aside>
      </div>
    </main>
  );
}

export default App;
