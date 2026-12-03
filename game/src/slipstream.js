// Slipstream: a car tucked in 6-40 m behind another, nearly in line with it, charges a draft
// that raises its top speed and acceleration, and trickles boost into the meter.
import { deltaS } from './track-spline.js';

const MIN_GAP = 5;
const MAX_GAP = 40;
const MAX_LATERAL = 3.4;

/** Updates every car's draft (0..1) in place; returns the ids of cars that just reached a full draft. */
export function updateSlipstream(sp, entries, dt) {
  const full = [];
  for (const e of entries) {
    let inDraft = false;
    for (const other of entries) {
      if (other === e) continue;
      const gap = deltaS(sp, e.car.s, other.car.s);
      if (gap > MIN_GAP && gap < MAX_GAP && Math.abs(other.car.lateral - e.car.lateral) < MAX_LATERAL && other.car.speed > 20) {
        inDraft = true;
        break;
      }
    }
    const before = e.draft;
    e.draft = inDraft ? Math.min(1, e.draft + dt / 1.1) : Math.max(0, e.draft - dt / 0.6);
    if (inDraft) e.car.boost = Math.min(1, e.car.boost + 0.03 * dt);
    if (before < 1 && e.draft >= 1) full.push(e.id);
  }
  return full;
}

/** The top-speed and acceleration multipliers a draft gives. */
export function draftScale(draft) {
  return { top: 1 + 0.075 * draft, accel: 1 + 0.12 * draft };
}
