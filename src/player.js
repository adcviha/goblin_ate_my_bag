// Player module — Jump King-style charged jumps + ball mode physics.
// States: WALK, CHARGE_JUMP, JUMP_ARC, BALL, BALL_CHARGE, BALL_LAUNCH
// Walk jumps use hand-rolled parabolic arcs for deterministic precision.
// Ball mode uses Phaser Arcade Physics for momentum-driven chaos.

const STATE = { WALK: 'walk', CHARGE_JUMP: 'chargeJump', JUMP_ARC: 'jumpArc',
                BALL: 'ball', BALL_CHARGE: 'ballCharge', BALL_LAUNCH: 'ballLaunch' };

function createPlayer(scene, x, y) {
  const p = scene.add.rectangle(x, y, PLAYER_BODY_WIDTH, PLAYER_BODY_HEIGHT, 0x6ab04c);
  scene.physics.add.existing(p);
  p.body.setCollideWorldBounds(true);

  p.baseColor = 0x6ab04c;
  p.facing = 1;
  p.state = STATE.WALK;
  p.isInvuln = false;
  p.invulnTimer = 0;

  // charge
  p.chargeTime = 0;

  // arc flight
  p.arcOriginX = 0;
  p.arcOriginY = 0;
  p.arcTime = 0;
  p.arcVx = 0;
  p.arcVy = 0;
  p.apexTime = 0;
  p.apexChain = 0;

  // ball visuals
  p.ballGfx = scene.add.graphics();
  p.ballGfx.setDepth(5);
  p.ballGfx.setVisible(false);

  scene.physics.add.collider(p, platformGroup, null, platformProcess);
  return p;
}

// ---- input helpers ----

function jumpPressed() {
  return Phaser.Input.Keyboard.JustDown(cursors.space)
      || Phaser.Input.Keyboard.JustDown(cursors.up)
      || Phaser.Input.Keyboard.JustDown(wasd.up);
}
function jumpHeld() {
  return cursors.space.isDown || cursors.up.isDown || wasd.up.isDown;
}
function jumpReleased() {
  return Phaser.Input.Keyboard.JustUp(cursors.space)
      || Phaser.Input.Keyboard.JustUp(cursors.up)
      || Phaser.Input.Keyboard.JustUp(wasd.up);
}
function downHeld() {
  return cursors.down.isDown || wasd.down.isDown;
}
function downPressed() {
  return Phaser.Input.Keyboard.JustDown(cursors.down)
      || Phaser.Input.Keyboard.JustDown(wasd.down);
}

// ---- main update ----

function updatePlayer() {
  const body = player.body;
  const onGround = body.blocked.down || body.touching.down;

  // invuln flash
  if (player.isInvuln) {
    player.invulnTimer -= game.loop.delta;
    if (player.invulnTimer <= 0) {
      player.isInvuln = false;
      if (player.state === STATE.WALK) player.setFillStyle(player.baseColor);
    }
  }

  const moveDir = (cursors.left.isDown || wasd.left.isDown) ? -1
                : (cursors.right.isDown || wasd.right.isDown) ? 1 : 0;
  if (moveDir !== 0) player.facing = moveDir;

  switch (player.state) {
    case STATE.WALK:         updateWalk(moveDir, onGround); break;
    case STATE.CHARGE_JUMP:  updateChargeJump(moveDir, onGround); break;
    case STATE.JUMP_ARC:     updateJumpArc(moveDir, onGround); break;
    case STATE.BALL:         updateBall(moveDir, onGround); break;
    case STATE.BALL_CHARGE:  updateBallCharge(moveDir); break;
    case STATE.BALL_LAUNCH:  updateBallLaunch(onGround); break;
  }
}

// ===== WALK =====

function updateWalk(moveDir, onGround) {
  player.body.setVelocityX(moveDir * PLAYER_SPEED);

  // toggle ball mode on DOWN press (costs coin)
  if (downPressed() && coinState.ball > 0) {
    coinState.spend('ball');
    enterBall();
    return;
  }

  // press jump → start charging
  if (jumpPressed() && onGround && coinState.jump > 0) {
    player.state = STATE.CHARGE_JUMP;
    player.chargeTime = 0;
  }
}

// ===== CHARGE_JUMP (ground or air) =====

function updateChargeJump(moveDir, onGround) {
  // walk while charging (ground), steer while charging (air)
  player.body.setVelocityX(moveDir * PLAYER_SPEED);
  // gravity pulls naturally — no freeze

  if (jumpHeld()) {
    player.chargeTime += game.loop.delta;
    if (player.chargeTime > JUMP_CHARGE_TIME) player.chargeTime = JUMP_CHARGE_TIME;
    const t = player.chargeTime / JUMP_CHARGE_TIME;
    player.setScale(1 + t * 0.15, 1 - t * 0.25);
    const g = Math.floor(0xb0 + t * (0xff - 0xb0));
    player.setFillStyle((0x6a << 16) | (g << 8) | Math.floor(0x4c * (1 - t)));
  }

  if (jumpReleased()) {
    coinState.spend('jump');
    fireWalkJump();
  }
}

function fireWalkJump() {
  const t = Phaser.Math.Clamp(player.chargeTime / JUMP_CHARGE_TIME, 0.05, 1);
  const power = JUMP_MIN_POWER + t * (JUMP_MAX_POWER - JUMP_MIN_POWER);
  const bonus = Math.pow(APEX_BONUS_MULT, player.apexChain);
  const finalPower = power * bonus;

  const rad = Phaser.Math.DegToRad(JUMP_ANGLE_DEG);
  player.arcVx = Math.cos(rad) * finalPower * player.facing;
  player.arcVy = -Math.sin(rad) * finalPower;
  player.arcOriginX = player.x;
  player.arcOriginY = player.y;
  player.arcTime = 0;
  player.apexTime = -player.arcVy / JUMP_ARC_GRAVITY;
  player.apexChain = 0;

  player.state = STATE.JUMP_ARC;
  player.body.setVelocity(player.arcVx, player.arcVy);
  player.body.setAcceleration(0, JUMP_ARC_GRAVITY);
  player.body.setAllowGravity(false);
  player.setScale(1, 1);
  player.setFillStyle(player.baseColor);
}

// ===== JUMP_ARC =====

function updateJumpArc(moveDir, onGround) {
  player.arcTime += game.loop.delta / 1000;

  if (onGround && player.arcTime > 0.1) { landArc(); return; }
  if (player.body.blocked.left || player.body.blocked.right) { landArc(); return; }

  // air jump → charge mid-air (gravity continues, no freeze)
  if (jumpPressed() && coinState.jump > 0) {
    const dist = Math.abs(player.arcTime - player.apexTime);
    if (dist < APEX_WINDOW / 2000) {
      player.apexChain++;
      showApexFx();
    } else {
      player.apexChain = 0;
    }
    // transition to charge: keep current velocity, re-enable gravity
    player.state = STATE.CHARGE_JUMP;
    player.chargeTime = 0;
    player.body.setAcceleration(0, 0);
    player.body.setAllowGravity(true);
  }
}

function landArc() {
  player.state = STATE.WALK;
  player.apexChain = 0;
  player.body.setAcceleration(0, 0);
  player.body.setAllowGravity(true);
  player.body.setVelocity(0, 0);
  player.setScale(1, 1);
  player.setFillStyle(player.baseColor);
}

function showApexFx() {
  player.setFillStyle(0xffffff);
  player.setScale(1.3, 0.7);
  game.time.delayedCall(150, () => {
    if (player.state === STATE.JUMP_ARC || player.state === STATE.CHARGE_JUMP) {
      player.setFillStyle(player.baseColor);
      player.setScale(1, 1);
    }
  });
}

// ===== BALL =====

function enterBall() {
  player.state = STATE.BALL;
  player.setVisible(false);
  player.ballGfx.setPosition(player.x, player.y); // fix teleport: sync position immediately
  player.ballGfx.setVisible(true);
  player.body.setBounce(BALL_BOUNCE, BALL_BOUNCE);
  player.body.setMaxVelocity(BALL_MAX_SPEED, 99999);
}

function exitBall() {
  player.state = STATE.WALK;
  player.setVisible(true);
  player.ballGfx.setVisible(false);
  player.body.setBounce(0, 0);
  player.body.setMaxVelocity(99999, 99999);
  player.body.setAcceleration(0, 0);
  player.body.setDragX(0);
  player.setFillStyle(player.baseColor);
}

function updateBall(moveDir, onGround) {
  const body = player.body;

  if (moveDir !== 0) {
    body.setAccelerationX(moveDir * BALL_ACCEL);
    body.setDragX(0);
  } else {
    body.setAccelerationX(0);
    body.setDragX(BALL_DRAG);
  }

  // toggle back to walk on DOWN press (free)
  if (onGround && downPressed()) { exitBall(); return; }

  // charge jump from ball (costs coin)
  if (jumpPressed() && coinState.ball > 0) {
    coinState.spend('ball');
    player.state = STATE.BALL_CHARGE;
    player.chargeTime = 0;
    body.setAccelerationX(0);
    body.setDragX(0);
  }

  drawBall();
}

// ===== BALL_CHARGE =====

function updateBallCharge(moveDir) {
  // steer while charging (no freeze — gravity continues)
  if (moveDir !== 0) {
    player.body.setAccelerationX(moveDir * BALL_ACCEL);
    player.body.setDragX(0);
  } else {
    player.body.setAccelerationX(0);
    player.body.setDragX(BALL_DRAG);
  }

  if (jumpHeld()) {
    player.chargeTime += game.loop.delta;
    if (player.chargeTime > BALL_CHARGE_TIME) player.chargeTime = BALL_CHARGE_TIME;
  }
  if (jumpReleased()) fireBallJump();
  drawBall();
}

function fireBallJump() {
  const t = Phaser.Math.Clamp(player.chargeTime / BALL_CHARGE_TIME, 0.05, 1);
  const power = BALL_JUMP_MIN_POWER + t * (BALL_JUMP_MAX_POWER - BALL_JUMP_MIN_POWER);
  const rad = Phaser.Math.DegToRad(JUMP_ANGLE_DEG);

  player.arcVx = Math.cos(rad) * power * player.facing;
  player.arcVy = -Math.sin(rad) * power;
  player.arcTime = 0;

  player.state = STATE.BALL_LAUNCH;
  player.body.setVelocity(player.arcVx, player.arcVy);
  player.body.setAcceleration(0, JUMP_ARC_GRAVITY);
  player.body.setAllowGravity(false);
}

// ===== BALL_LAUNCH =====

function updateBallLaunch(onGround) {
  const body = player.body;
  player.arcTime += game.loop.delta / 1000;

  if (onGround && player.arcTime > 0.1) {
    if (downHeld()) {
      player.state = STATE.BALL;
      body.setAcceleration(0, 0);
      body.setAllowGravity(true);
      body.setVelocity(0, 0);
    } else {
      exitBall();
      body.setAllowGravity(true);
      body.setVelocity(0, 0);
    }
    return;
  }

  if (body.blocked.left || body.blocked.right) {
    if (downHeld()) { player.state = STATE.BALL; } else { exitBall(); }
    body.setAllowGravity(true);
    return;
  }

  // chain another ball jump mid-air (costs coin)
  if (jumpPressed() && coinState.ball > 0) {
    coinState.spend('ball');
    player.state = STATE.BALL_CHARGE;
    player.chargeTime = 0;
    body.setAcceleration(0, 0);
    body.setAllowGravity(true);
  }

  drawBall();
}

// ===== ball drawing =====

function drawBall() {
  const gfx = player.ballGfx;
  gfx.setPosition(player.x, player.y);
  gfx.clear();

  let color = BALL_COLOR;
  if (player.isInvuln) {
    color = Math.floor(player.invulnTimer / 100) % 2 === 0 ? 0xffd700 : BALL_COLOR;
  } else if (player.state === STATE.BALL_CHARGE) {
    const t = player.chargeTime / BALL_CHARGE_TIME;
    color = (Math.floor(0xe0 + (0xff - 0xe0) * t) << 16)
          | (Math.floor(0x70 + (0x50 - 0x70) * t) << 8)
          | Math.floor(0x20 * (1 - t));
  }

  const offY = PLAYER_BODY_HEIGHT / 2 - BALL_RADIUS;
  gfx.fillStyle(color, 1);
  gfx.fillCircle(0, offY, BALL_RADIUS);
  gfx.lineStyle(2, 0xffffff, 0.7);
  gfx.beginPath();
  gfx.moveTo(0, offY);
  gfx.lineTo(Math.cos(player.body.velocity.x * 0.04) * BALL_RADIUS, offY + Math.sin(player.body.velocity.x * 0.04) * BALL_RADIUS);
  gfx.strokePath();
}
