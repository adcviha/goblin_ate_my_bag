// All tunable numbers — tweak feel here without reading other code.
// Version: 0.1.0

// Display
const GAME_WIDTH = 960;
const GAME_HEIGHT = 540;
const TILE_SIZE = 32;

// Player physics
const PLAYER_SPEED = 130;        // methodical walk
const GRAVITY = 1400;

// Charge jump — hand-rolled parabolic arc, Jump King style
const JUMP_ANGLE_DEG = 65;       // launch angle, mirrored by facing
const JUMP_CHARGE_TIME = 500;    // ms to reach full power
const JUMP_MIN_POWER = 220;      // min launch speed (quick tap)
const JUMP_MAX_POWER = 560;      // max launch speed (full charge)
const JUMP_ARC_GRAVITY = 1400;   // gravity used in arc (match GRAVITY)

// Apex bonus — timed air-jump at peak of arc
const APEX_WINDOW = 120;         // ms window around apex for bonus
const APEX_BONUS_MULT = 1.2;     // power multiplier per consecutive apex

// Ball mode — momentum-driven, physics-heavy
const BALL_ENTRY_COST = 1;       // coins to enter ball mode
const BALL_ACCEL = 600;
const BALL_DRAG = 200;
const BALL_MAX_SPEED = 380;
const BALL_BOUNCE = 0.5;
const BALL_RADIUS = 12;
const BALL_COLOR = 0xe07020;
const BALL_CHARGE_TIME = 450;
const BALL_JUMP_MIN_POWER = 200;
const BALL_JUMP_MAX_POWER = 540;

// Player sprite dimensions
const PLAYER_FRAME_WIDTH = 48;
const PLAYER_FRAME_HEIGHT = 48;
const PLAYER_BODY_WIDTH = 24;
const PLAYER_BODY_HEIGHT = 40;

// Hearts / hazards
const INVULN_DURATION = 900;     // ms invulnerability window

// Coin economy
const STARTING_COINS = 15;
const BAG_EXCHANGE_RATE = 2;

// Slot machine
const SLOT_ODDS_LOSE = 0.45;
const SLOT_ODDS_WIN_SMALL = 0.40;
const SLOT_MULTIPLIER_SMALL = 1.5;
const SLOT_ODDS_WIN_BIG = 0.15;
const SLOT_MULTIPLIER_BIG = 3.0;

// Camera
const CAMERA_LERP = 0.1;
