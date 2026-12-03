// Trackside scenery for each setting, placed by a seeded scatter that keeps clear of the road:
// the coast's sea, cliffs, palms, villas and lighthouse; the city's lit towers, neon signs and
// street lamps; the canyon's layered red mesas, cacti and boulders.
import * as THREE from '../../vendor/three/three.module.min.js';
import { BARRIER_OFFSET } from '../config.js';
import { createRandom } from '../random.js';
import { pointAt, projectToTrack, trackBounds } from '../track-spline.js';
import { signTexture, windowsTexture } from './textures.js';

/** Random spots at least `clear` metres from the centre line, inside the track's bounds plus a margin. */
function scatter(sp, rng, count, clear, margin, maxClear = Infinity) {
  const b = trackBounds(sp);
  const out = [];
  let tries = 0;
  while (out.length < count && tries < count * 30) {
    tries++;
    const x = rng.range(b.minX - margin, b.maxX + margin);
    const z = rng.range(b.minZ - margin, b.maxZ + margin);
    const pr = projectToTrack(sp, x, z);
    const d = Math.abs(pr.lateral);
    if (d > clear && d < maxClear) out.push({ x, z, d });
  }
  return out;
}

function instanced(geo, mat, items, place) {
  const mesh = new THREE.InstancedMesh(geo, mat, items.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const p = new THREE.Vector3();
  const e = new THREE.Euler();
  items.forEach((it, i) => {
    const t = place(it, i);
    p.set(t.x, t.y ?? 0, t.z);
    e.set(t.rx ?? 0, t.ry ?? 0, t.rz ?? 0);
    q.setFromEuler(e);
    s.set(t.sx ?? 1, t.sy ?? 1, t.sz ?? 1);
    m.compose(p, q, s);
    mesh.setMatrixAt(i, m);
  });
  return mesh;
}

/** Points along both sides of the road, every `step` metres, just behind the barrier. */
function roadside(sp, step, offset) {
  const out = [];
  for (let s = 0; s < sp.length; s += step) {
    for (const side of [-1, 1]) {
      const p = pointAt(sp, s, side * offset);
      out.push({ x: p.x, z: p.z, h: p.heading, side, s });
    }
  }
  return out;
}

function palms(group, spots, rng) {
  const trunkGeo = new THREE.CylinderGeometry(0.35, 0.55, 11, 6);
  trunkGeo.translate(0, 5.5, 0);
  const leafGeo = new THREE.ConeGeometry(4.5, 2.2, 7);
  leafGeo.translate(0, 11, 0);
  group.add(instanced(trunkGeo, new THREE.MeshLambertMaterial({ color: 0x7a5a3a }), spots, (it) => ({ x: it.x, z: it.z, rz: rng.range(-0.15, 0.15), sy: rng.range(0.8, 1.3) })));
  group.add(instanced(leafGeo, new THREE.MeshLambertMaterial({ color: 0x2f6b3a }), spots, (it) => ({ x: it.x, z: it.z, ry: rng.range(0, 6), sy: rng.range(0.8, 1.3) })));
}

function buildCoast(track, group, rng) {
  const sp = track.spline;
  const p = track.palette;
  const b = trackBounds(sp);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(7000, 3000), new THREE.MeshLambertMaterial({ color: p.water, emissive: 0x3a1a20 }));
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(0, 0.03, b.maxZ + 40 + 1500);
  group.add(sea);
  const beach = new THREE.Mesh(new THREE.PlaneGeometry(7000, 26), new THREE.MeshLambertMaterial({ color: 0xe8c58f }));
  beach.rotation.x = -Math.PI / 2;
  beach.position.set(0, 0.02, b.maxZ + 30);
  group.add(beach);
  // sun glitter on the water
  const glitter = new THREE.Mesh(new THREE.PlaneGeometry(160, 1800), new THREE.MeshBasicMaterial({ color: 0xffb070, transparent: true, opacity: 0.35, fog: false }));
  glitter.rotation.x = -Math.PI / 2;
  glitter.position.set(-200, 0.06, b.maxZ + 1000);
  group.add(glitter);

  const land = scatter(sp, rng, 260, BARRIER_OFFSET + 6, 260).filter((s) => s.z < b.maxZ + 10);
  palms(group, land.slice(0, 120), rng);
  const rockGeo = new THREE.DodecahedronGeometry(1, 0);
  group.add(instanced(rockGeo, new THREE.MeshLambertMaterial({ color: 0x8a7464 }), land.slice(120, 200), (it) => {
    const k = rng.range(2, 7);
    return { x: it.x, z: it.z, y: k * 0.3, sx: k, sy: k * 0.7, sz: k * 1.2, ry: rng.range(0, 6) };
  }));
  // villas with terracotta roofs
  const villas = land.slice(200).filter((s) => s.d > 40);
  group.add(instanced(new THREE.BoxGeometry(12, 7, 10), new THREE.MeshLambertMaterial({ color: 0xf2e8d8 }), villas, (it) => ({ x: it.x, y: 3.5, z: it.z, ry: rng.range(0, 3) })));
  const roofGeo = new THREE.ConeGeometry(9, 4, 4);
  group.add(instanced(roofGeo, new THREE.MeshLambertMaterial({ color: 0xc0532e }), villas, (it) => ({ x: it.x, y: 9, z: it.z, ry: Math.PI / 4 })));
  // cliffs inland
  const cliffs = [];
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    cliffs.push({ x: (b.minX + b.maxX) / 2 + Math.cos(a) * 900, z: (b.minZ + b.maxZ) / 2 - 200 + Math.sin(a) * 700 });
  }
  group.add(instanced(new THREE.CylinderGeometry(70, 110, 1, 7), new THREE.MeshLambertMaterial({ color: 0x8c6a5a }), cliffs.filter((c) => c.z < b.maxZ - 100), () => ({ x: 0, z: 0 })));
  const cliffMesh = group.children[group.children.length - 1];
  cliffs.filter((c) => c.z < b.maxZ - 100).forEach((c, i) => {
    const h = rng.range(60, 140);
    cliffMesh.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(c.x, h / 2, c.z), new THREE.Quaternion(), new THREE.Vector3(1, h, 1)));
  });
  // lighthouse at the far headland
  const lh = new THREE.Group();
  for (let k = 0; k < 6; k++) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(3.2 - k * 0.25, 3.4 - k * 0.25, 4, 12), new THREE.MeshLambertMaterial({ color: k % 2 === 0 ? 0xf4f4f4 : 0xd2302a }));
    ring.position.y = 2 + k * 4;
    lh.add(ring);
  }
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(2.2, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfff2a0 }));
  lamp.position.y = 26;
  lh.add(lamp);
  lh.position.set(b.maxX + 45, 0, (b.minZ + b.maxZ) / 2 + 60);
  group.add(lh);
}

function buildCity(track, group, rng) {
  const sp = track.spline;
  const b = trackBounds(sp);
  const lit = ['#ffd27a', '#7ae8ff', '#ff7ad9', '#fff4d0'];
  const mats = [0, 1, 2, 3].map((k) => {
    const tex = windowsTexture(11 + k * 7, lit, '#0b0b16');
    tex.repeat.set(2, 3);
    return new THREE.MeshLambertMaterial({ color: 0x20202c, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.9 });
  });
  const spots = scatter(sp, rng, 220, BARRIER_OFFSET + 22, 300);
  const box = new THREE.BoxGeometry(1, 1, 1);
  box.translate(0, 0.5, 0);
  for (let k = 0; k < 4; k++) {
    const mine = spots.filter((_, i) => i % 4 === k);
    group.add(instanced(box, mats[k], mine, (it) => ({ x: it.x, z: it.z, sx: rng.range(18, 40), sz: rng.range(18, 40), sy: it.d < 60 ? rng.range(18, 50) : rng.range(40, 160) })));
  }
  // neon signs on poles facing the road
  const words = [['VELA', '#ff2fa0'], ['NOODLE 24', '#29e6ff'], ['ARCADE', '#ffe14a'], ['HOTEL', '#7aff8a'], ['SYNTH', '#b47aff'], ['RAMEN', '#ff6a3d']];
  const signMats = words.map(([w, c]) => new THREE.MeshBasicMaterial({ map: signTexture(w, c), side: THREE.DoubleSide }));
  const posts = roadside(sp, 70, BARRIER_OFFSET + 5);
  posts.forEach((pt, i) => {
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(12, 3), signMats[i % signMats.length]);
    sign.position.set(pt.x, 8 + (i % 3) * 2, pt.z);
    sign.rotation.y = pt.h + (Math.PI / 2) * pt.side;
    group.add(sign);
  });
  // street lamps
  const lamps = roadside(sp, 30, BARRIER_OFFSET + 1.5);
  const poleGeo = new THREE.CylinderGeometry(0.15, 0.2, 9, 5);
  poleGeo.translate(0, 4.5, 0);
  group.add(instanced(poleGeo, new THREE.MeshLambertMaterial({ color: 0x333344 }), lamps, (it) => ({ x: it.x, z: it.z })));
  const headGeo = new THREE.BoxGeometry(1.6, 0.3, 0.6);
  group.add(instanced(headGeo, new THREE.MeshBasicMaterial({ color: 0xbff6ff }), lamps, (it) => ({ x: it.x, y: 9, z: it.z, ry: it.h })));
  // harbour water to the south
  const water = new THREE.Mesh(new THREE.PlaneGeometry(6000, 2000), new THREE.MeshLambertMaterial({ color: track.palette.water, emissive: 0x0a0a30 }));
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, 0.02, b.minZ - 60 - 1000);
  group.add(water);
}

function buildDesert(track, group, rng) {
  const sp = track.spline;
  const b = trackBounds(sp);
  const layers = [0xb8532a, 0xd2763c, 0xa8442a, 0xe09456];
  const mesaSpots = scatter(sp, rng, 26, 90, 600, 900);
  for (const m of mesaSpots) {
    const r = rng.range(40, 110);
    let y = 0;
    const tiers = 2 + Math.floor(rng.next() * 3);
    for (let t = 0; t < tiers; t++) {
      const h = rng.range(14, 32);
      const tier = new THREE.Mesh(new THREE.CylinderGeometry(r * (1 - t * 0.08) * 0.96, r * (1 - t * 0.08), h, 9), new THREE.MeshLambertMaterial({ color: layers[(t + Math.floor(r)) % layers.length], flatShading: true }));
      tier.position.set(m.x, y + h / 2, m.z);
      tier.rotation.y = rng.range(0, 3);
      group.add(tier);
      y += h;
    }
  }
  const near = scatter(sp, rng, 260, BARRIER_OFFSET + 5, 200, 140);
  const cactusGeo = new THREE.CylinderGeometry(0.6, 0.7, 7, 7);
  cactusGeo.translate(0, 3.5, 0);
  const armGeo = new THREE.CylinderGeometry(0.4, 0.4, 3.5, 6);
  const green = new THREE.MeshLambertMaterial({ color: 0x4f7a3a });
  const cacti = near.slice(0, 110);
  group.add(instanced(cactusGeo, green, cacti, (it) => ({ x: it.x, z: it.z, sy: rng.range(0.7, 1.4) })));
  group.add(instanced(armGeo, green, cacti, (it) => ({ x: it.x + 1, y: 4, z: it.z, rz: -0.5 })));
  const rockGeo = new THREE.DodecahedronGeometry(1, 0);
  group.add(instanced(rockGeo, new THREE.MeshLambertMaterial({ color: 0x9a5a36, flatShading: true }), near.slice(110), (it) => {
    const k = rng.range(1.5, 6);
    return { x: it.x, z: it.z, y: k * 0.3, sx: k * 1.3, sy: k, sz: k, ry: rng.range(0, 6) };
  }));
  // a rock arch over the canyon straight, far off
  const arch = new THREE.Mesh(new THREE.TorusGeometry(60, 12, 6, 16, Math.PI), new THREE.MeshLambertMaterial({ color: 0xb8532a, flatShading: true }));
  arch.position.set((b.minX + b.maxX) / 2, 0, b.minZ - 260);
  group.add(arch);
}

export function buildScenery(track) {
  const group = new THREE.Group();
  const rng = createRandom(track.id.length * 977 + 13);
  if (track.scenery === 'coast') buildCoast(track, group, rng);
  else if (track.scenery === 'city') buildCity(track, group, rng);
  else buildDesert(track, group, rng);
  return group;
}
