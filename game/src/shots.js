// The screenshot scenes behind ?shot=cover|kickoff|attack|fulltime.
// Each one plays the real rules forward from a fresh world, steered by
// a simple autopilot (dribble upfield, shoot close in, pass when
// pressed, press when defending), so the frame is what a real match
// looks like and the same seed always gives the same frame. The cover
// is a goal: the autopilot plays until RW 05 scores, and if the match
// will not give one up, a set piece near the box is tried instead.
import { PITCH, STEP } from './config.js';
import { EVENT_GOAL, EVENT_PASS } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const CY = PITCH.y + PITCH.height / 2;
const GOAL_X = PITCH.x + PITCH.width; // RW 05 attacks right

/** The autopilot's control for this frame, shaped like a human's input. */
function autopilot(world) {
  const state = world.state;
  const me = world.controlledPlayer();
  const ball = state.ball;
  const none = { x: 0, y: 0, sprint: false, pass: false, shoot: false, moving: false };
  if (!me) return none;
  let tx = me.x; let ty = me.y;
  let pass = false; let shoot = false; let sprint = false;
  if (ball.owner === me) {
    const distGoal = Math.abs(GOAL_X - me.x);
    tx = GOAL_X; ty = CY + (me.y - CY) * 0.3;
    sprint = distGoal > 300;
    if (distGoal < 180 && Math.abs(me.y - CY) < 160) shoot = true;
    else {
      let pressed = false;
      for (const q of state.players) {
        if (q.team !== 0 && Math.hypot(q.x - me.x, q.y - me.y) < 55) { pressed = true; break; }
      }
      if (pressed) pass = true;
    }
  } else if (ball.owner && ball.owner.team === 0) {
    tx = Math.min(PITCH.x + PITCH.width - 60, ball.x + 130);
    ty = me.homeY + (ball.y - CY) * 0.25;
  } else if (ball.owner) {
    tx = ball.owner.x; ty = ball.owner.y; sprint = true;
  } else {
    tx = ball.x; ty = ball.y; sprint = true;
  }
  const dx = tx - me.x; const dy = ty - me.y;
  const d = Math.hypot(dx, dy);
  if (d < 6) return { ...none, pass, shoot };
  return { x: dx / d, y: dy / d, sprint, pass, shoot, moving: true };
}

/** A dead-ball chance: the striker on the ball, 120px out, clock at 34'. */
function setPiece(world, attempt) {
  const state = world.state;
  world.reset();
  state.time = 56.7; // the clock reads 34:00
  const striker = state.players.find((p) => p.team === 0 && p.index === 3);
  const yOff = attempt % 2 === 0 ? 34 : -34;
  striker.x = GOAL_X - 142; striker.y = CY + yOff;
  striker.faceX = 1; striker.faceY = 0;
  state.ball.x = GOAL_X - 120; state.ball.y = CY + yOff;
  state.ball.owner = striker; state.ball.lastTouch = striker;
  state.ball.vx = 0; state.ball.vy = 0; state.ball.z = 0; state.ball.vz = 0;
  state.phase = 'play'; state.phaseTimer = 0;
}

/** Step the world with the autopilot for `seconds`, returning its events. */
function playFor(world, seconds) {
  let events = 0;
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    events |= world.step(STEP, autopilot(world));
    if (world.state.phase === 'fulltime') break;
  }
  return events;
}

/** Step with no input (a celebration, a kickoff pause) for `seconds`. */
function idleFor(world, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    world.step(STEP, { x: 0, y: 0, sprint: false, pass: false, shoot: false, moving: false });
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it
 * and the best score to show. Any other name is the title scene.
 */
export function stageShot(name, world) {
  const state = world.state;
  if (name === 'cover') {
    // First, a real match: play until RW 05 scores.
    world.reset();
    state.time = 20; // the clock reads 12:00 when play starts
    for (let i = 0; i < 150 / STEP; i += 1) {
      const before = state.score[0];
      const events = world.step(STEP, autopilot(world));
      if ((events & EVENT_GOAL) && state.score[0] > before) {
        idleFor(world, 1.0); // a second into the celebration
        return { screen: SCREEN_PLAY, best: state.score[0] };
      }
      if (state.phase === 'fulltime') break;
    }
    // No goal came: take set pieces until one does.
    for (let attempt = 0; attempt < 6; attempt += 1) {
      setPiece(world, attempt);
      for (let i = 0; i < 8 / STEP; i += 1) {
        const before = state.score[0];
        const events = world.step(STEP, autopilot(world));
        if ((events & EVENT_GOAL) && state.score[0] > before) {
          idleFor(world, 1.0);
          return { screen: SCREEN_PLAY, best: state.score[0] };
        }
        if (state.phase === 'fulltime') break;
      }
    }
    // Last resort: the best attacking frame the set piece gave.
    setPiece(world, 0);
    playFor(world, 3);
    return { screen: SCREEN_PLAY, best: state.score[0] };
  }
  if (name === 'attack') {
    // Mid-match, a pass in flight: play until a pass is made, then freeze.
    world.reset();
    state.time = 20;
    for (let i = 0; i < 45 / STEP; i += 1) {
      const events = world.step(STEP, autopilot(world));
      if (events & EVENT_PASS) {
        // Let the pass travel a beat so its trail reads.
        for (let j = 0; j < 12; j += 1) world.step(STEP, autopilot(world));
        return { screen: SCREEN_PLAY, best: state.score[0] };
      }
      if (state.phase === 'fulltime') break;
    }
    return { screen: SCREEN_PLAY, best: state.score[0] };
  }
  if (name === 'fulltime') {
    // A whole match, played out by the autopilot, to the whistle.
    // Kickoff pauses and goal celebrations slow the clock, so keep
    // stepping until the phase really is full time, not just a while.
    world.reset();
    for (let i = 0; i < 60 && world.state.phase !== 'fulltime'; i += 1) playFor(world, 10);
    return { screen: SCREEN_OVER, best: state.score[0] };
  }
  // kickoff / title: the teams in formation, the ball on the spot.
  world.reset();
  return { screen: SCREEN_TITLE, best: 0 };
}
