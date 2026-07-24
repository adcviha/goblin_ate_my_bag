# GOBLIN ATE MY BACON
### GMK Jam — theme: "Countdown" — one-page design doc + production scaffold

---

## 1. THE PITCH (one sentence)
A goblin-and-castle flavored platformer where every action costs a coin from a finite persistent stash — budget your coins into Jump, Hearts, and Cannon before each level, and survive the goblin economy across 10 levels. (Title is vibes; narrative stays loose and open-ended.)

---

## 2. LOCKED RULES (do not reopen these)

**Economy**
- One currency: coins. Every ability use costs exactly 1 coin. No exceptions.
- Coins persist across the entire run (survivor rationing, roguelite).
- Before each level: ASSIGN SCREEN. Drag coins from the Bag of Holding into three ability bags: JUMP bag, HEART bag, CANNON bag.
- Unassigned coins stay in the Bag of Holding (savings).
- Mid-level bag access: open bag anytime, exchange rate is 2 bag coins → 1 ability coin (goblin commission). No other mid-level reassignment.
- Assigned-but-unspent coins return to the bag at level end.

**Verbs**
- WALK: free, always, infinite. The zero-coin state is "stranded but walking."
- JUMP: 1 coin per press. Works on ground, in air (infinite air-chain), and off walls. The pool IS the moveset — no upgrades.
- HEARTS: passive. Touch a hazard → spend 1 heart → gain an invulnerability window (the window IS the product: long enough to sprint through the rest of a hazard section, ~4–6 tiles). Hearts are route keys AND a skill verb — timing your hit and running the window is active play; deliberate damage-boosting is intended. Die only if hit at 0 hearts.
- CANNON: aim (angle nudge) → hold for power → launch on fixed arc. Mid-air: gentle steering that biases but never cancels momentum. Jump coins CAN be spent mid-flight to correct. Landing = auto roll/slide (animation + small momentum carry, no mechanics).

**Structure**
- Level 1: free play, infinite everything (tutorial-by-abundance).
- End of Level 1: GOBLIN THIEF steals your coins, leaves you a starting stash (~15). One title card + one sting. No mechanics.
- Loop for levels 2–10: Assign screen → Level → Slot machine (optional gamble) → next.
- Slot machine: bet any number of coins, one pull, simple odds (e.g., 45% lose bet, 40% win 1.5×, 15% win 3× — tune later). One screen, one button.
- Death mid-level, NORMAL mode: restart level, coins spent in THIS level are refunded to their bags (free retry; run pressure comes from slots and bag exchange).
- Death mid-level, HARDCORE mode: spent coins are gone forever. Same code path, one flag, one title-screen toggle. This is the self-imposed-challenge mode.
- Narrative: loose and vibes-driven, goblin + castle aesthetic. No required story beats; human writes all dialogue later.
- Dialogue: linear barks only (no branching, no choices). Bottom textbox + portrait + typewriter text, advance on keypress. Lines live in dialogue.json, editable without code. Likely speakers: thief, slot goblin, tutorial signs — final call is the human's.
- Run over: finish level 10, OR walk to a level exit with zero coins total (the soulful crawl always remains possible — design every level with a coin-free walking path to SOMEWHERE, even if it's just back to the exit sign that ends the run).

**Feel targets**
- Small numbers: normal player spends ~8–12 coins per level. All pools single/low-double digits. Mental math must be instant.
- Levels designed around one "reasonable" solution (~10 coins), physics generous enough that creative routes emerge for free. Do not curate the solution space.

---

## 3. MINIMUM CODE MODULES (build in this order)

Stack: **Phaser 3 + custom HTML editor for levels, itch.io upload.** Greybox rectangles until the art pass.

**Level pipeline (custom, no Tiled):** `tools/editor.html` — a click-to-paint grid editor (brick / jump-thru platform / spike / spawn / exit). Levels are fixed 17 tiles tall (one screen, no vertical scroll), width 30/60/90 tiles (camera follows horizontally past 30). Download as level-NN.json into assets/levels/ → game loads with plain JSON.parse and builds the tilemap. Brick sprite variants are auto-picked by position in code — no decoration painting needed. The editor is a dev tool only; it does not ship in the game.

1. **player.js** — walk, gravity, jump (with air-jump), wall detection. Standard Phaser platformer. *(Day 1)*
2. **coins.js** — the wallet object: bag + 3 pools, spend(), refund(), exchange(). ~50 lines. *(Day 1)*
3. **hazards.js** — spike tiles + heart-check on the death function (one if-statement). *(Day 1)*
4. **level-loader.js** — fetch level-NN.json, build static tile bodies (brick solid, platform one-way, spike overlap), place spawn + exit, restart. Plain JSON, no tilemap plugin. *(Day 2)*
5. **cannon.js** — aim arc preview (dotted line), power meter, launch impulse, air-steer force, landing roll trigger. THE ONLY RISKY MODULE. Timebox feel-tuning to 1 day, revisit at polish. *(Day 2–3)*
6. **assign-screen.js** — drag coins (or +/- buttons as fallback) into three bags, confirm button. *(Day 3)*
7. **slot-machine.js** — bet input, pull, result, ~an afternoon. *(Day 4)*
8. **bag-menu.js** — mid-level pause overlay, 2→1 exchange button. *(Day 4)*
9. **game-flow.js** — scene chain: title (with normal/hardcore toggle) → L1 → thief card → [assign → level → slots] × N → end screen. *(Day 4)*
9b. **dialogue.js** — textbox, portrait slot, typewriter effect, advance key; reads dialogue.json. *(Day 4, an afternoon)*
10. **save.js (stretch)** — localStorage NOT available if shipped as a Claude artifact, fine on itch.io. Only add if time; jam runs are one sitting anyway. *(cut line)*

---

## 4. ASSET LIST — SPRITES & ANIMATIONS (exact counts)

Style: chunky cartoon goblin, thick outlines, ~3–4 frames per animation max. Everything below is the COMPLETE art list.

**Player (goblin adventurer) — 7 animations**
- Idle (2–3 fr), Walk (4 fr), Jump rise (1 fr), Fall (1 fr), Hurt flash (1 fr + tint), Death poof (3 fr), Victory (2 fr)
- **Cannon flight = curled-ball single sprite, rotated by code.** Zero extra frames. Landing roll = the ball sprite spun on ground for 0.3s, then stand. This trick saves you a full animation set.

**Goblin Thief — 1 illustration**
- One title card image (thief grinning with your sack). Optional 2-frame idle if feeling fancy. No in-game sprite.

**Slot Machine Goblin — 1 screen**
- Machine illustration + 3 reel symbols (coin / skull / gem) + goblin operator (1–2 fr idle). Reels spin by code (scrolling the 3 symbols).

**World tileset (castle) — ~10 tiles**
- Stone floor (3 variants), castle wall, spike, exit door (2 fr: closed/open), background brick, torch (2 fr flicker, optional), banner + bone-pile props.

**Dialogue portraits — 3 pieces**
- Thief goblin face, slot goblin face, player goblin face. Static heads, one each.

**UI — ~8 pieces**
- Coin icon, the three bags (jump/heart/cannon — color-coded), Bag of Holding (bigger, fancier), heart icon, arc-dot for cannon aim, power meter bar, button frame.

**Total: roughly 25 small pieces.** Two focused art days.

---

## 5. AUDIO LIST (complete)

**Music (3 loops, ~45–60s each)**
1. Main level loop (sneaky goblin groove)
2. Assign/slot screen loop (marketplace, hurdy-gurdy energy)
3. Title/end jingle (can be a 10s sting)

**SFX (10)**
- Jump boing, coin spend *chink* (THE most important sound — it's the countdown made audible), cannon charge, cannon fire, landing roll thud, hurt/heart-pop, death poof, coin gain jingle, slot machine pull + reel stop, door open.

---

## 6. LEVEL LIST (build 1–6 first — cut line — then 7–10)

Rubric for every level: name the obstacle, then the jump answer, cannon answer, heart answer.

1. **The Free Ride** — playground, infinite coins, teaches all three verbs via signs. Ends at thief.
2. **First Rations** — gentle gaps + one small spike strip. Any build clears cheap. Teaches the math.
3. **The Toll Road** — the classic spike-pit level: jump over (4 coins) / cannon across (1 coin, hard aim) / hearts through (2 hearts). The thesis level.
4. **Low Ceiling** — jump country. Tight corridors kill cannon arcs; wall-jumps shine.
5. **The Big Empty** — cannon country. Huge gaps unjumpable by spam; aim or exchange at the bag.
6. **Goblin Gauntlet** — blended finale: ceiling section into gap section into spike maze. Ship here proudly. ← **CUT LINE: this is a complete game**
7–10. **Remix tier (only if time):** harder variants — moving hazards (one new code feature max), a coin-drought level, a "casino level" with a mid-level slot machine, final gauntlet. Menu says 10 only when 10 exist.

---

## 7. BUILD ORDER / SCHEDULE (adjust to jam length, keep the ORDER)

- **Day 1:** greybox player + coins + spikes. A rectangle jumping and spending coins = the game exists.
- **Day 2:** level loader + 2 greybox levels. Playtest the coin math immediately.
- **Day 3:** cannon (timeboxed) + assign screen. Now all three builds exist.
- **Day 4:** slot machine, bag menu, thief card, full game flow. **The game is mechanically complete.**
- **Day 5:** author levels 2–6 in greybox. Playtest, tune coin counts.
- **Day 6:** art pass + music. Swap rectangles for goblins.
- **Day 7:** SFX, juice (screen shake on cannon, coin particles), bugfix, itch.io upload. Levels 7–10 ONLY from surplus time.

**Cut lines, in order of what dies first if behind:** levels 7–10 → landing roll animation → slot machine odds variety (flat 50/50 double-or-nothing is fine) → mid-level bag menu (savings-only) → wall-jump. The last thing standing is: walk, jump, coins, spikes, hearts, cannon, 3 levels. That is still the game.

---

## 8. WHAT CLAUDE CODE NEEDS FROM YOU (prompt-ready asks)
- "Set up a Phaser 3 platformer, single HTML file, with a player that walks and jumps; each jump decrements a coin counter shown on screen."
- Then feed it modules in section-3 order, one at a time, playtesting between each.
- Give it this doc at the start of the session so it holds the whole design.
