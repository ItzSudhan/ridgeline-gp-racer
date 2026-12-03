// Headless race test (Node 22, no packages): on every track, the player's car is driven by
// the seeded autopilot through a full 3-lap race against the seven rivals. It checks the
// countdown, lap counting across the finish line, the finish and result table, that the
// field stays close, and that the same seed replays the same race exactly.
// Run: node tests/race-logic.test.mjs
import assert from 'node:assert/strict';
import { STEP } from '../game/src/config.js';
import { TRACKS, loadTrack } from '../game/src/tracks/index.js';
import { createRace, stepRace } from '../game/src/race-director.js';
import { formatTime } from '../game/src/lap-timer.js';
import { CARS } from '../game/src/car-catalog.js';
import { ghostDelta } from '../game/src/ghost.js';

const IDLE = { throttle: 0, brake: 0, steer: 0, handbrake: false, boost: false };

function runRace(trackId, carId, seed, mode = 'race') {
  const track = loadTrack(trackId);
  const race = createRace({ track, mode, carId, seed, gridSlot: 5 });
  race.player.autopilot = true;
  const events = [];
  let steps = 0;
  while (race.phase !== 'finished' && steps < 60 * 60 * 12) {
    const ev = stepRace(race, { ...IDLE, throttle: race.phase === 'countdown' ? 1 : 0 }, STEP);
    for (const e of ev) events.push(e);
    steps++;
  }
  return { race, events, steps };
}

let failures = 0;
function check(name, fn) {
  try {
    fn();
    console.log(`ok   ${name}`);
  } catch (err) {
    failures++;
    console.log(`FAIL ${name}\n     ${err.message}`);
  }
}

for (const t of TRACKS) {
  const track = loadTrack(t.id);
  const { race, events, steps } = runRace(t.id, 'vanta', 7);
  check(`${t.name}: ${track.corners.length} corners, ${Math.round(track.spline.length)} m`, () => {
    assert.ok(track.corners.length >= 4, 'at least 4 corners');
    assert.ok(track.spline.length > 1500, 'at least 1.5 km');
  });
  check(`${t.name}: countdown shows five lights then GO`, () => {
    const lights = events.filter((e) => e.type === 'light').map((e) => e.lights);
    assert.deepEqual(lights, [1, 2, 3, 4, 5]);
    assert.ok(events.some((e) => e.type === 'go'));
  });
  check(`${t.name}: race finishes with every lap counted`, () => {
    assert.equal(race.phase, 'finished', `finished within ${steps} steps`);
    const p = race.player;
    assert.equal(p.lapTimes.length, 3, `player lap times: ${p.lapTimes.map(formatTime).join(' ')}`);
    const laps = events.filter((e) => e.type === 'lap' && e.id === 'player').map((e) => e.lap);
    assert.deepEqual(laps, [1, 2, 3]);
    assert.ok(events.some((e) => e.type === 'final-lap'), 'final lap called');
    assert.ok(events.some((e) => e.type === 'finish' && e.id === 'player'), 'player crossed the finish');
    assert.ok(p.dist >= 3 * track.spline.length, 'finish only after 3 full laps');
  });
  check(`${t.name}: result table ranks all 8 with times`, () => {
    assert.equal(race.results.length, 8);
    assert.deepEqual(race.results.map((r) => r.position), [1, 2, 3, 4, 5, 6, 7, 8]);
    for (let i = 1; i < 8; i++) assert.ok(race.results[i].time >= race.results[i - 1].time);
  });
  const spread = race.results[7].time - race.results[0].time;
  check(`${t.name}: field stays close (P1-P8 spread ${spread.toFixed(2)} s, winner ${race.results[0].short}, player P${race.player.position}, best lap ${formatTime(race.player.bestLap)})`, () => {
    assert.ok(spread < 25, 'spread under 25 s');
  });
  const scrapes = events.filter((e) => e.type === 'scrape').length;
  check(`${t.name}: autopilot keeps off the walls (${scrapes} scrape steps)`, () => {
    assert.ok(scrapes < 400);
  });
}

check('same seed replays the same race', () => {
  const a = runRace('vela', 'kestrel', 3).race.results.map((r) => `${r.id}:${r.time.toFixed(4)}`);
  const b = runRace('vela', 'kestrel', 3).race.results.map((r) => `${r.id}:${r.time.toFixed(4)}`);
  assert.deepEqual(a, b);
});

check('cars play differently (lap times on Saltcliff differ by car)', () => {
  const laps = CARS.map((c) => runRace('saltcliff', c.id, 2, 'trial').race.player.bestLap);
  console.log(`     ${CARS.map((c, i) => `${c.name} ${formatTime(laps[i])}`).join(' | ')}`);
  assert.equal(new Set(laps.map((l) => l.toFixed(2))).size, 3);
});

check('time trial keeps the best lap as a ghost with a live delta', () => {
  const { race } = runRace('redmesa', 'lancer', 4, 'trial');
  assert.ok(race.ghost.best, 'a ghost lap was kept');
  assert.equal(race.ghost.bestTime, race.player.bestLap);
  const half = race.ghost.best.samples[Math.floor(race.ghost.best.samples.length / 2)];
  const d = ghostDelta(race.ghost, half[3], Math.floor(race.ghost.best.samples.length / 2) * 0.05 + 0.5);
  assert.ok(Math.abs(d - 0.5) < 0.06, `delta half a second behind reads ${d}`);
});

if (failures > 0) {
  console.log(`\n${failures} check(s) failed`);
  process.exit(1);
}
console.log('\nall race logic checks passed');
