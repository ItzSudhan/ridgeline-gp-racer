// Rival drivers: each reads the road ahead (curvature to a braking speed), steers by pure
// pursuit toward its own line, picks a side to pass a slower car, defends or drafts by
// personality, and uses boost on straights. The same driver also flies the player's car on
// autopilot for the tests and screenshots.
import { deltaS, pointAt, sampleAt, wrapAngle } from './track-spline.js';

const SCAN_STEP = 4;

export function createBrain(driver, rng) {
  return {
    driver,
    rng,
    side: 0,
    sideTimer: 0,
    mistake: 0,
    wobble: rng.range(-0.6, 0.6),
  };
}

/** The fastest speed this car should be doing now so it can make every corner within reach. */
export function targetSpeed(sp, car, skill, brakeBias) {
  const spec = car.spec;
  const v = Math.max(car.speed, 10);
  const reach = (v * v) / (2 * spec.brake * 0.8) + 30;
  let target = spec.top * 1.2;
  for (let d = 0; d <= reach; d += SCAN_STEP) {
    const c = Math.abs(sampleAt(sp, car.s + d).curv);
    const vc = Math.sqrt((spec.latGrip * 0.93 * skill) / Math.max(c, 1e-4));
    const allowed = Math.sqrt(vc * vc + (2 * spec.brake * 0.82 * d) / brakeBias);
    if (allowed < target) target = allowed;
  }
  return target;
}

/** Driving inputs for one AI car this step. entries: every car in the race ({ id, car }). */
export function aiControls(sp, brain, self, entries, dt) {
  const car = self.car;
  const d = brain.driver;
  const ahead = sampleAt(sp, car.s + 28);
  // racing line: drift toward the inside of the coming corner
  let lat = d.line + brain.wobble - Math.sign(ahead.curv) * Math.min(4.5, Math.abs(ahead.curv) * 420);

  // traffic: pick a side to pass, defend against a car close behind
  brain.sideTimer = Math.max(0, brain.sideTimer - dt);
  let blocked = false;
  for (const other of entries) {
    if (other === self) continue;
    const gap = deltaS(sp, car.s, other.car.s);
    const dl = other.car.lateral - car.lateral;
    if (gap > 0 && gap < 16 + car.speed * 0.25 && Math.abs(dl) < 3 && other.car.speed < car.speed + 1) {
      blocked = true;
      if (brain.sideTimer <= 0) {
        brain.side = dl > 0 ? -1 : 1;
        if (Math.abs(other.car.lateral + brain.side * 4) > 7) brain.side = -brain.side;
        brain.sideTimer = 1.4;
      }
    }
    if (d.defend > 0.5 && gap < 0 && gap > -14 && brain.sideTimer <= 0) {
      lat += Math.max(-2, Math.min(2, other.car.lateral - car.lateral)) * d.defend * 0.5;
    }
    if (d.draftLove > 0.6 && gap > 8 && gap < 45 && !blocked) {
      lat += (other.car.lateral - lat) * 0.3 * d.draftLove;
    }
  }
  if (brain.sideTimer > 0) lat += brain.side * 4.2;
  lat = Math.max(-6.2, Math.min(6.2, lat));

  // steering: pure pursuit toward a point down the road
  const look = 9 + Math.max(0, car.speed) * 0.42;
  const p = pointAt(sp, car.s + look, lat);
  const desired = Math.atan2(p.x - car.x, p.z - car.z);
  const err = wrapAngle(desired - car.h);
  const steer = Math.max(-1, Math.min(1, err * 2.6 - car.yawRate * 0.12));

  // speed: brake for what is coming, with the occasional wildcard lift
  brain.mistake = Math.max(0, brain.mistake - dt);
  if (d.aggression > 0.85 && brain.rng.next() < 0.0009) brain.mistake = 0.5;
  const target = targetSpeed(sp, car, d.skill, d.brakeBias) * (brain.mistake > 0 ? 0.85 : 1);
  const v = car.speed;
  const throttle = v < target - 0.5 ? 1 : v < target + 1 ? 0.35 : 0;
  const brake = v > target + 1.5 ? Math.min(1, 0.35 + (v - target) / 6) : 0;
  const straight = Math.abs(ahead.curv) < 0.002 && Math.abs(sampleAt(sp, car.s + 90).curv) < 0.003;
  const boost = straight && car.boost > 0.45 && (blocked || d.aggression > 0.7) && v > 30;
  return { throttle, brake, steer, handbrake: false, boost };
}
