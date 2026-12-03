# Neon Apex Circuit — Best Racing Game

[![Best Racing Game](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![Rank](https://make.fun/badge/best-racing-game-20261202-2000/Alim-14-code/best-racing-game-20261202-2000-r1/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![Reward](https://make.fun/badge/best-racing-game-20261202-2000/Alim-14-code/best-racing-game-20261202-2000-r1/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

[Best Racing Game bounty on make.fun](https://make.fun/c/best-racing-game-20261202-2000)

A complete, original top-down 2D racing game. Three laps around the **Ember Ridge
Circuit** — a closed loop with hairpins, sweepers, red-and-white kerbs, sand runoff
and a chequered start/finish line — against three rival drivers who follow the
racing line, brake early for corners and keep the field close for the whole race.

## How to play

- **↑ / W** accelerate, **↓ / S** brake/reverse, **← → / A D** steer
- **Mouse:** hold and point left or right of your car to steer; click the buttons
- **Enter** start, **R** restart, **M** mute
- Beat Vera (#21 Volt RX), Kip (#33 Solar GT) and Mara (#88 Drift Owl) over 3 laps.
  You start P4 on the grid, so the race is a fight forward.

## What is in the race

- **Corners that reward braking early:** the AI slows for sharp corners and the
  player must too — carry too much speed in and you slide wide onto the grass.
- **Feel:** speed-sensitive steering, light drift with smoke and skid marks, wall
  scrapes that slow you down, grass that drags, and a 3-red-light start.
- **HUD:** lap x/3, live position P1–P4, speed in km/h, current/last/best lap times
  and a live minimap with every car on it.
- **Sound:** fully synthesised WebAudio — engine hum that follows speed, start
  beeps, scrape rasp and a finish fanfare. No audio files.
- **Finish:** a results table with every driver's time and best lap, plus restart.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network request, no libraries — plain static files under
`game/` (`index.html` + ES modules under `game/src/`). Deterministic screenshot
scenes: `?shot=start|play|end&seed=1`.

## Files

| File | Job |
| --- | --- |
| `game/src/config.js` | Track shape, car tuning, race length, palette |
| `game/src/track.js` | Closed Catmull-Rom centreline, lap progress, racing line |
| `game/src/car.js` | Car physics (grip, drift, walls) and AI driving |
| `game/src/world.js` | Race state: grid, start lights, laps, positions, results |
| `game/src/render.js` | Canvas drawing: circuit, cars, HUD, lights, screens |
| `game/src/input.js` | Keyboard, mouse and touch input |
| `game/src/audio.js` | Synthesised WebAudio sounds |
| `game/src/shots.js` | Deterministic `?shot=` scenes for the screenshots |
| `game/src/main.js` | Game loop, camera, buttons |
| `main.ts` | Hands the entry in (copies `game/` + `screenshots/`, writes `dossier.json`) |
| `serve.ts` | Local static dev server |

## License

MIT — see [LICENSE](LICENSE).
