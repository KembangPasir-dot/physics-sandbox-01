# GRAVITY YARD — 2D Physics Sandbox

[![make.fun](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/competition/best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/KembangPasir-dot/physics-sandbox-01/rank.svg)](https://make.fun/competition/best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/KembangPasir-dot/physics-sandbox-01/reward.svg)](https://make.fun/competition/best-physics-sandbox-game-20261129-0300)

**GRAVITY YARD** is a free-build 2D physics sandbox for the make.fun contest
`best-physics-sandbox-game-20261129-0300`. Build it. Break it. Blow it up.

## Play

Open `game/index.html` in a desktop browser, or serve it locally:

```sh
node serve.ts 4173
# then open http://localhost:4173/
```

No build step, no network requests — everything is vendored or synthesized.

## What you can do

- **Build freely** — spawn wood blocks, planks, steel balls, wheels, TNT,
  ropes and pins from the bottom toolbar. Click to place, drag to move.
- **Rotate & resize** — the selected part shows a rotate handle (drag the ↻
  circle); the mouse wheel resizes it.
- **Gravity controls** — a slider from −2× to +2× plus a Flip Gravity button
  that makes everything fall UP.
- **Play / pause / slow-mo** — freeze the yard or watch collapses at ¼ speed.
- **Undo & clear** — step back one part at a time, or wipe the yard clean.
- **Preset scenes** — Tower Siege (wrecking ball + TNT), Bridge Test (build a
  bridge over a real gap, roll the cart across), Domino Run (18 dominoes +
  push ball), Cannon Car (drive a car off the ramp).
- **TNT** — double-click a TNT crate (or hit it with the eraser) to detonate:
  radial blast, debris and smoke particles, synthesized boom.
- **Ropes** — pick the rope tool and click two points to string a rope.

## Tech

- Physics: **matter-js 0.20.0**, vendored under `game/vendor/matter.min.js`.
- Rendering: custom canvas renderer (`game/src/render.js`) — saturated
  colours, golden accent, visible wobble and collapse.
- Sounds: synthesized WebAudio (`game/src/audio.js`) — thuds, creaks, booms,
  clicks. No audio files.
- Source split by job: `config.js`, `physics.js`, `world.js`, `tools.js`,
  `toolbar.js`, `scenes.js`, `render.js`, `audio.js`, `shots.js`, `main.js`.

## Screenshots

Deterministic, seeded shots staged by `game/src/shots.js`:

| File | Shot |
| --- | --- |
| `screenshots/1-collapse.jpg` | Tower mid-collapse (`?shot=collapse&seed=1`) |
| `screenshots/2-motion.jpg` | Dominoes in motion (`?shot=motion&seed=1`) |
| `screenshots/3-build.jpg` | Bridge construction (`?shot=build&seed=1`) |
| `screenshots/4-vehicle.jpg` | Car mid-flight off the ramp (`?shot=vehicle&seed=1`) |

## Build the entry bundle

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` into the output directory and writes
`dossier.json` via `vendor/makefun-game.ts`.

## License

MIT — see `LICENSE`.
