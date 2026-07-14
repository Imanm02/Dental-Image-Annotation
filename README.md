# Dental Image Annotation

I built this for the Zharfa front-end task. It is a single-page dental image labeling workspace where a dentist can load an image, adjust the x-ray view, draw closed label shapes, crop the working area, review labels, and download the coordinate data for model training later.

The app uses React, TypeScript, and Vite. I kept the data flow direct so the UI stays easy to change while the export stays tied to real image coordinates.

## Screens

### Desktop workspace

<img src="docs/screenshots/desktop.png" alt="Desktop dental annotation workspace" width="100%">

### Mobile layout

<p align="center">
  <img src="docs/screenshots/mobile.png" alt="Mobile dental annotation workspace" width="360">
</p>

## What I focused on

- A darker image stage so labels stand out on dental x-rays
- A left tool panel for image loading, view tuning, tools, label style, and actions
- A review panel with image details and editable label cards
- Select, rename, hide, show, and delete for each saved label
- Brightness and contrast controls that do not change saved coordinates
- JSON export with raw points, normalized points, bounds, crop data, and label state
- Local storage so work is not lost on refresh

## Run locally

```bash
pnpm install
pnpm dev
```

Production build:

```bash
pnpm build
```

The exported JSON keeps points in image coordinates, not screen coordinates. That means the labels still line up if the image is shown at another size.

