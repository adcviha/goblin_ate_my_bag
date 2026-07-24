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
  addSolidPlat(this, 300, surfY(3),  96);   // 3 tiles up
  addSolidPlat(this, 550, surfY(5),  96);   // 5 tiles up
  addSolidPlat(this, 200, surfY(7),  64);   // 7 tiles up

  addJumpThrough(this, 450, surfY(4),  120);
  addJumpThrough(this, 700, surfY(6),  100);

  // ---- spikes (ground-level strip, tile columns 22–26) ----
  createHazardGroup(this);
  for (let tx = 22; tx <= 26; tx++) addSpike(this, tx);

  // ---- debug grid (every 2 tiles) ----
  const grid = this.add.graphics();
  grid.setDepth(0);
  grid.lineStyle(1, 0x222222, 0.15);
  for (let x = 0; x <= GAME_WIDTH; x += TILE_SIZE * 2) {
    grid.beginPath(); grid.moveTo(x, 0); grid.lineTo(x, GAME_HEIGHT); grid.strokePath();
  }
  for (let y = 0; y <= GAME_HEIGHT; y += TILE_SIZE * 2) {
    grid.beginPath(); grid.moveTo(0, y); grid.lineTo(GAME_WIDTH, y); grid.strokePath();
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
    if (player.state === 'chargeJump') {
      info += ' ' + Math.round(player.chargeTime / JUMP_CHARGE_TIME * 100) + '%';
    } else if (player.state === 'ballCharge') {
      info += ' ' + Math.round(player.chargeTime / BALL_CHARGE_TIME * 100) + '%';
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
