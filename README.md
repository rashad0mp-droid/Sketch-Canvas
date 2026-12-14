# Sketch canvas

A full-screen sketch and room-building app for interior ideas, for phone and PC. It has two modes.

## Sketch mode
- **Plan sheet:** pen, pencil, marker, colour wash, line, rectangle, circle, wall, door, window, dimension, arrow, text. Grid in 0.5 m, 1 m, 1 ft or 2 ft squares.
- **Iso sheet:** lines lock to the X (red), Y (green) and Z (blue) axes with live lengths; box tool with width, depth and height.
- **Eraser** (always on the toolbar):
  - *Rub out:* a square brush in S, M or L, like MS Paint.
  - *Box select:* drag left to right for a window (only items fully inside), right to left for crossing (anything touched), or tap one item.
- **Fill (paint bucket):** tap inside a closed room or shape to fill it with the current colour, Solid or Light. It flows around furniture outlines and stops at small gaps; tap a filled area again to change its colour.
- **Snaps:** endpoint (square), midpoint (triangle), intersection (X) and centre (circle) markers, with a magnifier above your finger on touch screens.
- Two fingers move and zoom. With a stylus, fingers only move the sheet (palm safe).

## Build mode (3D)
- One room model with two views: **Perspective** (one finger turns, two fingers move and zoom) and **Plan** (top view; one finger moves the sheet).
- Walls with thickness and height in cm, doors, windows, curtains, basic shapes and furniture blocks (sofa, bed, tables, chairs, wardrobe, drawer unit, TV unit, kitchen counter, bookshelf, rug, plant, lamp).
- Move with the X/Y/Z arrows or the centre dot. Size labels show on the selected object; tap one to type cm. Touch and hold an object to edit length, width, height, rotation, and wardrobe doors and drawers.
- 20 named colours and 13 named materials (woods, fabrics, tiles, marble, terrazzo, paints, concrete). Materials are drawn in code, so the app needs no image downloads.
- On a computer: left click selects, drag a selected object to move it, double-click to edit sizes. Right-drag turns the view with any tool active, wheel-click drag (or Shift-drag) moves it, wheel zooms. Walls can be drawn by clicking the start and each corner. Esc ends any tool and goes back to Select; a + cursor shows while a tool is on.
- Saved camera views with lens choice and eye level. Export adds a colour key so an image AI prompt can name each colour.

Both modes save on the device as you work and share a PNG.

## Live app
GitHub Pages serves the `main` branch: https://rashad0mp-droid.github.io/Sketch-Canvas/

## Deploy on Vercel
This is a static site with no build step.
1. In Vercel, choose **Add New > Project** and import this GitHub repository.
2. Framework preset: **Other**. Leave the build command empty. Output directory: the repository root (`.` or blank).
3. Deploy. Open the address on your phone and install it:
   - Android Chrome: menu > **Install app** (or Add to Home screen).
   - iPhone Safari: Share > **Add to Home Screen**.
   - PC Chrome or Edge: the install icon in the address bar.

After an update, open the app once with a connection; the service worker (`sw.js`) fetches the new files.

## Files
- `index.html`: the app shell and Sketch mode.
- `build.js`: Build mode, loaded when you first switch to it.
- `three.module.min.js`: three.js r170 (MIT licence, © three.js authors).
- `sw.js`, `manifest.json`, icons: install and offline support.
