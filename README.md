[![TARKAM](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![Rank](https://make.fun/badge/best-soccer-game-20261207-1600/VannnX/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![Reward](https://make.fun/badge/best-soccer-game-20261207-1600/VannnX/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

# TARKAM — Sepak Bola Kampung

A 5-a-side street-football game on a kampung pitch at dusk: RW 05 (red) vs RW 07 (yellow), under floodlights and string lights, market stalls at the corners, a crowd that erupts when the ball crosses the line. One match is 90 football minutes (150 real seconds), then the full-time whistle.

## How to play

- **WASD / arrow keys** — move (you are the red with the white ring)
- **Shift** — sprint (drains stamina; a tired player is slow)
- **Space** — pass to the best teammate ahead of you
- **X** — shoot at the far corner (get close: a rising shot from inside the box beats the keeper, a long one gets caught or parried)
- **Enter / click** — start, restart
- **P** — pause

The ball stays in play off the low fence, futsal style — no throw-ins, the game never stalls. Your teammates make runs, the nearest opponent presses your carrier, and the keeper tracks the ball and dives at shots. Pass to shape a move, sprint to break away, shoot when you are close and central.

## Files

- `game/index.html` — the page; `game/src/` holds one job per file:
  - `config.js` — pitch, teams, clock, speeds, stamina
  - `random.js` — seeded random (a seed replays the same match)
  - `input.js` — keyboard and mouse
  - `world.js` — the match: physics, AI, keeper, goals, clock
  - `render.js` — the kampung at dusk: pitch, crowd, scoreboard, banners
  - `shots.js` — the screenshot scenes (the real rules, played forward)
  - `sound.js` — WebAudio whistle, kicks and crowd
  - `main.js` — boot, the loop, the four screens, the self-test
- `main.ts` — hands the game in (copies game/ + screenshots/ to /output, writes dossier.json)
- `serve.ts` — `node serve.ts`, then open http://localhost:8080
- `shots.json` — the four screenshot scenes (`?shot=cover|kickoff|attack|fulltime&seed=1`)
- `test-headless.mjs` — headless check: self-test, screenshots, live keyboard play

## Screenshots

1. `1-cover.jpg` — GOOOL! RW 05 scores, the crowd erupts
2. `2-kickoff.jpg` — the teams in formation at kickoff
3. `3-attack.jpg` — a pass in flight, mid-attack
4. `4-fulltime.jpg` — full time, the final score

All four are real renders of the game's own code, staged by playing the rules forward from seed 1.
