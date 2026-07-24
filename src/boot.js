// Phaser game config + boot — greybox gym, 30×17 tile grid, 60fps fixed timestep.
// Version: 0.1.0

const GROUND_H = TILE_SIZE;          // 32px = 1 tile
const GROUND_TOP = GAME_HEIGHT - GROUND_H; // 508 — walking surface

const config = {
  type: Phaser.AUTO,
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: '#14121f',
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { y: GRAVITY },
      fixedStep: true,
      debug: false
    }
  },
  fps: {
    target: 60,
    forceSetTimeOut: false
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH
  },
  scene: { preload: preload, create: create, update: update }
};

let game = new Phaser.Game(config);

let player, cursors, wasd;
let platformGroup, coinState, hazardGroup;

function preload() {}

function create() {
  platformGroup = this.physics.add.staticGroup();

  // ---- ground (1 tile tall, full width) ----
  const ground = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT - GROUND_H / 2,
                                     GAME_WIDTH, GROUND_H, 0x5a4a3a);
  this.physics.add.existing(ground, true);
  platformGroup.add(ground);

  // ---- tile-aligned platforms ----
  // surface Y values are multiples of TILE_SIZE from ground top
  addSolidPlat(this, 160, surfY(3),  96);   // 3 tiles up, left side
  addSolidPlat(this, 400, surfY(2),  96);   // 2 tiles up, mid
  addSolidPlat(this, 640, surfY(4),  80);   // 4 tiles up, right
  addSolidPlat(this, 800, surfY(6),  64);   // 6 tiles up, high right

  addJumpThrough(this, 300, surfY(3),  140); // jump-through
  addJumpThrough(this, 560, surfY(5),  120);

  // ---- wall (column 26, from row 8 to ground) ----
  const wallH = 9 * TILE_SIZE; // rows 8-16
  const wallY = GROUND_TOP - wallH / 2;
  const wall = this.add.rectangle(26.5 * TILE_SIZE, wallY, 16, wallH, 0x5a4a3a);
  this.physics.add.existing(wall, true);
  platformGroup.add(wall);

  // ---- stair ramp (1-tile steps, left-to-right) ----
  addStairRamp(this, 9 * TILE_SIZE, GROUND_TOP, 6, TILE_SIZE, TILE_SIZE);

  // ---- spikes (ground-level strip, tile columns 22–26) ----
  createHazardGroup(this);
  for (let tx = 22; tx <= 26; tx++) addSpike(this, tx);

  // ---- height labels ----
  const labelStyle = { fontFamily: 'monospace', fontSize: '9px', color: '#888' };
  for (let tilesUp = 1; tilesUp <= 8; tilesUp++) {
    const y = surfY(tilesUp);
    this.add.text(4, y - 6, tilesUp + 't', labelStyle).setDepth(10);
    // subtle dashed line across screen at this height
    const dash = this.add.graphics();
    dash.setDepth(0);
    dash.lineStyle(1, 0x333333, 0.12);
    for (let dx = 0; dx < GAME_WIDTH; dx += 8) {
      dash.beginPath();
      dash.moveTo(dx, y);
      dash.lineTo(dx + 4, y);
      dash.strokePath();
    }
  }

  // ---- tile coord labels (light, every 2 tiles) ----
  for (let tx = 0; tx < 30; tx += 2) {
    for (let ty = 0; ty < 17; ty += 2) {
      this.add.text(tx * TILE_SIZE + 1, ty * TILE_SIZE + 1, tx + ',' + ty, {
        fontFamily: 'monospace', fontSize: '7px', color: '#2a2a2a'
      }).setDepth(200);
    }
  }

  // ---- input ----
  cursors = this.input.keyboard.createCursorKeys();
  wasd = this.input.keyboard.addKeys({
    up: Phaser.Input.Keyboard.KeyCodes.W,
    left: Phaser.Input.Keyboard.KeyCodes.A,
    down: Phaser.Input.Keyboard.KeyCodes.S,
    right: Phaser.Input.Keyboard.KeyCodes.D
  });

  // ---- player ----
  player = createPlayer(this, 60, GROUND_TOP - PLAYER_BODY_HEIGHT / 2);

  // ---- fixed camera ----
  this.cameras.main.setBounds(0, 0, GAME_WIDTH, GAME_HEIGHT);

  // ---- wallet (test mode: 99 everything) ----
  coinState = createWallet(400);
  coinState.assign('jump', 99);
  coinState.assign('heart', 99);
  coinState.assign('ball', 99);
  coinState.resetLevelTracking();

  // ---- HUD ----
  coinState.hudText = this.add.text(8, 8, '', {
    fontFamily: 'monospace', fontSize: '13px', color: '#e8e0d0'
  }).setScrollFactor(0).setDepth(100);
  updateCoinHUD();

  // ---- state debug ----
  player._debugText = this.add.text(GAME_WIDTH - 8, 8, '', {
    fontFamily: 'monospace', fontSize: '11px', color: '#888'
  }).setScrollFactor(0).setDepth(100).setOrigin(1, 0);
}

// surface Y for a platform N tiles above ground
function surfY(tilesUp) {
  return GROUND_TOP - tilesUp * TILE_SIZE;
}

function addSolidPlat(scene, x, y, w) {
  const plat = scene.add.rectangle(x, y, w, 10, 0x6a5a4a);
  scene.physics.add.existing(plat, true);
  platformGroup.add(plat);
}

function addJumpThrough(scene, x, y, w) {
  const plat = scene.add.rectangle(x, y, w, 8, 0x3a8e7e);
  scene.physics.add.existing(plat, true);
  plat.isOneWay = true;
  platformGroup.add(plat);
}

function addStairRamp(scene, startX, groundTop, steps, stepW, stepH) {
  for (let i = 0; i < steps; i++) {
    const rx = startX + i * stepW + stepW / 2;
    const ry = groundTop - i * stepH - stepH / 2;
    const rect = scene.add.rectangle(rx, ry, stepW, stepH, 0x5a4a3a);
    scene.physics.add.existing(rect, true);
    platformGroup.add(rect);
  }
}

function platformProcess(_player, plat) {
  if (!plat.isOneWay) return true;
  return player.body.velocity.y >= 0 && player.body.bottom <= plat.body.top + 6;
}

function update() {
  updatePlayer();
  checkHazardOverlaps();

  if (coinState && coinState.hudText) updateCoinHUD();

  if (player._debugText) {
    let info = player.state;
    if (player.state === 'chargeJump' || player.state === 'ballCharge') {
      info += ' ' + Math.round(player.chargeTime / JUMP_CHARGE_TIME * 100) + '%';
    }
    if (player.apexChain > 0) info += ' x' + player.apexChain;
    player._debugText.setText(info);
  }
}

function updateCoinHUD() {
  coinState.hudText.setText(
    'J:' + coinState.jump + '  H:' + coinState.heart + '  B:' + coinState.ball + '  Bag:' + coinState.bag
  );
}
