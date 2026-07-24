# CLAUDE.md — Goblin Ate My Bacon

## What this project is
A jam platformer (GMK Jam, theme "Countdown"). Full design in `docs/design.md` — READ IT FIRST every session. Design decisions in that doc are LOCKED; do not redesign mechanics, propose alternatives to locked rules, or add features not listed there. If something seems ambiguous, ask the human, don't invent.

## Stack (do not change)
- Phaser 3, plain JavaScript, no build tools, no TypeScript, no frameworks beyond Phaser.
- Levels authored in tools/editor.html (already written — do not rebuild it; small patches only if asked) and saved as JSON into assets/levels/. No Tiled, no tilemap plugins — level-loader.js parses the JSON directly.
- Runs via a local static server during dev; ships as a zipped folder to itch.io (editor and docs excluded from the zip).

## Project structure (keep it exactly this)
```
/index.html          — loads Phaser + all src files
/src/                — one file per module (player.js, coins.js, cannon.js, ...)
/assets/sprites/     — PNGs (human exports these; load whatever filename exists)
/assets/audio/       — music + sfx
/assets/levels/      — level-NN.json from the editor
/data/dialogue.json  — all game text, human-editable, never hardcode dialogue in JS
/tools/editor.html   — level editor (dev tool only, never shipped)
/docs/design.md      — the design doc (source of truth)
```

## Level JSON format (the editor writes this; the loader reads this; never change it)
```
{ "width": 30|60|90, "height": 17,
  "spawn": [tx, ty], "exit": [tx, ty],
  "tiles": [ 17 rows of width ints ] }
```
Tile codes: 0 empty · 1 brick (solid all sides) · 2 platform (solid from above only, jump-through from below) · 3 spike (hazard) · spawn/exit are tile coordinates, not in the tiles array. **Heart rule:** touching a hazard spends 1 heart and grants an invulnerability window — the window IS what a heart buys. It should be generous enough to sprint through the rest of a hazard section (~4–6 tiles at run speed; duration lives in config.js as a first-class tuning value). Player flashes gold during the window. Death only when hit at 0 hearts. Deliberate damage-boosting through hazards is intended play, not an exploit. Camera: fixed if width 30, horizontal follow if wider. Multiply tile coords by 32 for world pixels.

## Technical conventions (the contract — never deviate silently)
- **Canvas:** 960×540 logical resolution, Phaser Scale.FIT + CENTER_BOTH so it letterboxes cleanly in any browser and on itch.io.
- **Tile size: 32×32 px.** Everything in Tiled and the tileset image uses this grid. Non-negotiable — it anchors all other sizes.
- **Sprite frame sizes:** player 48×48 per frame (visual can be smaller inside the frame; physics body ~24×40, set in code). Dialogue portraits 96×96. UI icons 32×32. Props any size, multiples of 8 preferred.
- **Spritesheets:** horizontal strips, uniform frame size, no padding. e.g. player-walk.png = 4 frames side by side = 192×48. One animation per file.
- **Art style note:** chunky cartoon with thick outlines, drawn at target size (this is NOT low-res pixel art; no nearest-neighbor upscaling needed). Transparent PNG backgrounds.
- **Naming:** kebab-case everywhere. `player-walk.png`, `slot-goblin-idle.png`, `level-03.json`, `sfx-coin-spend.ogg`, `music-level-loop.ogg`. Levels zero-padded to two digits.
- **Audio:** .ogg preferred, .mp3 acceptable — load whichever exists, don't require both. Music loops seamlessly; SFX under 2 seconds.
- **Input:** Arrow keys AND WASD for movement (support both), Space/W/Up = jump, X or J = cannon mode (then arrows aim, hold jump-key charges power, release fires), E or Enter = interact/advance dialogue, Esc = bag menu / pause. Keyboard only — no gamepad, no touch.
- **Coordinates/physics:** Arcade Physics only (no Matter.js). Gravity and all feel numbers live in config.js.
- **Origin convention:** sprites use Phaser default origin (0.5, 0.5) unless a module documents otherwise.

## Workflow rules

1. Build in the module order listed in design.md section 3. ONE module per request. Do not scaffold ahead.
2. After every module: make sure the game runs and tell the human exactly what to playtest ("jump around, watch the coin counter").
3. Greybox first. Use colored rectangles until real PNGs exist in assets/sprites/, then swap by filename without changing logic.
4. Keep files small and single-purpose. No file over ~200 lines without asking.
5. All tunable numbers (jump force, gravity, coin counts, slot odds, exchange rate) live in one `src/config.js` so the human can tune feel without reading code.
6. Never delete or rewrite a working module wholesale — patch it.
7. Asset intake: when the human says "I added player.png (4-frame walk, 32x32 frames)", wire the load + animation. Never generate placeholder art files; rectangles are the placeholder.

## Definition of done (in order — earlier items outrank later ones)
1. Game boots, no console errors, playable start to finish
2. Levels 1–6 clearable in normal mode
3. Hardcore toggle works
4. Slot machine + bag exchange work
5. Dialogue plays from dialogue.json
6. Art + audio pass
7. Levels 7–10 (only if everything above is done)

## Known cut lines (if behind schedule, cut in this order)
levels 7–10 → landing roll animation → fancy slot odds (flat double-or-nothing OK) → mid-level bag menu → wall-jump.
