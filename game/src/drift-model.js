// Drift scoring: a slide past the slip threshold builds a chain, holding it grows points and
// a multiplier, linking slides raises the multiplier, and a clean finish banks the points and
// fills the boost meter. A barrier scrape mid-drift drops the chain.

const SLIP_ON = 0.2;
const SLIP_OFF = 0.1;
const MIN_SPEED = 14;
const LINK_WINDOW = 0.9;

export function createDriftState() {
  return { active: false, angle: 0, points: 0, chain: 0, timer: 0, gap: 0, total: 0, best: 0 };
}

/**
 * Updates drift state for one car. Returns an event when a drift starts, banks or breaks:
 * { type: 'drift-start' } | { type: 'drift-bank', chain, points } | { type: 'drift-break' }.
 */
export function updateDrift(d, car, dt, scraped) {
  const slip = Math.abs(car.slip);
  const fast = car.speed > MIN_SPEED;
  if (scraped && d.active) {
    d.active = false; d.points = 0; d.chain = 0; d.gap = 0;
    return { type: 'drift-break' };
  }
  if (!d.active) {
    if (d.chain > 0) {
      d.gap += dt;
      if (d.gap > LINK_WINDOW) {
        const banked = Math.round(d.points);
        const chain = d.chain;
        d.total += banked;
        d.best = Math.max(d.best, banked);
        d.points = 0; d.chain = 0; d.gap = 0;
        car.boost = Math.min(1, car.boost + Math.min(0.35, banked / 2500));
        return { type: 'drift-bank', chain, points: banked };
      }
    }
    if (slip > SLIP_ON && fast) {
      d.active = true;
      d.chain += 1;
      d.timer = 0;
      d.gap = 0;
      return { type: 'drift-start', chain: d.chain };
    }
    return null;
  }
  d.angle = car.slip;
  d.timer += dt;
  d.points += slip * car.speed * dt * 9 * d.chain;
  if (slip < SLIP_OFF || !fast) d.active = false;
  return null;
}
