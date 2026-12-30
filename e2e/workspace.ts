import type { Locator, Page } from "@playwright/test";
import type { AnnotationExport, Point } from "../src/types/annotation";

export const canvas = (page: Page) => page.locator("svg.annotation-canvas");

export async function screenPoint(target: Locator, point: Point) {
  return target.evaluate((element: SVGSVGElement, { x, y }) => {
    const mapped = new DOMPoint(x, y).matrixTransform(element.getScreenCTM()!);
    return { x: mapped.x, y: mapped.y };
  }, point);
}

export async function drag(page: Page, points: Point[]) {
  await page.mouse.move(points[0].x, points[0].y);
  await page.mouse.down();
  for (const point of points.slice(1)) await page.mouse.move(point.x, point.y, { steps: 4 });
  await page.mouse.up();
}

export async function drawOnImage(page: Page, points: Point[]) {
  const target = canvas(page);
  await target.scrollIntoViewIfNeeded();
  const positions = await Promise.all(points.map((point) => screenPoint(target, point)));
  await drag(page, positions);
}

export async function downloadJSON(page: Page): Promise<AnnotationExport> {
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download JSON" }).click();
  const download = await pending;
  const stream = await download.createReadStream();
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

export async function uploadJSON(page: Page, text: unknown) {
  await page.getByLabel("Open JSON", { exact: true }).setInputFiles({
    name: "workspace.json",
    mimeType: "application/json",
    buffer: Buffer.from(typeof text === "string" ? text : JSON.stringify(text)),
  });
}
