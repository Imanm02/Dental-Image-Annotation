# Dental Image Annotation

I built this workbench for tracing regions on dental X-rays. I wanted to be able to change the crop or magnification without moving the saved outline off the source image. The app runs in the browser with React, TypeScript, and Vite.

![Desktop workbench showing two labeled teeth and an outline selected for editing](docs/screenshots/desktop.png)

## Try A Workspace

```bash
pnpm install --frozen-lockfile
pnpm dev
```

Use Node.js 24 and pnpm 11. Open the [sample workspace](docs/sample-annotations.json) with **Open JSON** to try two outlines on the built-in illustration. Use **Choose image** to start from a PNG, JPEG, WebP, GIF, BMP, or AVIF file up to 25 MiB and 64 megapixels.

1. Choose **Pen** and drag around a region to save a closed outline.
2. Use **Zoom in** and **Pan** for a closer view. **Fit image** restores the current frame; **Reset crop** restores the full image.
3. Choose **Edit points**, select an outline, and drag a point. You can also step through visible points with the arrow buttons, then focus the canvas and use the keyboard arrows to move a point. Hold Shift to move it by 10 image pixels.
4. Use **Download JSON** for a backup. **Open JSON** restores an export in place of the current workspace after the file and image pass validation.

<p align="center">
  <img src="docs/screenshots/mobile.png" alt="Phone layout showing the image and point controls before the settings" width="390">
</p>

## What JSON Keeps

| Field | Contents |
| --- | --- |
| `image` | Source image, original dimensions, and optional crop. An uploaded image is embedded; the built-in illustration is referenced by name and path. |
| `view` | Brightness and contrast. Zoom and pan are not saved. |
| `labels` | Points, bounding box, and visibility for each outline. `area` is the bounding box area in square pixels. |
| `summary` | Label counts, original dimensions, and the active crop. |

Points start at the top-left of the original image. Normalized points divide X and Y by the full image width and height. Neither cropping nor zooming changes that reference.

The app does not upload images. It keeps the last workspace in browser storage when space allows. An export can contain the original image even when a crop is active, so treat the JSON as you would the source file.

## Checks

```bash
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
```

GitHub Actions runs the unit tests, production build, and Chromium tests on `main` pushes and pull requests.
