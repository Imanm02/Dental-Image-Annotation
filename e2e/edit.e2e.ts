import { expect, test } from "@playwright/test";
import { SAMPLE_IMAGE } from "../src/data/sampleImage";
import { canvas, downloadJSON, drawOnImage, screenPoint, uploadJSON } from "./workspace";

const outline = {
  id: "test-outline",
  name: "Tooth",
  color: "#e24b5b",
  strokeWidth: 4,
  visible: true,
  createdAt: "2026-01-01T00:00:00.000Z",
  points: [
    { x: 400, y: 270 }, { x: 555, y: 290 }, { x: 560, y: 410 }, { x: 420, y: 410 },
  ],
};

test("moves a chosen point with a drag and the keyboard", async ({ page }) => {
  await page.goto("/");
  await uploadJSON(page, { image: SAMPLE_IMAGE, labels: [outline] });
  await expect(page.getByText("Annotations opened.")).toBeVisible();
  await page.getByRole("button", { name: "Edit points" }).click();
  await drawOnImage(page, [{ x: 490, y: 350 }]);
  await expect(page.getByLabel("Selected point")).toHaveText("1 / 4");
  const handle = canvas(page).locator("[data-active-vertex]");
  const handleSize = () => handle.evaluate((element) => element.getBoundingClientRect().width);
  await expect.poll(handleSize).toBeCloseTo(11, 0);
  await page.getByRole("button", { name: "Next point" }).click();
  await expect(page.getByLabel("Selected point")).toHaveText("2 / 4");
  await page.getByRole("button", { name: "Zoom in" }).click();
  await expect.poll(handleSize).toBeCloseTo(11, 0);
  await drawOnImage(page, [outline.points[0], { x: 370, y: 245 }]);
  await expect(page.getByLabel("Selected point")).toHaveText("1 / 4");
  await expect(canvas(page)).toBeFocused();
  await page.keyboard.press("Shift+ArrowLeft");

  const changed = (await downloadJSON(page)).labels[0];
  expect(Math.abs(changed.points[0].x - 360)).toBeLessThan(2);
  expect(Math.abs(changed.points[0].y - 245)).toBeLessThan(2);
  expect(changed.points.slice(1)).toEqual(outline.points.slice(1));
  expect(changed.bounds.x).toBe(changed.points[0].x);
  expect(changed.bounds.y).toBe(changed.points[0].y);

  await page.reload();
  expect((await downloadJSON(page)).labels[0]).toEqual(changed);
  await page.getByRole("button", { name: "Hide label" }).click();
  await expect(page.getByRole("button", { name: "Edit outline" })).toBeDisabled();
});

test("Escape cancels a point drag without saving changes", async ({ page }) => {
  await page.goto("/");
  await uploadJSON(page, { image: SAMPLE_IMAGE, labels: [outline] });
  await page.getByRole("button", { name: "Edit outline" }).click();
  await canvas(page).scrollIntoViewIfNeeded();
  const start = await screenPoint(canvas(page), outline.points[0]);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x - 40, start.y - 25, { steps: 3 });
  await page.keyboard.press("Escape");
  await page.mouse.up();
  expect((await downloadJSON(page)).labels[0].points).toEqual(outline.points);
});

test.describe("phone workspace", () => {
  test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });

  test("moves an outline point by touch without horizontal overflow", async ({ page }) => {
    await page.goto("/");
    await uploadJSON(page, { image: SAMPLE_IMAGE, labels: [outline] });
    await page.getByRole("button", { name: "Edit outline" }).tap();
    await expect(page.getByLabel("Selected point")).toHaveText("1 / 4");
    await canvas(page).scrollIntoViewIfNeeded();
    const start = await screenPoint(canvas(page), outline.points[0]);
    const end = await screenPoint(canvas(page), { x: 310, y: 230 });
    const session = await page.context().newCDPSession(page);
    try {
      await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [start] });
      await session.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [end] });
      await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    } finally {
      await session.detach();
    }

    const moved = (await downloadJSON(page)).labels[0].points;
    expect(Math.abs(moved[0].x - 310)).toBeLessThan(5);
    expect(Math.abs(moved[0].y - 230)).toBeLessThan(5);
    expect(moved.slice(1)).toEqual(outline.points.slice(1));
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
    await page.evaluate(() => window.scrollTo(0, 0));
    const stage = (await canvas(page).boundingBox())!;
    expect(stage.y + stage.height).toBeLessThanOrEqual(844);

    await page.setViewportSize({ width: 320, height: 640 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });
});
