import type { AnnotationExport } from "../types/annotation";

export function downloadAnnotations(payload: AnnotationExport) {
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const safeName = payload.image.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

  link.href = url;
  link.download = `${safeName || "dental-image"}-labels.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
