// Runs one race: builds the grid, counts down five red lights to a launch, steps every car
// (player input or rival AI, slipstream, rubber-banding, contacts, drift scoring), counts
// laps across the finish line, calls the drama (overtakes, final lap, photo finish) and
// produces the result table. Pure logic: the renderer and HUD only read it.
import { createCar, resetCar, stepCar } from './car-physics.js';
import { createDriftState, updateDrift } from './drift-model.js';
import { draftScale, updateSlipstream } from './slipstream.js';
import { aiControls, createBrain } from './rival-ai.js';
import { rubberBand } from './rubber-band.js';
import { computeStandings, recordMarkers } from './standings.js';
import { updateLapTimer } from './lap-timer.js';
import { resolveContacts } from './collisions.js';
import { createGhost, finishGhostLap, recordGhost } from './ghost.js';
import { carById, tunedSpec } from './car-catalog.js';
import { playerDriver, RIVALS } from './drivers.js';
import { COUNTDOWN_TIME, LIGHT_INTERVAL, RACE_LAPS } from './config.js';
import { deltaS } from './track-spline.js';
import { createRandom } from './random.js';

const GRID_SPACING = 9;
const GRID_LATERAL = 3.6;
const AFTER_FINISH = 20;

function makeEntry(track, driver, spec, slot, rng, isPlayer) {
  const sp = track.spline;
  const back = 12 + slot * GRID_SPACING;
  const car = createCar(sp, sp.length - back, slot % 2 === 0 ? -GRID_LATERAL : GRID_LATERAL, spec);
  return {
    id: driver.id, driver, isPlayer, car, gridSlot: slot,
    brain: createBrain(driver, rng),
    autopilot: !isPlayer,
    drift: createDriftState(),
    draft: 0,
    dist: -back, lastS: car.s, lap: 1, lapStart: 0, lapTimes: [], bestLap: null,
    markers: [], finished: false, finishTime: null, position: slot + 1, gap: 0, interval: 0,
  };
}

/**
 * opts: { track, mode: 'race' | 'trial' | 'champ', carId, upgrades, seed, gridSlot, rivals, laps, savedGhost }
 */
export function createRace(opts) {
  const rng = createRandom(opts.seed ?? 1);
  const track = opts.track;
  const laps = opts.laps ?? RACE_LAPS;
  const playerSpec = tunedSpec(carById(opts.carId), opts.upgrades ?? []);
  const entries = [];
  const me = playerDriver(opts.carId, carById(opts.carId).livery);
  if (opts.mode === 'trial') {
    entries.push(makeEntry(track, me, playerSpec, 0, rng, true));
  } else {
    const rivals = opts.rivals ?? RIVALS;
    const slotOfPlayer = Math.min(opts.gridSlot ?? 5, rivals.length);
    let r = 0;
    for (let slot = 0; slot <= rivals.length; slot++) {
      if (slot === slotOfPlayer) entries.push(makeEntry(track, me, playerSpec, slot, rng, true));
      else {
        const d = rivals[r++];
        entries.push(makeEntry(track, d, carById(d.car), slot, rng, false));
      }
    }
  }
  const player = entries.find((e) => e.isPlayer);
  return {
    track, sp: track.spline, mode: opts.mode, laps, rng, entries, player,
    phase: 'countdown', countdown: 0, lights: 0, clock: 0,
    order: [...entries], events: [], finishedAt: null, results: null,
    launch: 0, revs: 0,
    ghost: opts.mode === 'trial' ? createGhost(opts.savedGhost ?? null) : null,
    lastPlayerPos: player.position,
    finalLapCalled: false,
    stats: { topSpeed: 0, overtakes: 0, scrapes: 0 },
  };
}

function emit(race, type, data = {}) {
  race.events.push({ type, t: race.clock, ...data });
}

/** Advances the race by dt with the player's controls. Returns the events of this step. */
export function stepRace(race, playerControls, dt) {
  race.events = [];
  if (race.phase === 'countdown') {
    race.countdown += dt;
    const lights = Math.min(5, Math.floor(race.countdown / LIGHT_INTERVAL));
    if (lights > race.lights) { race.lights = lights; emit(race, 'light', { lights }); }
    race.revs += ((playerControls.throttle > 0 ? 1 : 0.15) - race.revs) * Math.min(1, dt * 4);
    if (race.countdown >= COUNTDOWN_TIME) {
      race.phase = 'racing';
      race.lights = 0;
      const perfect = race.revs > 0.6 && race.revs < 0.97;
      if (playerControls.throttle > 0) {
        const p = race.player.car;
        const kick = perfect ? 11 : 5;
        p.vx += Math.sin(p.h) * kick;
        p.vz += Math.cos(p.h) * kick;
        race.launch = perfect ? 2 : 1;
      }
      emit(race, 'go', { launch: race.launch });
    }
    return race.events;
  }

  race.clock += dt;
  const sp = race.sp;
  const player = race.player;
  updateSlipstream(sp, race.entries, dt).forEach((id) => { if (id === player.id) emit(race, 'slipstream'); });

  for (const e of race.entries) {
    let controls;
    let mods = { topScale: 1, accelScale: 1 };
    const draft = draftScale(e.draft);
    if (e.isPlayer && !e.autopilot && !e.finished) {
      controls = playerControls;
      if (playerControls.reset) resetCar(e.car, sp);
    } else {
      controls = aiControls(sp, e.brain, e, race.entries, dt);
      if (!e.isPlayer && race.mode !== 'trial') {
        const band = rubberBand(e.dist, player.dist);
        mods = { topScale: band.top, accelScale: band.accel };
      }
    }
    e.controls = controls;
    mods.topScale *= draft.top;
    mods.accelScale *= draft.accel;
    const ev = stepCar(e.car, controls, sp, dt, mods);
    if (ev && ev.type === 'scrape') emit(race, 'scrape', { id: e.id, side: ev.side, intensity: ev.intensity });
    const dEv = updateDrift(e.drift, e.car, dt, Boolean(ev));
    if (dEv && e.isPlayer) emit(race, dEv.type, { id: e.id, ...dEv });
  }

  for (const hit of resolveContacts(race.entries)) emit(race, 'contact', hit);

  for (const e of race.entries) {
    e.dist += deltaS(sp, e.lastS, e.car.s);
    e.lastS = e.car.s;
    recordMarkers(e, race.clock);
    if (e.finished) continue;
    if (e.isPlayer && race.ghost) recordGhost(race.ghost, e.car, race.clock - e.lapStart, e.dist - (e.lap - 1) * sp.length);
    const done = updateLapTimer(e, sp.length, race.clock);
    if (done) {
      if (e.isPlayer && race.ghost) finishGhostLap(race.ghost, done.time);
      emit(race, 'lap', { id: e.id, ...done });
      if (e.lap > race.laps) {
        e.finished = true;
        e.finishTime = race.clock;
        e.lap = race.laps;
        if (e.isPlayer) { e.autopilot = true; race.finishedAt = race.clock; }
        emit(race, 'finish', { id: e.id });
      } else if (e.isPlayer && e.lap === race.laps && !race.finalLapCalled) {
        race.finalLapCalled = true;
        emit(race, 'final-lap');
      }
    }
  }

  race.order = computeStandings(race.entries, race.clock);
  if (!player.finished) {
    // wrong way: moving against the track direction for more than a second
    const pc = player.car;
    const along = pc.vx * sp.tx[pc.index] + pc.vz * sp.tz[pc.index];
    race.wrongWay = along < -3 ? (race.wrongWay ?? 0) + dt : 0;
    if (race.wrongWay > 1 && race.wrongWay - dt <= 1) emit(race, 'wrong-way');
    race.stats.topSpeed = Math.max(race.stats.topSpeed, player.car.speed);
    if (race.events.some((ev) => ev.type === 'scrape' && ev.id === player.id)) race.stats.scrapes += 1;
  }
  if (race.mode !== 'trial' && !player.finished) {
    if (player.position < race.lastPlayerPos) race.stats.overtakes += 1;
    if (player.position < race.lastPlayerPos) emit(race, 'overtake', { position: player.position, passed: race.order[player.position].driver.short });
    else if (player.position > race.lastPlayerPos) emit(race, 'lost-position', { position: player.position, by: race.order[player.position - 2].driver.short });
  }
  if (player.finished && race.events.some((ev) => ev.type === 'finish' && ev.id === player.id)) {
    const second = race.order[1];
    if (race.mode !== 'trial' && player.position <= 2 && second && Math.abs(second.gap) < 0.25) emit(race, 'photo-finish');
  }
  race.lastPlayerPos = player.position;

  const allDone = race.entries.every((e) => e.finished);
  if (race.finishedAt !== null && (allDone || race.clock - race.finishedAt > AFTER_FINISH)) finishRace(race);
  return race.events;
}

/** Closes the race: cars still running get a finish time projected from their pace. */
export function finishRace(race) {
  if (race.phase === 'finished') return race.results;
  const total = race.laps * race.sp.length;
  for (const e of race.entries) {
    if (e.finished) continue;
    const pace = Math.max(20, e.dist / Math.max(1, race.clock));
    e.finishTime = race.clock + Math.max(0, total - e.dist) / pace;
    e.finished = true;
  }
  race.order = computeStandings(race.entries, race.clock);
  race.phase = 'finished';
  const winner = race.order[0];
  race.results = race.order.map((e) => ({
    id: e.id, name: e.driver.name, short: e.driver.short, car: carById(e.driver.car).name, style: e.driver.personality,
    position: e.position, time: e.finishTime, gap: e.finishTime - winner.finishTime,
    bestLap: e.bestLap, lapTimes: [...e.lapTimes], isPlayer: e.isPlayer, livery: e.driver.livery,
  }));
  return race.results;
}
