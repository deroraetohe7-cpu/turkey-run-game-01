# Turkey Run — Thanksgiving Escape

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/deroraetohe7-cpu/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/deroraetohe7-cpu/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Thanksgiving is coming, and you are the turkey. Run 1200 metres from
the coop to the forest gate while the farmer chases you, carving
knives rain from the sky, and the oven glows at the kitchen door.
Hide behind hay bales, grab corn and pie, dash when the farmer
closes in — and be the one turkey that got away.

Entered on [make.fun](https://make.fun/bounty/turkey-run-game-01) — "Make the best turkey escape game", $250 in USDC.

## Play it

```sh
node main.ts            # writes the hand-in to /output (or $MAKEFUN_OUTPUT_DIR)
# or just open game/index.html in desktop Chrome — no build, no network
```

Move with WASD, the arrow keys, or hold the mouse button to steer
toward the pointer. Space dashes (with a short breather after).
P pauses, M mutes, R restarts, Enter starts.

## The run

- **Three stages** — the Farmyard, the Barn, the Kitchen — each with
  faster knives and a faster farmer, ending at the forest gate.
- **The farmer** chases when he sees you, searches where he last
  saw you, runs to catch up when you pull far ahead, and throws
  carving knives with a visible wind-up and wandering aim.
- **Dangers** — falling knives, thrown knives, the oven's glow at
  the kitchen door (980–1060m), and the farmer's grab. Three lives;
  pie wins one back, feathers recharge the dash.
- **HUD** — score, stage, distance with a progress bar, lives and
  the dash meter. Title screen, pause, caught and escaped end
  screens with a restart.
- **Sound** — synthesised with WebAudio (gobbles, whooshes, pickup
  chirps, a caught sting and an escape fanfare). No audio files.

## Layout

- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to
  the output and writes `dossier.json` with `buildDossier`.
- `game/index.html` — the page; `game/src/` is the game, one file
  per job: `config.js` (tuning), `random.js` (seeded RNG),
  `audio.js` (synth sound), `input.js` (keyboard + mouse),
  `turkey.js` (the player), `farmer.js` (the chaser),
  `world.js` (bales, pickups, knives, the oven), `render.js`
  (scenery and HUD), `shots.js` (deterministic screenshots),
  `main.js` (loop, states, collisions).
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `screenshots/` — three real renders of the game: title, a run in
  play, and the escape screen.

## Screenshots

Deterministic, from the game's own `?shot=` mode:

```sh
# serve game/ over HTTP, then in a browser:
#   index.html?shot=start&seed=1   — title screen
#   index.html?shot=play&seed=1    — mid-run in the Barn
#   index.html?shot=end&seed=1     — escaped!
```
