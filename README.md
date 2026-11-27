# Gobble Run — The Great Turkey Escape

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/4orky/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/4orky/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

An original turkey escape game built for the [make.fun bounty: Make the best turkey escape game](https://make.fun/bounty/turkey-run-game-01).

Thanksgiving is coming. The farmer is coming faster. You are the turkey: run
1500 metres from the farmyard, through the barnyard and the kitchen, to the
forest — and do not become dinner.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any static
server). No network, no build step, no install.

| Control | Action |
|---|---|
| Space / ↑ / click | Jump — over fences, ovens and pumpkins |
| ↓ (hold) | Slide — under the swinging carving knives; hold it in a haystack to hide |
| Shift | Dash — burn stamina to pull away from the farmer |
| M | Sound on/off |
| P | Pause |
| Enter | Start / restart |

The farmer chases you from behind. Every stumble brings him closer; hide in a
haystack and he loses your trail. Collect corn for points, golden feathers for
brief invincibility, and pumpkin pie for an extra life. Reach the forest at
1500 m and you escape. Get caught, and the oven was already warm…

## Screenshots

The four screenshots in `screenshots/` are real renders of this game's own
code, taken in a desktop browser at 1280×720:

1. `1-title.jpg` — title screen
2. `2-play.jpg` — mid-run, HUD with score, distance, lives, farmer meter and dash bar
3. `3-caught.jpg` — caught end screen
4. `4-escaped.jpg` — escaped end screen

They are produced deterministically: open `game/index.html?shot=title|play|caught|escaped&seed=1`
and the game plays its own rules forward from a fixed seed with an autopilot.

## Structure

- `game/index.html` — the page: one canvas, one module script
- `game/src/config.js` — every tuning number and the autumn palette
- `game/src/random.js` — seeded RNG, so runs and screenshots are repeatable
- `game/src/audio.js` — all sounds synthesised with WebAudio, no audio files
- `game/src/input.js` — keyboard and mouse
- `game/src/world.js` — the simulation: turkey, farmer AI, obstacles, pickups, stages
- `game/src/render.js` — all art drawn with canvas paths; title, HUD and end screens
- `game/src/shots.js` — the deterministic screenshot scenes
- `game/src/main.js` — the fixed-step game loop and screen wiring
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to `/output`
  and writes `/output/dossier.json` with the vendored make.fun library

## License

MIT — see `LICENSE`.
