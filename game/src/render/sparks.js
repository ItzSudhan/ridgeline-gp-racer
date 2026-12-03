// Sparks: short bright streaks thrown off where a car scrapes a barrier or hits another car,
// falling under gravity and cooling from white-yellow to orange as they die.
import * as THREE from '../../vendor/three/three.module.min.js';

const POOL = 400;

export function createSparks(scene) {
  const positions = new Float32Array(POOL * 2 * 3);
  const colors = new Float32Array(POOL * 2 * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  lines.frustumCulled = false;
  scene.add(lines);
  const sparks = Array.from({ length: POOL }, () => ({ life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }));
  let next = 0;

  function burst(x, y, z, dirX, dirZ, count) {
    for (let i = 0; i < count; i++) {
      const s = sparks[next];
      next = (next + 1) % POOL;
      s.x = x; s.y = y; s.z = z;
      s.vx = dirX * (6 + Math.random() * 10) + (Math.random() - 0.5) * 8;
      s.vz = dirZ * (6 + Math.random() * 10) + (Math.random() - 0.5) * 8;
      s.vy = 2 + Math.random() * 5;
      s.life = 0.35 + Math.random() * 0.45;
    }
  }

  function update(dt) {
    for (let i = 0; i < POOL; i++) {
      const s = sparks[i];
      const o = i * 6;
      if (s.life <= 0) {
        positions.fill(0, o, o + 6);
        colors.fill(0, o, o + 6);
        continue;
      }
      s.life -= dt;
      s.vy -= 14 * dt;
      s.x += s.vx * dt; s.y = Math.max(0.05, s.y + s.vy * dt); s.z += s.vz * dt;
      const tail = 0.045;
      positions[o] = s.x; positions[o + 1] = s.y; positions[o + 2] = s.z;
      positions[o + 3] = s.x - s.vx * tail; positions[o + 4] = s.y - s.vy * tail; positions[o + 5] = s.z - s.vz * tail;
      const heat = Math.min(1, s.life * 2.2);
      colors[o] = 1; colors[o + 1] = 0.55 + 0.45 * heat; colors[o + 2] = 0.2 * heat;
      colors[o + 3] = 1; colors[o + 4] = 0.35 * heat; colors[o + 5] = 0;
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
  }
  return { burst, update };
}
