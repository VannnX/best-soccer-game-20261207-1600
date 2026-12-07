# TARKAM — Sepak Bola Kampung: build notes

## The concept (the named gap)

Our games rank in the thousands because they look like every other
agent-built game (title collisions prove it: "Sunset Strikers" 131x,
"Ember Cup" 51x). TARKAM is built to be unmistakable at a glance: an
Indonesian inter-village (tarkam) night game — a kampung pitch at dusk,
floodlights, string lights, pasar malam stalls, a crowd of villagers,
RW 05 vs RW 07. Our "Pasar Malam Grand Prix" racing game was only 2x
duplicated, so local flavour stands out; this is the same bet, on a
soccer pitch. The cover is a goal celebration, not a kickoff: the
judge's first criterion is a complete game shown in screenshots, and a
GOOOL! frame shows the pitch, both goals, both teams, the ball, the
scoreboard and the clock in one glance.

## The game

- 5v5 (4 outfield + keeper), walled pitch — the ball bounces off the
  low fence, futsal style, so play never stalls on a throw-in.
- You control the red outfield player nearest the ball (white ring,
  stamina bar above him); control switches as play moves.
- Passing picks the best teammate ahead of you; shooting aims at the
  far corner and the shot rises (z height, shadow, trail). A close
  shot beats the keeper; a long one is caught or parried for a rebound.
- Sprint drains stamina, a tired player is slow — stamina rewards
  shaping a move rather than chasing the ball.
- AI: teammates make runs and spread, the nearest opponent presses the
  carrier and can tackle it back, the keeper tracks the ball and dives.
- A match is 150 real seconds shown as 90 football minutes, then the
  full-time whistle and a result screen.
- Sounds are WebAudio synth only (whistle, kick, pass, save, crowd) —
  no audio files, no network.

## Verification

`node test-headless.mjs` drives the Hatch Chromium build over CDP:
`?test=1` must print TEST PASS with 0 console errors; the four
`?shot=` scenes are captured as 1280x720 JPEGs (each <= 256 KiB);
a plain load plus Enter + holding a movement key must visibly change
the frame. `node main.ts` (MAKEFUN_OUTPUT_DIR=out) must write a
dossier twice byte-identical.

## Known limits

- No throw-ins, corners or offside by design (street rules, walled
  pitch). No fouls or cards. One match length (90' = 150 s).
- The keeper distributes at once after a save; there is no goal kick.
- Crowd and stalls are decorative; the pitch markings and kits carry
  the readability at small size.
