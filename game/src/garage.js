// Garage upgrades offered between championship rounds: pick one of three, each a trade-off
// on a different part of the car.

export const UPGRADES = [
  { id: 'turbo', name: 'TWIN TURBO', blurb: '+6% top speed, +8% acceleration', effect: { top: 1.06, accel: 1.08 } },
  { id: 'tyres', name: 'SOFT COMPOUND', blurb: '+12% cornering grip', effect: { latGrip: 1.12, grip: 1.1 } },
  { id: 'brakes', name: 'CARBON BRAKES', blurb: '+18% braking, sharper turn-in', effect: { brake: 1.18, turn: 1.05 } },
  { id: 'diff', name: 'DRIFT DIFF', blurb: 'Longer slides, faster boost refill', effect: { hbGrip: 0.8, driftYaw: 1.12 } },
];

/** Three upgrades the player has not taken yet, chosen by round so every cup offers a spread. */
export function upgradeChoices(taken, round) {
  const open = UPGRADES.filter((u) => !taken.some((t) => t.id === u.id));
  const rotated = open.slice(round % Math.max(1, open.length)).concat(open.slice(0, round % Math.max(1, open.length)));
  return rotated.slice(0, 3);
}
