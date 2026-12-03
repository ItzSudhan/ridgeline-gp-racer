// Arcade car physics on the track plane: engine, brakes, drag, steering, a lateral grip
// limit (so a corner taken too fast slides wide), handbrake slides, nitro, off-track
// drag and barrier scrapes. Pure functions, no rendering: the tests and AI use it too.
import { BARRIER_OFFSET, CAR_HALF_WIDTH, KERB_WIDTH, ROAD_HALF_WIDTH } from './config.js';
import { pointAt, projectToTrack } from './track-spline.js';

const GEAR_COUNT = 6;

/** A car resting at distance s and lateral offset on the track, facing along it. */
export function createCar(sp, s, lateral, spec) {
  const p = pointAt(sp, s, lateral);
  const proj = projectToTrack(sp, p.x, p.z);
  return {
    x: p.x, z: p.z, h: p.heading, vx: 0, vz: 0, yawRate: 0, steer: 0,
    speed: 0, slip: 0, gear: 1, rpm: 0.15,
    index: proj.index, s: proj.s, lateral, offroad: false,
    boost: 0.35, nitro: false, scrape: 0, scrapeSide: 0, handbrake: false,
    spec,
  };
}

/**
 * Advances one car by dt. controls: { throttle 0..1, brake 0..1, steer -1..1 (positive = left),
 * handbrake bool, boost bool }. mods: { topScale, accelScale } from slipstream and rubber-banding.
 * Returns an event or null: { type: 'scrape', side, intensity }.
 */
export function stepCar(car, controls, sp, dt, mods = { topScale: 1, accelScale: 1 }) {
  const spec = car.spec;
  const fx = Math.sin(car.h);
  const fz = Math.cos(car.h);
  const rx = -fz;
  const rz = fx;
  let vf = car.vx * fx + car.vz * fz;
  let vr = car.vx * rx + car.vz * rz;

  // nitro from the boost meter
  car.nitro = Boolean(controls.boost) && car.boost > 0.02 && vf > 5;
  if (car.nitro) car.boost = Math.max(0, car.boost - 0.32 * dt);

  const top = spec.top * mods.topScale * (car.nitro ? 1.12 : 1) * (car.offroad ? 0.62 : 1);
  const accel = spec.accel * mods.accelScale * (car.nitro ? 1.45 : 1);

  if (controls.throttle > 0 && vf < top) {
    const fall = Math.max(0.12, 1 - (Math.max(0, vf) / top) ** 2);
    vf += accel * controls.throttle * fall * dt;
  }
  if (controls.brake > 0) {
    if (vf > 0.5) vf = Math.max(0, vf - spec.brake * controls.brake * dt);
    else vf = Math.max(-9, vf - 7 * controls.brake * dt);
  }
  if (controls.throttle <= 0 && controls.brake <= 0) vf -= Math.sign(vf) * Math.min(Math.abs(vf), 2.2 * dt);
  vf -= vf * (car.offroad ? 0.55 : 0.012) * dt;
  if (vf > top) vf -= Math.min(vf - top, 9 * dt);

  // steering: yaw rate falls off with speed, a handbrake slide swings the tail
  car.handbrake = Boolean(controls.handbrake) && vf > 8;
  const steerTarget = Math.max(-1, Math.min(1, controls.steer));
  car.steer += (steerTarget - car.steer) * Math.min(1, dt * 9);
  const speedTurn = Math.min(1, Math.abs(vf) / 7) * Math.sign(vf || 1);
  let yawTarget = car.steer * spec.turn * speedTurn / (1 + Math.abs(vf) / spec.turnFalloff);
  const sliding = car.handbrake || Math.abs(car.slip) > 0.22;
  if (sliding) yawTarget *= spec.driftYaw;
  car.yawRate += (yawTarget - car.yawRate) * Math.min(1, dt * (sliding ? 5 : 8));

  // lateral grip: the tyres pull velocity back toward the heading, up to a grip limit
  const latLimit = spec.latGrip * (car.handbrake ? spec.hbGrip : 1) * (car.offroad ? 0.7 : 1);
  const want = vr * (1 - Math.exp(-spec.grip * (car.handbrake ? spec.hbGrip : 1) * dt));
  const cap = latLimit * dt;
  vr -= Math.max(-cap, Math.min(cap, want));
  // a slide scrubs speed
  vf -= Math.min(Math.abs(vf), Math.abs(vr) * 0.18 * dt);

  car.vx = vf * fx + vr * rx;
  car.vz = vf * fz + vr * rz;
  car.h += car.yawRate * dt;
  car.x += car.vx * dt;
  car.z += car.vz * dt;
  car.speed = vf;
  car.slip = Math.abs(vf) > 3 ? Math.atan2(vr, Math.abs(vf)) : 0;

  // gears and rev needle for the speedometer
  const ratio = Math.max(0, vf) / spec.top;
  const g = Math.min(GEAR_COUNT - 1, Math.floor(ratio * GEAR_COUNT * 0.98));
  car.gear = vf < -0.5 ? 0 : g + 1;
  car.rpm = Math.min(1, 0.18 + (ratio * GEAR_COUNT - g) * 0.8);

  // track position, off-track and barriers
  const proj = projectToTrack(sp, car.x, car.z, car.index);
  car.index = proj.index;
  car.s = proj.s;
  car.lateral = proj.lateral;
  car.offroad = Math.abs(proj.lateral) > ROAD_HALF_WIDTH + KERB_WIDTH;
  car.scrape = Math.max(0, car.scrape - dt);
  const wall = BARRIER_OFFSET - CAR_HALF_WIDTH;
  if (Math.abs(proj.lateral) > wall) {
    const side = Math.sign(proj.lateral);
    const push = (Math.abs(proj.lateral) - wall) * side;
    const nx = sp.nx[proj.index];
    const nz = sp.nz[proj.index];
    car.x -= nx * push;
    car.z -= nz * push;
    const vn = car.vx * nx + car.vz * nz;
    const into = vn * side;
    if (into > 0) {
      car.vx -= nx * vn * 1.3;
      car.vz -= nz * vn * 1.3;
    }
    const keep = 1 - Math.min(0.5, 0.04 + Math.max(0, into) * 0.03);
    car.vx *= keep;
    car.vz *= keep;
    car.yawRate *= 0.6;
    car.lateral = wall * side;
    car.scrape = 0.35;
    car.scrapeSide = side;
    return { type: 'scrape', side, intensity: Math.min(1, 0.3 + Math.max(0, into) / 12) };
  }
  return null;
}

/** Puts a car back on the centre line facing forward (the R key, or after leaving the map). */
export function resetCar(car, sp) {
  const p = pointAt(sp, car.s, 0);
  car.x = p.x; car.z = p.z; car.h = p.heading;
  car.vx = 0; car.vz = 0; car.yawRate = 0; car.slip = 0; car.lateral = 0;
}
