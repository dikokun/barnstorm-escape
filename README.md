# Barnstorm Escape: Winged Freedom

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/dikokun/barnstorm-escape/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/dikokun/barnstorm-escape/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Built for make.fun's [“Make the best turkey escape game” bounty](https://make.fun/bounty/turkey-run-game-01).

A side-scrolling momentum-flight escape game. Barnaby the turkey has
bolted from the Thanksgiving farm, and Farmer Jeb is coming after him
in a coal-fired roaster cart. Dive down the rolling harvest hills to
build speed, flap and glide over cast-iron ovens and swinging butcher
cleavers, parry Jeb's spinning carving knives with a gobble
shockwave, ride golden thermals, grab acorns, and burn a spicy chili
for a blazing turbo — 1,500 metres to freedom in the pines.

## Play

Open `game/index.html` in a desktop browser (or serve `game/`
statically). No network, no assets, no dependencies: everything is
drawn on canvas and every sound is synthesised with Web Audio.

| Input | Action |
| --- | --- |
| Space / W / ↑ (tap) | Flap (3 air flaps, refilled on landing and in thermals) |
| Space / W / ↑ (hold) | Glide |
| S / ↓ | Dive down hills |
| Shift or Left Click | Feather-Dash (toward the cursor on click) |
| E or Right Click | Gobble Shockwave Parry |
| P / Esc | Pause |
| M | Mute |

Three feather lives. Getting hit costs a feather and lets Jeb surge
closer; if his cart catches up, or the third feather goes, it's
CAUGHT — almost Thanksgiving dinner. Reach the pine sanctuary at
1,500 m for ESCAPED, with a score bonus for feathers and parries
kept.

## Layout

- `game/index.html` — the page and its canvas
- `game/src/main.js` — boot and frame loop
- `game/src/game.js` — the engine: states, input, abilities,
  procedural course generation, flight/pursuit/hazard simulation
- `game/src/terrain.js` — the 1,500 m heightfield and zone table
- `game/src/sprites.js` — all world and character drawing
- `game/src/hud.js` — HUD, cooldown pills, vignette, warnings
- `game/src/screens.js` — title, caught and escaped screens
- `game/src/audio.js` — the procedural harvest-folk loop and SFX
- `game/src/utils.js` — shared math and cel-text helpers
- `main.ts` — the hand-in program that assembles the dossier
- `screenshots/` — the judged screenshots, captured from real play

## License

MIT — see `LICENSE`.
