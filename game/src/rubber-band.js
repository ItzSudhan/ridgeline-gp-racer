// Keeps the field close without cheating: a rival far behind the player gets a little more
// engine and a rival far ahead a little less, never more than a few percent, and never any
// extra grip or braking, so corners still decide the race.

const MAX_HELP = 0.055;
const MAX_HOLD = 0.04;
const FULL_GAP = 260;

/** Engine multipliers for a rival from its distance to the player (metres of total progress). */
export function rubberBand(rivalProgress, playerProgress) {
  const gap = playerProgress - rivalProgress;
  if (gap > 0) {
    const k = Math.min(1, gap / FULL_GAP);
    return { top: 1 + MAX_HELP * k, accel: 1 + MAX_HELP * 1.5 * k };
  }
  const k = Math.min(1, -gap / FULL_GAP);
  return { top: 1 - MAX_HOLD * k, accel: 1 - MAX_HOLD * k };
}
