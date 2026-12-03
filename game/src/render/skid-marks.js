// Skid marks: dark rubber strips laid on the road behind each rear tyre while it slides, kept
// in a ring buffer of quads so the oldest marks fade out of existence.
import * as THREE from '../../vendor/three/three.module.min.js';

const MAX_QUADS = 2400;
const WIDTH = 0.32;

export function createSkidMarks(scene) {
  const positions = new Float32Array(MAX_QUADS * 6 * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setDrawRange(0, 0);
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x0a0a0a, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide }));
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  scene.add(mesh);
  let count = 0;
  let head = 0;
  const last = new Map();

  /** Extends the mark for one tyre (key) to (x, z); `active` false lifts the tyre off. */
  function mark(key, x, z, active) {
    const prev = last.get(key);
    if (!active) { last.delete(key); return; }
    if (prev) {
      const dx = x - prev.x;
      const dz = z - prev.z;
      const len = Math.hypot(dx, dz);
      if (len < 0.5) return;
      if (len < 6) {
        const nx = (-dz / len) * WIDTH;
        const nz = (dx / len) * WIDTH;
        const y = 0.055;
        const o = head * 18;
        positions.set([
          prev.x - nx, y, prev.z - nz, prev.x + nx, y, prev.z + nz, x - nx, y, z - nz,
          prev.x + nx, y, prev.z + nz, x + nx, y, z + nz, x - nx, y, z - nz,
        ], o);
        head = (head + 1) % MAX_QUADS;
        count = Math.min(MAX_QUADS, count + 1);
        geo.setDrawRange(0, count * 6);
        geo.attributes.position.needsUpdate = true;
      }
    }
    last.set(key, { x, z });
  }
  return { mark };
}
