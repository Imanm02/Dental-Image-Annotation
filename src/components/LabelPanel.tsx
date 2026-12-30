import { Eye, EyeOff, MousePointer2, Trash2 } from "lucide-react";
import type { LabelShape } from "../types/annotation";

type LabelPanelProps = {
  labels: LabelShape[];
  selectedLabelId: string | null;
  onSelectLabel: (id: string) => void;
  onEditLabel: (id: string) => void;
  onRenameLabel: (id: string, name: string) => void;
  onToggleLabel: (id: string) => void;
  onDeleteLabel: (id: string) => void;
};

export function LabelPanel({
  labels,
  selectedLabelId,
  onSelectLabel,
  onEditLabel,
  onRenameLabel,
  onToggleLabel,
  onDeleteLabel,
}: LabelPanelProps) {
  return (
    <section className="label-panel" aria-label="Saved labels">
      <div className="label-panel-heading">
        <div>
          <p className="panel-kicker">Review</p>
          <h2>Labels</h2>
        </div>
        <span>{labels.filter((label) => label.visible).length} visible</span>
      </div>

      {labels.length === 0 ? (
        <p className="empty-note">No labels yet</p>
      ) : (
        <ol className="label-list">
          {labels.map((label, index) => (
            <li
              key={label.id}
              className={[
                selectedLabelId === label.id ? "selected" : "",
                label.visible ? "" : "hidden",
              ]
                .filter(Boolean)
                .join(" ")}
              onClick={() => onSelectLabel(label.id)}
            >
              <span className="label-color" style={{ background: label.color }} />
              <div className="label-main">
                <div className="label-card-head">
                  <strong>{index + 1}. {label.name || "Untitled"}</strong>
                  <span className={label.visible ? "label-badge" : "label-badge muted"}>
                    {label.visible ? "Visible" : "Hidden"}
                  </span>
                </div>

                <label className="sr-only" htmlFor={`label-${label.id}`}>
                  Label name
                </label>
                <input
                  id={`label-${label.id}`}
                  value={label.name}
                  onChange={(event) => onRenameLabel(label.id, event.target.value)}
                  onClick={(event) => event.stopPropagation()}
                  maxLength={32}
                />

                <div className="label-metrics">
                  <span>
                    <strong>{label.points.length}</strong>
                    <small>Points</small>
                  </span>
                  <span>
                    <strong>
                      {Math.round(label.bounds.width)} x {Math.round(label.bounds.height)}
                    </strong>
                    <small>Bounds</small>
                  </span>
                </div>
              </div>

              <div className="label-actions">
                <button
                  type="button"
                  title="Edit outline"
                  aria-label="Edit outline"
                  disabled={!label.visible}
                  onClick={(event) => {
                    event.stopPropagation();
                    onEditLabel(label.id);
                  }}
                >
                  <MousePointer2 size={16} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  title={label.visible ? "Hide label" : "Show label"}
                  aria-label={label.visible ? "Hide label" : "Show label"}
                  onClick={(event) => {
                    event.stopPropagation();
                    onToggleLabel(label.id);
                  }}
                >
                  {label.visible ? (
                    <Eye size={16} aria-hidden="true" />
                  ) : (
                    <EyeOff size={16} aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  title="Delete label"
                  aria-label="Delete label"
                  onClick={(event) => {
                    event.stopPropagation();
                    onDeleteLabel(label.id);
                  }}
                >
                  <Trash2 size={16} aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
