[![Starlight Survey — make.fun bounty](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/blue-tama/starlight-survey/rank.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/blue-tama/starlight-survey/reward.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)

# Starlight Survey — A Deep-Field Expedition

A 2D space exploration game that runs entirely from static files — no build
step, no network requests, no libraries. Open `game/index.html` in a desktop
browser (or serve `game/` with `node serve.ts` and visit
http://localhost:8080) and fly.

## The expedition

You are the survey pilot of a lone ship leaving **Meridian Anchorage** with
one tank of fuel and a chart full of question marks. Eight uncharted worlds
wait across the system — rocky Tessell, the ringed giant Veyl, the crystal
world Aurelith, the sealed derelict Farwatch, and more. Scan a world to learn
what it hides, fly close and collect its sample, and bring **500 credits**
of samples home to close the mission.

The map rewards going further: inner worlds pay tens of credits, the deep
field pays hundreds. But fuel is the route itself — every burn costs, the
**Halcyon Relay** refuels only twice, and the asteroid field known as The
Shallows chews hull. Plan the route, or drift home on fumes.

## How to play

| Control | What it does |
| --- | --- |
| WASD / arrow keys | Thrust (the ship drifts — plan your burns) |
| Mouse click | Set the autopilot: fly to a point, or to a clicked world |
| Space | Scan — reveals the nearest uncharted world in range (costs 2 fuel) |
| E | Collect a sample / dock and refuel at home / use the relay |
| M | Toggle sound |
| R | Fly again after the mission ends |

Fuel, hull, credits, samples and mission time are always on screen; every
discovery lands in the expedition log on the right.

## Winning and losing

- **Mission complete:** collect 500 credits of samples, then dock at
  Meridian Anchorage and press E.
- **Ship lost:** hull reaches 0 (asteroids, or scraping a world too hard).
- **Out of fuel:** the tank runs dry far from any dock and the ship drifts
  to a stop.

Your closing rank — from Rookie Drifter to Deep-Field Legend — depends on
how much you bring home.

## Screenshots

All four are real renders of the game running in a desktop browser:

1. `1-flight.jpg` (cover) — mid-flight past Veyl, autopilot set for Aurelith.
2. `2-start.png` — the title screen.
3. `3-scan.jpg` — the scanner answers: Xenocrystal veins on Aurelith.
4. `4-home.jpg` — back at Meridian Anchorage with the hold full.

## Files

- `game/index.html` — the page; `game/src/` holds the game, one job per file:
  `world.js` (the star system), `ship.js` (flight and hull), `scan.js` (the
  scanner), `render.js` (all the drawing), `log.js` (the expedition log),
  `input.js` (keyboard and mouse), `audio.js` (synthesized blips),
  `shots.js` (staged moments for screenshots), `main.js` (the game loop).
- `screenshots/` — real renders of the game running in a browser.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json`.
- `serve.ts` — a tiny local static server for playing the game.

## License

MIT — see [LICENSE](LICENSE).
