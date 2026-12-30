import { expect, test } from "@playwright/test";
import { canvas, downloadJSON, drag, drawOnImage, screenPoint } from "./workspace";

test("zoom and pan preserve exported points and crop", async ({ page }) => {
  await page.goto("/");
  await canvas(page).scrollIntoViewIfNeeded();

  const top = await screenPoint(canvas(page), { x: 200, y: 0 });
  await drag(page, [
    { x: top.x, y: top.y - 30 }, { x: top.x + 50, y: top.y + 25 }, { x: top.x, y: top.y + 50 },
  ]);
  await expect(page.getByText("No labels yet")).toBeVisible();

  await drawOnImage(page, [{ x: 400, y: 290 }, { x: 530, y: 300 }, { x: 526, y: 420 }, { x: 405, y: 412 }]);
  const before = await downloadJSON(page);
  expect(before.labels).toHaveLength(1);
  expect(Math.abs(before.labels[0].points[0].x - 400)).toBeLessThan(2);
  expect(Math.abs(before.labels[0].points[0].y - 290)).toBeLessThan(2);

  await page.getByRole("button", { name: "Zoom in" }).click();
  await page.getByRole("button", { name: "Zoom in" }).click();
  await expect(page.getByLabel("Zoom level")).toHaveText("200%");
  await page.getByRole("button", { name: "Pan", exact: true }).click();
  await drawOnImage(page, [{ x: 600, y: 360 }, { x: 700, y: 430 }]);
  const view = (await canvas(page).getAttribute("viewBox"))!.split(" ").map(Number);
  expect(view[0]).toBeLessThan(210);
  expect(view[1]).toBeLessThan(120);

  const after = await downloadJSON(page);
  expect(after.labels).toEqual(before.labels);
  expect(after.image).toEqual(before.image);
  expect(after.view).toEqual(before.view);

  await page.getByRole("button", { name: "Pen", exact: true }).click();
  await drawOnImage(page, [{ x: 440, y: 330 }, { x: 475, y: 330 }, { x: 475, y: 375 }, { x: 440, y: 375 }]);
  const overlapped = await downloadJSON(page);
  expect(overlapped.labels).toHaveLength(2);
  expect(Math.abs(overlapped.labels[1].points[0].x - 440)).toBeLessThan(2);

  await page.getByRole("button", { name: "Fit image" }).click();
  await expect(canvas(page)).toHaveAttribute("viewBox", "0 0 1200 720");
});

test("crop stays in image space at zoom and clips the margins", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Zoom in" }).click();
  await page.getByRole("button", { name: "Crop", exact: true }).click();
  await drawOnImage(page, [{ x: 840, y: 510 }, { x: 360, y: 185 }]);
  const data = await downloadJSON(page);
  expect(data.image.activeCrop).not.toBeNull();
  expect(Math.abs(data.image.activeCrop!.x - 360)).toBeLessThan(2);
  expect(Math.abs(data.image.activeCrop!.height - 325)).toBeLessThan(2);
  await expect(page.getByLabel("Zoom level")).toHaveText("100%");

  const extent = canvas(page).locator("clipPath rect");
  expect(Number(await extent.getAttribute("x"))).toBeCloseTo(data.image.activeCrop!.x, 3);

  await page.getByRole("button", { name: "Zoom in" }).click();
  await page.getByRole("button", { name: "Reset crop" }).click();
  await expect(canvas(page)).toHaveAttribute("viewBox", "0 0 1200 720");
});
