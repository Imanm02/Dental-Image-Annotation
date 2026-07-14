# Dental Image Annotation

I built this for the Zharfa front-end task. The goal is a one-page panel where a dentist can open a dental image, mark teeth or areas on it, crop into a smaller region, and save the label coordinates for model training later.

The app is written with React, TypeScript, and Vite. I kept the state small and direct so the UI can be changed without digging through a lot of setup code.

## Screenshots

![Desktop annotation workspace](docs/screenshots/desktop.png)

![Mobile annotation workspace](docs/screenshots/mobile.png)

## What works

- Draw closed labels with the pen tool
- Crop the visible image area with the crop tool
- Upload another dental image from the local machine
- Restore the sample image
- Select, rename, hide, or delete each label
- Tune brightness and contrast while keeping coordinates unchanged
- Undo the last label or clear all labels
- Save the current work in local storage
- Download labels as JSON with image size, crop data, bounds, point coordinates, and normalized points

## Run it

```bash
pnpm install
pnpm dev
```

For a production build:

```bash
pnpm build
```

The exported JSON keeps all points in image coordinates, not screen coordinates. That makes the output usable even if the canvas is shown at a different size.

