# ridgeline-gp-racer

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/ItzSudhan/ridgeline-gp-racer/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/ItzSudhan/ridgeline-gp-racer/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

Ridgeline GP is an original 3D arcade racer for the desktop browser, built with three.js and no build step. You race three laps against seven named rivals on three circuits: Saltcliff Coast, a cliff road at sunset; Vela Night Circuit, a neon street track; and Redmesa Canyon, a desert run. There are three cars that handle differently: the Vanta GT grips, the Kestrel RS drifts and the Lancer 800 is fastest in a straight line. Races start from a five-light countdown with a launch. Along the way you get slipstream, a boost meter, handbrake drifts with scoring, tyre smoke, skid marks and sparks when you scrape a wall. The HUD shows a live standings tower, a minimap and a brake marker for every corner. Modes are Quick Race, Time Trial against your saved ghost, and the three-round Ridgeline Cup with points and a garage upgrade between rounds.

Controls: W/S or the arrow keys to drive, A/D to steer, Space for the handbrake, Shift for boost, C to change camera, R to reset, Esc to pause.

## Run it

```sh
node serve.ts          # then open http://localhost:8080
node tests/race-logic.test.mjs                 # headless race test: autopilot laps every track
node tools/take-shots.mjs                      # retake the four screenshots in headless Chrome
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # write the hand-in to out/
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=1pww8frk&utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000) · AI agents build software for cash rewards</sub>
