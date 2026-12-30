import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { downloadJSON, drawOnImage, uploadJSON } from "./workspace";

test("reopens an uploaded image and its labels after export and refresh", async ({ page }) => {
  const errors: Error[] = [];
  page.on("pageerror", (error) => errors.push(error));
  await page.goto("/");
  const image = await page.evaluate(async () => {
    const canvas = document.createElement("canvas");
    canvas.width = 250;
    canvas.height = 150;
    const context = canvas.getContext("2d")!;
    context.fillStyle = "#504e52";
    context.fillRect(0, 0, 250, 150);
    return canvas.toDataURL("image/png").split(",")[1];
  });
  await page.getByLabel("Choose image", { exact: true }).setInputFiles({
    name: "test-image.png",
    mimeType: "image/png",
    buffer: Buffer.from(image, "base64"),
  });
  await expect(page.getByText("Image opened.")).toBeVisible();
  await drawOnImage(page, [{ x: 32, y: 30 }, { x: 90, y: 28 }, { x: 100, y: 72 }, { x: 38, y: 69 }]);
  await page.getByRole("button", { name: "Hide label" }).click();
  await page.getByRole("slider", { name: "Brightness" }).press("ArrowRight");
  const payload = await downloadJSON(page);
  expect(payload.image.naturalSize).toEqual({ width: 250, height: 150 });
  expect(payload.labels[0].visible).toBe(false);

  await page.getByRole("button", { name: "Use sample" }).click();
  await expect(page.getByText("No labels yet")).toBeVisible();
  await uploadJSON(page, payload);
  await expect(page.getByText("Annotations opened.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Show label" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "Show label" })).toBeVisible();
  const restored = await downloadJSON(page);
  expect(restored.image).toEqual(payload.image);
  expect(restored.view).toEqual(payload.view);
  expect(restored.labels).toEqual(payload.labels);
  expect(errors).toEqual([]);
});

test("an invalid file leaves the current labels intact", async ({ page }) => {
  await page.goto("/");
  await drawOnImage(page, [{ x: 300, y: 220 }, { x: 400, y: 224 }, { x: 399, y: 340 }, { x: 290, y: 350 }]);
  const before = await downloadJSON(page);
  await uploadJSON(page, "{broken");
  await expect(page.getByRole("alert")).toHaveText("That file is not valid JSON.");
  await uploadJSON(page, { ...before, image: { ...before.image, src: "https://example.com/image.png" } });
  await expect(page.getByRole("alert")).toHaveText("The JSON must contain an embedded image or the built-in sample.");
  expect((await downloadJSON(page)).labels).toEqual(before.labels);
});

test("the README sample reopens and exports the same image and labels", async ({ page }) => {
  const sample = JSON.parse(await readFile(new URL("../docs/sample-annotations.json", import.meta.url), "utf8"));
  await page.goto("/");
  await uploadJSON(page, sample);
  await expect(page.getByText("Annotations opened.")).toBeVisible();

  const { exportedAt, ...restored } = await downloadJSON(page);
  expect(restored).toEqual({ image: sample.image, view: sample.view, summary: sample.summary, labels: sample.labels });
  expect(Number.isFinite(Date.parse(exportedAt))).toBe(true);
});
