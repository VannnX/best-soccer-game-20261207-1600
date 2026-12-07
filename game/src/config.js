// TARKAM — Sepak Bola Kampung: every number that tunes the match.
// One place for the pitch, the teams, the clock and the feel, so a balance
// change is one edit here and never a hunt through the world or renderer.
export const STEP = 1 / 60;
export const BEST_KEY = 'tarkam-best-goals';

// The canvas is one fixed TV frame: 1280x720, drawn the same at every size.
export const VIEW = { width: 1280, height: 720 };

// The pitch sits inside the kampung night: dusk sky above, crowd below.
export const PITCH = {
  x: 36, y: 96, width: 1208, height: 528,
  goalDepth: 26, goalHalf: 62,
};
// A match is 150 real seconds; the clock shows it as 90 football minutes.
export const MATCH_SECONDS = 150;
export const CLOCK_SCALE = 90 / MATCH_SECONDS;

// The two kampung teams. RW = Rukun Warga, the neighbourhood unit:
// RW 05 in red, RW 07 in yellow. No commercial names anywhere.
export const TEAMS = [
  { name: 'RW 05', short: 'RW05', kit: '#e23b3b', trim: '#7d1010', shorts: '#ffffff', attacks: 1 },
  { name: 'RW 07', short: 'RW07', kit: '#f5c518', trim: '#8a6d00', shorts: '#1c2733', attacks: -1 },
];
export const TEAM_COUNT = 5; // 4 outfield + 1 goalkeeper, each side.

// How a player moves, tires and recovers. Sprint is fast and costly;
// a tired player is slow, so stamina rewards shaping a move, not chasing.
export const PLAYER = {
  radius: 15,
  speed: 185,
  sprintSpeed: 262,
  accel: 1500,
  staminaMax: 100,
  sprintDrain: 26,
  recover: 13,
  passCost: 4,
  shootCost: 8,
  tackleCooldown: 0.9,
};

// The ball: how hard a pass and a shot travel, and how quickly it stops.
export const BALL = {
  radius: 9,
  friction: 0.92, // per second, exponential
  passSpeed: 430,
  shootSpeed: 720,
  controlRadius: 26,
  stealRadius: 24,
  maxSpeed: 900,
};

// The goalkeeper: how far off his line he comes, and how fast he dives.
export const KEEPER = { rush: 46, speed: 215, reach: 34 };

// The crowd and the night around the pitch.
export const CROWD = { rows: 2, topY: 34, bottomY: 668, gap: 26 };
export const CELEBRATION_SECONDS = 2.2; // how long GOOOL! stays on screen
export const KICKOFF_PAUSE = 0.9; // seconds the whistle holds after a goal
