// hazards.js — spike tiles + heart-check on death.
// Spikes are visual-only rectangles (no physics bodies) to avoid collision separation.
// Overlap is checked manually each frame via rectangle intersection.

let spikeList = [];

function createHazardGroup(_scene) {
  spikeList = [];
}

function addSpike(scene, tx, ty) {
  const px = tx * TILE_SIZE + TILE_SIZE / 2;
  // default: sit on top of the ground tile
  const py = ty !== undefined ? ty * TILE_SIZE + TILE_SIZE / 2 : GROUND_TOP - 5;
  const spike = scene.add.rectangle(px, py, TILE_SIZE - 4, 10, 0xc05050);
  spike.setDepth(1);
  spikeList.push(spike);
  return spike;
}

function checkHazardOverlaps() {
  if (!player || !player.body) return;
  if (player.isInvuln) return;

  const pb = player.body;
  for (const spike of spikeList) {
    const bounds = spike.getBounds();
    if (
      pb.x < bounds.right &&
      pb.x + pb.width > bounds.left &&
      pb.y < bounds.bottom &&
      pb.y + pb.height > bounds.top
    ) {
      onHitHazard();
      break;
    }
  }
}

function onHitHazard() {
  if (coinState.heart > 0) {
    coinState.spend('heart');
    player.isInvuln = true;
    player.invulnTimer = INVULN_DURATION;
  } else {
    playerDie();
  }
}

function playerDie() {
  coinState.refundLevel();
  // reset state to walk (handles death from any state including ball/arc)
  if (player.state !== 'walk') {
    if (player.ballGfx) player.ballGfx.setVisible(false);
    player.setVisible(true);
    player.body.setBounce(0, 0);
    player.body.setMaxVelocity(99999, 99999);
    player.body.setAcceleration(0, 0);
    player.body.setDragX(0);
    player.body.setAllowGravity(true);
    player.setScale(1, 1);
    player.setFillStyle(player.baseColor);
    player.state = 'walk';
    player.apexChain = 0;
  }
  player.body.reset(100, GROUND_TOP - PLAYER_BODY_HEIGHT / 2);
  player.isInvuln = true;
  player.invulnTimer = 400;
}
