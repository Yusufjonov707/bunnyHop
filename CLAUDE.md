# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

A CS2-style endless bunny-hop game. The entire game — HTML, CSS, and JS — lives in one file: `resources/index.html`. There is no build step, bundler, package.json, linter, or test suite. Neutralino only wraps that file as a desktop app.

## Commands

- **Run/play**: open `resources/index.html` directly in a browser.
- **Desktop build** (Neutralino, needs Node.js):
  ```sh
  npx @neutralinojs/neu update   # downloads runtime binaries into bin/
  npx @neutralinojs/neu build    # outputs exe/binaries into dist/
  ```
  The Windows exe (`dist/bhop_endless/bhop_endless-win_x64.exe`) must be shipped alongside `resources.neu`. `bin/` and `dist/` are gitignored.

Desktop app config is `neutralino.config.json` (window settings, binary name). `enableNativeAPI` is false — the game uses no Neutralino APIs, so browser and desktop behavior are identical.

## Architecture of `resources/index.html`

One `<script>` in sections, executed top to bottom:

- **Constants**: authentic Source-engine movement values in Source units (gravity 800, jump 301.993, 128-tick, air-accelerate cap 30). Changing these changes game feel — they are deliberately faithful to CS, not arbitrary tuning knobs.
- **State**: global player object `P` (position, velocity, yaw/pitch, ground flag) and `plats` array of axis-aligned box platforms. Coordinates: x = sideways, y = forward (course direction), z = up.
- **Course generation**: `genPlat()` appends platforms with difficulty scaling by index; the course extends ahead of the player and prunes behind (max 60 platforms). Best score persists in `localStorage.bhopBest`.
- **Physics** (`tick()`): fixed 1/128s timestep, accumulated in the rAF loop in `frame()`. Implements quake/CS ground friction, ground accelerate, and air accelerate (the air-strafe mechanic depends on the AIRCAP dot-product check). Collision is top-face only — there is no side collision; missing a platform means falling. Falling below `lowest-320` silently resets the run.
- **Renderer** (`render()`): software 3D on a 2D canvas — camera transform in `toCam()`, near-plane clipping + projection in `drawFace()`, platforms sorted far-to-near (painter's algorithm), distance fog via `fogMix()`. No WebGL, no libraries, no external assets.
- **Viewmodel** (`drawHands()`): the hand/karambit is pure screen-space canvas drawing layered after the 3D scene, animated by mouse sway, ground bob, and vertical velocity.

Pointer lock drives pause state: clicking starts and requests lock; losing lock (or Escape) pauses back to the overlay. The game must remain playable when pointer lock is unavailable (e.g. sandboxed iframe) — `start()` deliberately swallows lock failures.
