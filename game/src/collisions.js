// Car-to-car contact: overlapping cars are pushed apart and trade a little speed, and a hard
// hit is reported so the race can show a callout and sparks.
import { CAR_RADIUS } from './config.js';

export function resolveContacts(entries) {
  const hits = [];
  const min = CAR_RADIUS * 2;
  for (let i = 0; i < entries.length; i++) {
    const a = entries[i].car;
    for (let j = i + 1; j < entries.length; j++) {
      const b = entries[j].car;
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const d2 = dx * dx + dz * dz;
      if (d2 >= min * min || d2 < 1e-6) continue;
      const d = Math.sqrt(d2);
      const nx = dx / d;
      const nz = dz / d;
      const overlap = (min - d) / 2;
      a.x -= nx * overlap; a.z -= nz * overlap;
      b.x += nx * overlap; b.z += nz * overlap;
      const rel = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
      if (rel < 0) {
        const impulse = -rel * 0.55;
        a.vx -= nx * impulse; a.vz -= nz * impulse;
        b.vx += nx * impulse; b.vz += nz * impulse;
        if (-rel > 2.5) hits.push({ a: entries[i].id, b: entries[j].id, x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, intensity: Math.min(1, -rel / 10) });
      }
    }
  }
  return hits;
}
