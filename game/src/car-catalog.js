// The three cars: each has its own handling (grip, drift or top speed) and its own body
// shape, which the 3D model and the menu silhouettes are both built from.

export const CARS = [
  {
    id: 'vanta',
    name: 'VANTA GT',
    role: 'GRIP',
    livery: [0xff3b30, 0xffffff],
    blurb: 'Low wedge, planted in every corner',
    top: 71, accel: 15.5, brake: 31, latGrip: 24, grip: 9.5, turn: 1.95, turnFalloff: 42,
    hbGrip: 0.35, driftYaw: 1.35,
    body: { length: 4.5, width: 2.0, height: 0.85, cabinLength: 1.6, cabinHeight: 0.45, cabinOffset: -0.25, nose: 0.6, wing: 'low', wheel: 0.36 },
    stats: { speed: 3, grip: 5, drift: 2 },
  },
  {
    id: 'kestrel',
    name: 'KESTREL RS',
    role: 'DRIFT',
    livery: [0xffcc33, 0x111111],
    blurb: 'Short boxy coupe that loves to slide',
    top: 68, accel: 16.5, brake: 27, latGrip: 19, grip: 5.2, turn: 2.25, turnFalloff: 38,
    hbGrip: 0.22, driftYaw: 1.7,
    body: { length: 4.0, width: 1.9, height: 1.0, cabinLength: 1.9, cabinHeight: 0.6, cabinOffset: -0.1, nose: 0.25, wing: 'tall', wheel: 0.38 },
    stats: { speed: 2, grip: 3, drift: 5 },
  },
  {
    id: 'lancer',
    name: 'LANCER 800',
    role: 'TOP SPEED',
    livery: [0x3fe3ff, 0x1d2a6b],
    blurb: 'Long-nose streamliner, fastest on the straights',
    top: 79, accel: 13.5, brake: 25, latGrip: 20.5, grip: 7.5, turn: 1.7, turnFalloff: 46,
    hbGrip: 0.3, driftYaw: 1.3,
    body: { length: 5.0, width: 1.95, height: 0.75, cabinLength: 1.3, cabinHeight: 0.42, cabinOffset: -0.7, nose: 1.4, wing: 'fin', wheel: 0.35 },
    stats: { speed: 5, grip: 3, drift: 2 },
  },
];

export function carById(id) {
  return CARS.find((c) => c.id === id) ?? CARS[0];
}

/** A car spec with garage upgrades applied: each upgrade multiplies one field. */
export function tunedSpec(base, upgrades = []) {
  const spec = { ...base };
  for (const u of upgrades) {
    for (const [field, mult] of Object.entries(u.effect)) spec[field] *= mult;
  }
  return spec;
}
