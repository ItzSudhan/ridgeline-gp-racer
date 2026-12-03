// Tyre smoke: a pool of soft sprites puffed from the rear wheels while a car slides, launches
// or runs off the road; each grows, rises a little and fades. Dust-coloured on the desert.
import * as THREE from '../../vendor/three/three.module.min.js';
import { puffTexture } from './textures.js';

const POOL = 260;

export function createTyreSmoke(scene, tint = 0xf0f0f0) {
  const tex = puffTexture();
  const puffs = [];
  for (let i = 0; i < POOL; i++) {
    const mat = new THREE.SpriteMaterial({ map: tex, color: tint, transparent: true, opacity: 0, depthWrite: false });
    const sprite = new THREE.Sprite(mat);
    sprite.visible = false;
    scene.add(sprite);
    puffs.push({ sprite, life: 0, max: 1, vx: 0, vy: 0, vz: 0, size: 1 });
  }
  let next = 0;

  function emit(x, y, z, vx, vz, strength) {
    const p = puffs[next];
    next = (next + 1) % POOL;
    p.sprite.position.set(x, y, z);
    p.vx = vx * 0.25 + (Math.random() - 0.5) * 1.5;
    p.vz = vz * 0.25 + (Math.random() - 0.5) * 1.5;
    p.vy = 0.8 + Math.random() * 0.8;
    p.max = 1.1 + strength * 0.9;
    p.life = p.max;
    p.size = 2.2 + strength * 2.8;
    p.sprite.visible = true;
  }

  /** Ages the puffs; puffs close to the camera thin out so the smoke never blinds the chase view. */
  function update(dt, camera) {
    for (const p of puffs) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) { p.sprite.visible = false; continue; }
      const k = 1 - p.life / p.max;
      p.sprite.position.x += p.vx * dt;
      p.sprite.position.y += p.vy * dt;
      p.sprite.position.z += p.vz * dt;
      const s = p.size * (1 + k * 3.2);
      p.sprite.scale.set(s, s, 1);
      const near = camera ? Math.min(1, Math.max(0, (p.sprite.position.distanceTo(camera.position) - 5) / 9)) : 1;
      p.sprite.material.opacity = 0.8 * (1 - k * k) * near;
    }
  }
  return { emit, update };
}
