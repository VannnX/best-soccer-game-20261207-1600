// TARKAM's match: a 5-a-side street-football game on a walled kampung
// pitch (the low fence keeps the ball in play, futsal style, so there
// are no throw-ins and the game never stalls). One player is yours —
// the outfield red nearest the ball, switching as play moves — the rest
// are AI: teammates who make runs, opponents who press, and a keeper
// who tracks the ball and dives at shots. A match is 150 real seconds,
// shown as 90 football minutes, then the full-time whistle.
//
// step(dt, control) advances one fixed step. control is the human's
// move for this frame {x, y, sprint, pass, shoot}; the screenshots'
// autopilot builds the same shape from the world, so a staged scene
// is the real rules playing forward, never a posed picture.
import { BALL, CELEBRATION_SECONDS, CLOCK_SCALE, KEEPER, KICKOFF_PAUSE, MATCH_SECONDS, PITCH, PLAYER, TEAMS, TEAM_COUNT } from './config.js';

export const EVENT_GOAL = 1;
export const EVENT_OVER = 2;
export const EVENT_PASS = 4;
export const EVENT_SHOT = 8;
export const EVENT_SAVE = 16;
export const EVENT_KICKOFF = 32;

const GOAL_MOUTH = PITCH.goalHalf;
const CY = PITCH.y + PITCH.height / 2;
const CX = PITCH.x + PITCH.width / 2;

// Home spots as fractions of the pitch, for a team attacking right;
// a team attacking left mirrors them.
const HOME = [
  { fx: 0.02, fy: 0.50, role: 'gk' },
  { fx: 0.28, fy: 0.26, role: 'out' },
  { fx: 0.28, fy: 0.74, role: 'out' },
  { fx: 0.54, fy: 0.34, role: 'out' },
  { fx: 0.54, fy: 0.66, role: 'out' },
];

function homeSpot(team, index) {
  const h = HOME[index];
  const fx = TEAMS[team].attacks === 1 ? h.fx : 1 - h.fx;
  return { x: PITCH.x + fx * PITCH.width, y: PITCH.y + h.fy * PITCH.height, role: h.role };
}

function makePlayer(team, index) {
  const home = homeSpot(team, index);
  return {
    team, index, role: home.role,
    x: home.x, y: home.y, vx: 0, vy: 0,
    faceX: TEAMS[team].attacks, faceY: 0,
    stamina: PLAYER.staminaMax, tackleTimer: 0,
    homeX: home.x, homeY: home.y,
  };
}

export function createWorld(random) {
  const state = {
    time: 0, score: [0, 0], phase: 'kickoff', phaseTimer: KICKOFF_PAUSE,
    kickoffTeam: 0, players: [], ball: null, celebrate: null,
    crowdExcite: 0.15, shake: 0, goals: [], best: 0,
  };
  for (let t = 0; t < 2; t += 1) {
    for (let i = 0; i < TEAM_COUNT; i += 1) state.players.push(makePlayer(t, i));
  }
  state.ball = { x: CX, y: CY, vx: 0, vy: 0, z: 0, vz: 0, owner: null, lastTouch: null };

  function reset() {
    state.time = 0; state.score = [0, 0]; state.phase = 'kickoff';
    state.phaseTimer = KICKOFF_PAUSE; state.kickoffTeam = 0;
    state.celebrate = null; state.crowdExcite = 0.15; state.shake = 0; state.goals = [];
    for (const p of state.players) {
      p.x = p.homeX; p.y = p.homeY; p.vx = 0; p.vy = 0;
      p.faceX = TEAMS[p.team].attacks; p.faceY = 0;
      p.stamina = PLAYER.staminaMax; p.tackleTimer = 0;
    }
    state.ball.x = CX; state.ball.y = CY; state.ball.vx = 0; state.ball.vy = 0;
    state.ball.z = 0; state.ball.vz = 0; state.ball.owner = null; state.ball.lastTouch = null;
    placeKickoff(0);
  }

  /** Put the kicking team's striker on the ball and everyone else home. */
  function placeKickoff(team) {
    state.kickoffTeam = team;
    for (const p of state.players) {
      p.x = p.homeX; p.y = p.homeY; p.vx = 0; p.vy = 0;
    }
    const striker = state.players.find((p) => p.team === team && p.index === 3);
    striker.x = CX - TEAMS[team].attacks * 26; striker.y = CY;
    striker.faceX = TEAMS[team].attacks; striker.faceY = 0;
    state.ball.x = CX; state.ball.y = CY; state.ball.vx = 0; state.ball.vy = 0;
    state.ball.z = 0; state.ball.vz = 0; state.ball.owner = striker; state.ball.lastTouch = striker;
  }

  /** The red outfield player nearest the ball: the one you control. */
  function controlledPlayer() {
    let best = null; let bestD = Infinity;
    for (const p of state.players) {
      if (p.team !== 0 || p.role === 'gk') continue;
      const d = Math.hypot(p.x - state.ball.x, p.y - state.ball.y);
      if (d < bestD) { bestD = d; best = p; }
    }
    return best;
  }

  function teamHasBall(team) {
    return state.ball.owner !== null && state.ball.owner.team === team;
  }

  function moveToward(p, tx, ty, speed, dt) {
    const dx = tx - p.x; const dy = ty - p.y;
    const d = Math.hypot(dx, dy);
    if (d < 4) { p.vx *= 0.8; p.vy *= 0.8; return; }
    const want = Math.min(speed, d * 4);
    p.vx += ((dx / d) * want - p.vx) * Math.min(1, 10 * dt);
    p.vy += ((dy / d) * want - p.vy) * Math.min(1, 10 * dt);
    if (Math.hypot(p.vx, p.vy) > 2) { p.faceX = p.vx / Math.hypot(p.vx, p.vy); p.faceY = p.vy / Math.hypot(p.vx, p.vy); }
  }

  function integrate(p, dt) {
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.x = Math.max(PITCH.x + PLAYER.radius, Math.min(PITCH.x + PITCH.width - PLAYER.radius, p.x));
    p.y = Math.max(PITCH.y + PLAYER.radius, Math.min(PITCH.y + PITCH.height - PLAYER.radius, p.y));
    if (p.tackleTimer > 0) p.tackleTimer -= dt;
  }

  /** The best pass target: a teammate ahead of the passer, in a lane. */
  function passTarget(passer) {
    const mates = state.players.filter((p) => p.team === passer.team && p !== passer && p.role === 'out');
    let best = null; let bestScore = -Infinity;
    for (const m of mates) {
      const dx = m.x - passer.x; const dy = m.y - passer.y;
      const d = Math.hypot(dx, dy);
      const forward = (dx * passer.faceX + dy * passer.faceY) / (d || 1);
      const attack = (dx * TEAMS[passer.team].attacks) / (d || 1);
      const score = forward * 2 + attack * 1.5 - d / 500;
      if (score > bestScore) { bestScore = score; best = m; }
    }
    return best;
  }

  function doPass(passer) {
    const target = passTarget(passer);
    if (!target || passer.stamina < PLAYER.passCost) return 0;
    const dx = target.x - passer.x; const dy = target.y - passer.y;
    const d = Math.hypot(dx, dy) || 1;
    const lead = 0.25; // pass ahead of a running mate
    const tx = target.x + target.vx * lead; const ty = target.y + target.vy * lead;
    const tdx = tx - passer.x; const tdy = ty - passer.y;
    const td = Math.hypot(tdx, tdy) || 1;
    state.ball.vx = (tdx / td) * BALL.passSpeed;
    state.ball.vy = (tdy / td) * BALL.passSpeed;
    state.ball.z = 0; state.ball.vz = 0;
    state.ball.owner = null; state.ball.lastTouch = passer;
    passer.stamina -= PLAYER.passCost;
    return EVENT_PASS;
  }

  function doShoot(shooter) {
    if (shooter.stamina < PLAYER.shootCost) return 0;
    const team = TEAMS[shooter.team];
    const goalX = team.attacks === 1 ? PITCH.x + PITCH.width : PITCH.x;
    const corner = random.pick([-1, 1]);
    const aimY = CY + corner * GOAL_MOUTH * 0.62 + random.range(-8, 8);
    const dx = goalX - shooter.x; const dy = aimY - shooter.y;
    const d = Math.hypot(dx, dy) || 1;
    state.ball.vx = (dx / d) * BALL.shootSpeed;
    state.ball.vy = (dy / d) * BALL.shootSpeed;
    state.ball.z = 0.12; state.ball.vz = 1.5; // the shot rises off the boot
    state.ball.owner = null; state.ball.lastTouch = shooter;
    shooter.stamina -= PLAYER.shootCost;
    state.crowdExcite = Math.min(1, state.crowdExcite + 0.25);
    return EVENT_SHOT;
  }

  /** A defender's tackle: win the ball, or it pops loose. */
  function trySteal(defender) {
    const carrier = state.ball.owner;
    if (!carrier || carrier.team === defender.team || defender.tackleTimer > 0) return false;
    if (Math.hypot(defender.x - carrier.x, defender.y - carrier.y) > BALL.stealRadius + PLAYER.radius) return false;
    defender.tackleTimer = PLAYER.tackleCooldown;
    if (random.next() < 0.72) {
      state.ball.owner = defender; state.ball.lastTouch = defender;
      state.ball.vx = 0; state.ball.vy = 0; state.ball.z = 0; state.ball.vz = 0;
      return true;
    }
    // Loose ball: it squirts away from the tackle.
    const dx = state.ball.x - defender.x; const dy = state.ball.y - defender.y;
    const d = Math.hypot(dx, dy) || 1;
    state.ball.owner = null;
    state.ball.vx = (dx / d) * 260; state.ball.vy = (dy / d) * 260;
    return true;
  }

  function goalScored(team) {
    state.score[team] += 1;
    state.goals.push({ team, minute: Math.floor(state.time * CLOCK_SCALE) });
    state.phase = 'goal'; state.phaseTimer = CELEBRATION_SECONDS;
    state.celebrate = { team, timer: CELEBRATION_SECONDS };
    state.crowdExcite = 1; state.shake = 11;
    state.ball.vx = 0; state.ball.vy = 0; state.ball.z = 0; state.ball.vz = 0;
    return EVENT_GOAL;
  }

  function stepPlay(dt, control) {
    let events = 0;
    state.time += dt;
    state.crowdExcite = Math.max(0.12, state.crowdExcite - dt * 0.06);
    state.shake = Math.max(0, state.shake - dt * 22);

    const me = controlledPlayer();
    const ball = state.ball;

    // --- the human's player ---
    if (me) {
      const tired = me.stamina < 20;
      const top = (control.sprint && me.stamina > 0 ? PLAYER.sprintSpeed : PLAYER.speed) * (tired ? 0.72 : 1);
      const carrying = ball.owner === me;
      const cap = carrying ? top * 0.92 : top;
      const tx = me.x + control.x * 40; const ty = me.y + control.y * 40;
      if (control.moving) moveToward(me, tx, ty, cap, dt);
      else { me.vx *= 0.82; me.vy *= 0.82; }
      if (control.sprint && control.moving) me.stamina = Math.max(0, me.stamina - PLAYER.sprintDrain * dt);
      else me.stamina = Math.min(PLAYER.staminaMax, me.stamina + PLAYER.recover * dt);
      if (ball.owner === me) {
        if (control.pass) events |= doPass(me);
        else if (control.shoot) events |= doShoot(me);
      } else if (ball.owner && ball.owner.team !== 0) {
        // Pressing: run into the carrier and the tackle can win it back.
        trySteal(me);
      }
    }

    // --- AI: teammates support, opponents press, keepers guard ---
    for (const p of state.players) {
      if (p === me) continue;
      // A keeper who has just caught the ball distributes at once.
      if (ball.owner === p && p.role === 'gk') {
        events |= doPass(p);
        continue;
      }
      // A carrier plays his own game: shoot in range, pass when pressed,
      // else dribble upfield. He skips the team-shape movement below.
      if (ball.owner === p) {
        const goalX = TEAMS[p.team].attacks === 1 ? PITCH.x + PITCH.width : PITCH.x;
        const distGoal = Math.abs(goalX - p.x);
        let pressed = false;
        for (const q of state.players) {
          if (q.team !== p.team && Math.hypot(q.x - p.x, q.y - p.y) < 52) { pressed = true; break; }
        }
        if (distGoal < 300 && Math.abs(p.y - CY) < 150) events |= doShoot(p);
        else if (pressed && random.next() < 0.06) events |= doPass(p);
        else moveToward(p, goalX, CY + (p.y - CY) * 0.4, PLAYER.speed * 0.9, dt);
        if (p.stamina < PLAYER.staminaMax) p.stamina = Math.min(PLAYER.staminaMax, p.stamina + PLAYER.recover * dt);
        continue;
      }
      const hasIt = teamHasBall(p.team);
      if (p.role === 'gk') {
        // Guard his OWN goal: track the ball along the line, and come
        // off it when danger is close. A fast ball flying at his goal
        // is read, not watched: he dives for where it will cross.
        const ownGoalX = TEAMS[p.team].attacks === 1 ? PITCH.x : PITCH.x + PITCH.width;
        const danger = Math.abs(ball.x - ownGoalX) < 260 ? 1 : 0;
        let gx = ownGoalX + (TEAMS[p.team].attacks === 1 ? KEEPER.rush * danger : -KEEPER.rush * danger);
        let gy = Math.max(CY - 90, Math.min(CY + 90, ball.y * 0.55 + CY * 0.45));
        let speed = KEEPER.speed;
        if (!ball.owner) {
          const toward = TEAMS[p.team].attacks === 1 ? ball.vx < -350 : ball.vx > 350;
          if (toward && Math.hypot(ball.vx, ball.vy) > 350) {
            // Predicted crossing point on the goal line.
            const t = (ownGoalX - ball.x) / (ball.vx || 1);
            const crossY = ball.y + ball.vy * t;
            gy = Math.max(CY - PITCH.goalHalf, Math.min(CY + PITCH.goalHalf, crossY));
            gx = ownGoalX + (TEAMS[p.team].attacks === 1 ? 14 : -14);
            speed = 300; // the dive
          }
        }
        moveToward(p, gx, gy, speed, dt);
        continue;
      }
      if (hasIt) {
        // Attack: push up, spread wide, the far winger makes a run in behind.
        const run = (p.index === 4) ? 150 : 60;
        const tx = Math.max(PITCH.x + 40, Math.min(PITCH.x + PITCH.width - 40,
          p.homeX + (ball.x - CX) * 0.22 + TEAMS[p.team].attacks * run));
        const ty = Math.max(PITCH.y + 30, Math.min(PITCH.y + PITCH.height - 30,
          p.homeY + (ball.y - CY) * 0.3));
        moveToward(p, tx, ty, PLAYER.speed * 0.82, dt);
      } else if (ball.owner) {
        // Defend: the nearest presses the carrier, the rest drop goal-side.
        const carrier = ball.owner;
        let nearest = true;
        for (const q of state.players) {
          if (q.team !== p.team || q.role === 'gk' || q === p) continue;
          if (Math.hypot(q.x - carrier.x, q.y - carrier.y) < Math.hypot(p.x - carrier.x, p.y - carrier.y)) { nearest = false; break; }
        }
        if (nearest) {
          moveToward(p, carrier.x, carrier.y, PLAYER.speed * 0.95, dt);
          if (trySteal(p)) { /* ball changed hands */ }
        } else {
          const tx = p.homeX + (ball.x - CX) * 0.2 - TEAMS[p.team].attacks * 70;
          const ty = p.homeY + (ball.y - CY) * 0.25;
          moveToward(p, tx, ty, PLAYER.speed * 0.8, dt);
        }
      } else {
        // Loose ball: the nearest of each side chases it.
        moveToward(p, ball.x, ball.y, PLAYER.speed * 0.9, dt);
      }
      if (p.stamina < PLAYER.staminaMax) p.stamina = Math.min(PLAYER.staminaMax, p.stamina + PLAYER.recover * dt);
    }

    for (const p of state.players) integrate(p, dt);

    // Separation: players never stack on one spot (a loose ball draws
    // a crowd, but a crowd is not a single dot).
    for (let i = 0; i < state.players.length; i += 1) {
      for (let j = i + 1; j < state.players.length; j += 1) {
        const a = state.players[i]; const b = state.players[j];
        const dx = b.x - a.x; const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        const min = PLAYER.radius * 2 + 2;
        if (d > 0.01 && d < min) {
          const push = (min - d) / 2;
          const nx = dx / d; const ny = dy / d;
          a.x -= nx * push; a.y -= ny * push;
          b.x += nx * push; b.y += ny * push;
        }
      }
    }

    // --- the ball ---
    if (ball.owner) {
      const o = ball.owner;
      ball.x = o.x + o.faceX * 22;
      ball.y = o.y + o.faceY * 22;
      // A dribbled ball never pokes past the fence: you must shoot to score.
      ball.x = Math.max(PITCH.x + BALL.radius, Math.min(PITCH.x + PITCH.width - BALL.radius, ball.x));
      ball.y = Math.max(PITCH.y + BALL.radius, Math.min(PITCH.y + PITCH.height - BALL.radius, ball.y));
      ball.vx = o.vx; ball.vy = o.vy;
    } else {
      ball.x += ball.vx * dt; ball.y += ball.vy * dt;
      const decay = Math.exp(-BALL.friction * dt);
      ball.vx *= decay; ball.vy *= decay;
      if (ball.z > 0 || ball.vz > 0) {
        ball.z += ball.vz * dt; ball.vz -= 3.4 * dt;
        if (ball.z <= 0) { ball.z = 0; ball.vz = 0; }
      }
      // The fence: the ball bounces off the pitch edge, except through a goal mouth.
      const inMouth = Math.abs(ball.y - CY) < GOAL_MOUTH;
      if (ball.x < PITCH.x + BALL.radius) {
        if (inMouth && ball.z < 0.6 && ball.vx < 0) {
          events |= goalScored(1); // into the left goal: RW 07 scores
          return events;
        }
        ball.x = PITCH.x + BALL.radius; ball.vx = Math.abs(ball.vx) * 0.55;
      }
      if (ball.x > PITCH.x + PITCH.width - BALL.radius) {
        if (inMouth && ball.z < 0.6 && ball.vx > 0) {
          events |= goalScored(0); // into the right goal: RW 05 scores
          return events;
        }
        ball.x = PITCH.x + PITCH.width - BALL.radius; ball.vx = -Math.abs(ball.vx) * 0.55;
      }
      if (ball.y < PITCH.y + BALL.radius) { ball.y = PITCH.y + BALL.radius; ball.vy = Math.abs(ball.vy) * 0.55; }
      if (ball.y > PITCH.y + PITCH.height - BALL.radius) { ball.y = PITCH.y + PITCH.height - BALL.radius; ball.vy = -Math.abs(ball.vy) * 0.55; }
      if (Math.hypot(ball.vx, ball.vy) > BALL.maxSpeed) {
        const s = BALL.maxSpeed / Math.hypot(ball.vx, ball.vy);
        ball.vx *= s; ball.vy *= s;
      }
      // A keeper's dive: a slow ball near the keeper is caught; a hot
      // one is parried and stays live; a rocket beats him outright.
      for (const p of state.players) {
        if (p.role !== 'gk') continue;
        const d = Math.hypot(p.x - ball.x, p.y - ball.y);
        const reach = ball.z > 0.5 ? KEEPER.reach * 0.5 : KEEPER.reach;
        const speed = Math.hypot(ball.vx, ball.vy);
        if (d < reach && speed < 600) {
          if (speed < 420 || random.next() < 0.5) {
            ball.owner = p; ball.lastTouch = p;
            ball.vx = 0; ball.vy = 0; ball.z = 0; ball.vz = 0;
            events |= EVENT_SAVE;
          } else {
            // Parry: the ball spills wide and stays in play.
            ball.vx = -ball.vx * 0.25 + random.range(-90, 90);
            ball.vy = (ball.y < CY ? -1 : 1) * 190 + random.range(-40, 40);
            ball.z = 0.1; ball.vz = 0.6;
            events |= EVENT_SAVE;
          }
          break;
        }
      }
      // A loose ball is picked up by the nearest player who can reach it.
      // A pass is meant for a teammate, so a mate can take it at speed;
      // an opponent has to wait until it slows — a keeper cannot just
      // grab a shot off the shooter's boot, he has to save it.
      if (!ball.owner && ball.z < 0.25) {
        const speed = Math.hypot(ball.vx, ball.vy);
        let best = null; let bestD = BALL.controlRadius;
        for (const p of state.players) {
          const d = Math.hypot(p.x - ball.x, p.y - ball.y);
          const mate = ball.lastTouch !== null && p.team === ball.lastTouch.team;
          if (d < bestD && (mate ? speed < 500 : speed < 260)) { bestD = d; best = p; }
        }
        if (best) {
          ball.owner = best; ball.lastTouch = best;
          ball.vx = 0; ball.vy = 0;
        }
      }
    }

    if (state.time >= MATCH_SECONDS) {
      state.phase = 'fulltime'; state.phaseTimer = 0;
      return events | EVENT_OVER;
    }
    return events;
  }

  function step(dt, control) {
    if (state.phase === 'fulltime') return 0;
    if (state.phase === 'kickoff') {
      state.phaseTimer -= dt;
      if (state.phaseTimer <= 0) {
        state.phase = 'play';
        return EVENT_KICKOFF;
      }
      return 0;
    }
    if (state.phase === 'goal') {
      state.phaseTimer -= dt;
      if (state.celebrate) state.celebrate.timer = state.phaseTimer;
      state.time += dt * 0.4; // the clock keeps crawling through a celebration
      state.crowdExcite = Math.max(0.5, state.crowdExcite - dt * 0.15);
      state.shake = Math.max(0, state.shake - dt * 18);
      if (state.phaseTimer <= 0) {
        const conceded = state.celebrate ? 1 - state.celebrate.team : 0;
        state.celebrate = null;
        placeKickoff(conceded);
        state.phase = 'kickoff'; state.phaseTimer = KICKOFF_PAUSE;
        if (state.time >= MATCH_SECONDS) {
          state.phase = 'fulltime';
          return EVENT_OVER;
        }
      }
      return 0;
    }
    return stepPlay(dt, control);
  }

  reset();
  return {
    state,
    reset,
    step,
    controlledPlayer,
    /** The clock as the scoreboard shows it: minutes:seconds of 90. */
    clockText() {
      const minutes = Math.floor(state.time * CLOCK_SCALE);
      const seconds = Math.floor((state.time * CLOCK_SCALE - minutes) * 60);
      return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    },
  };
}
