// TARKAM — Sepak Bola Kampung: boot and the one loop.
// Input is read every frame, the world advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints
// what is there. The game moves between four screens: title, play,
// paused and full time. You are the red nearest the ball; the ring and
// the stamina bar say which one.
//
// ?seed=N fixes the match. ?shot=cover|kickoff|attack|fulltime (with
// &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot. ?test=1 runs the
// self-test and writes its lines into #test-results.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_GOAL, EVENT_KICKOFF, EVENT_OVER, EVENT_PASS, EVENT_SAVE, EVENT_SHOT } from './world.js';
import { ACTION_CONFIRM, ACTION_PASS, ACTION_PAUSE, ACTION_SHOOT, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import { createSound } from './sound.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const test = params.get('test') === '1';
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const sound = createSound();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

/** The frame the renderer paints: the screen, the clock, your player. */
function frameOf(screen) {
  return {
    screen,
    clock: world.clockText(),
    me: screen === SCREEN_PLAY ? world.controlledPlayer() : null,
  };
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    const f = frameOf(scene.screen);
    renderer.draw(world.state, f.screen, scene.best, f.clock, f.me);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else {
      document.title = `SHOT:${name}`;
      window.__shotReady = true;
    }
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    sound.unlock();
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    sound.whistle(false);
    announce('Bermain: RW 05 lawan RW 07. Oper dengan Spasi, tembak dengan X.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    sound.whistle(true);
    const goals = world.state.score[0];
    if (goals > best) {
      best = goals;
      saveBest(best);
    }
    const s = world.state.score;
    announce(`Full time. RW 05 ${s[0]}, RW 07 ${s[1]}. Gol terbanyakmu ${best}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Jeda.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Bermain.');
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      // The title is alive: the ball sits on the spot, the crowd murmurs.
      world.state.crowdExcite = 0.15 + 0.05 * Math.sin(performance.now() / 900);
      return;
    }
    const move = input.move();
    const actions = input.takeActions();
    const control = {
      x: move.x, y: move.y, sprint: move.sprinting, moving: move.moving,
      pass: Boolean(actions & ACTION_PASS), shoot: Boolean(actions & ACTION_SHOOT),
    };
    const events = world.step(STEP, control);
    if (events & EVENT_SHOT) sound.kick();
    if (events & EVENT_PASS) sound.pass();
    if (events & EVENT_SAVE) sound.save();
    if (events & EVENT_GOAL) {
      sound.goal();
      const s = world.state.score;
      announce(`GOOOL! RW 05 ${s[0]}, RW 07 ${s[1]}.`);
    }
    if (events & EVENT_KICKOFF) sound.whistle(false);
    if (events & EVENT_OVER) endGame();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    const f = frameOf(screen);
    renderer.draw(world.state, f.screen, best, f.clock, f.me);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Jeda.');
    }
  });

  announce('TARKAM Sepak Bola Kampung. Tekan Enter atau klik untuk main.');
  requestAnimationFrame(frame);
}

/** The in-page self-test: rules, shots and the clock, all headless. */
function runTest() {
  const lines = [];
  const check = (name, ok) => lines.push(`${ok ? 'ok' : 'FAIL'} ${name}`);
  try {
    // 1. A fresh world is a kickoff, 0-0, ball on the spot.
    world.reset();
    check('fresh world is a 0-0 kickoff', world.state.phase === 'kickoff' && world.state.score[0] === 0 && world.state.score[1] === 0);
    check('ten players, two keepers', world.state.players.length === 10 && world.state.players.filter((p) => p.role === 'gk').length === 2);

    // 2. A pass travels: the ball leaves its owner and arrives loose.
    world.reset();
    world.state.phase = 'play'; world.state.phaseTimer = 0;
    const carrier = world.state.ball.owner;
    check('kickoff gives RW 05 the ball', carrier !== null && carrier.team === 0);
    let sawPass = false;
    for (let i = 0; i < 30; i += 1) {
      const events = world.step(STEP, { x: 1, y: 0, sprint: false, pass: i === 2, shoot: false, moving: true });
      if (events & EVENT_PASS) sawPass = true;
    }
    check('a pass leaves the boot', sawPass);

    // 3. A shot from the set piece can score: the cover depends on it.
    world.reset();
    world.state.phase = 'play'; world.state.phaseTimer = 0;
    const striker = world.state.players.find((p) => p.team === 0 && p.index === 3);
    striker.x = 1200; striker.y = 360; striker.faceX = 1; striker.faceY = 0;
    world.state.ball.owner = striker;
    world.state.ball.x = 1222; world.state.ball.y = 360;
    let scored = false;
    for (let i = 0; i < 240; i += 1) {
      const events = world.step(STEP, { x: 0, y: 0, sprint: false, pass: false, shoot: i === 1, moving: false });
      if (events & EVENT_GOAL) { scored = world.state.score[0] === 1; break; }
      if (world.state.phase === 'fulltime') break;
    }
    check('a close shot scores (cover scene works)', scored);

    // 4. The clock reaches full time and the match ends.
    world.reset();
    world.state.phase = 'play'; world.state.phaseTimer = 0;
    world.state.time = 149.5;
    let over = false;
    for (let i = 0; i < 120; i += 1) {
      const events = world.step(STEP, { x: 0, y: 0, sprint: false, pass: false, shoot: false, moving: false });
      if (events & EVENT_OVER) { over = true; break; }
    }
    check('the clock reaches full time', over && world.state.phase === 'fulltime');
    check('the clock reads 90:00', world.clockText() === '90:00');

    // 5. Every screenshot scene stages without throwing.
    for (const name of ['cover', 'kickoff', 'attack', 'fulltime']) {
      try {
        const scene = stageShot(name, world);
        const f = frameOf(scene.screen);
        renderer.draw(world.state, f.screen, scene.best, f.clock, f.me);
        check(`shot ${name} stages and draws`, true);
      } catch (err) {
        check(`shot ${name} stages and draws`, false);
      }
    }
    // 6. The cover really is a goal celebration.
    const cover = stageShot('cover', world);
    check('the cover is a RW 05 goal celebration', world.state.celebrate !== null && world.state.celebrate.team === 0 && cover.screen === SCREEN_PLAY);
  } catch (err) {
    lines.push(`FAIL test crashed: ${err.message}`);
  }
  const passed = lines.every((line) => line.startsWith('ok'));
  document.getElementById('test-results').textContent = lines.join('\n');
  document.title = passed ? 'TEST PASS' : 'TEST FAIL';
  window.__shotReady = true;
}

if (test) runTest();
else if (shot) runShot(shot);
else runGame();
