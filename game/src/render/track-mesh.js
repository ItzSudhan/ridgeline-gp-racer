// Turns the track spline into geometry: the tarmac with edge and centre lines, red-and-white
// kerbs on every corner, run-off, striped barriers with a glowing top rail, and the ground.
import * as THREE from '../../vendor/three/three.module.min.js';
import { BARRIER_OFFSET, KERB_WIDTH, ROAD_HALF_WIDTH } from '../config.js';

const KERB_CURVATURE = 1 / 260;

/** A flat strip between two lateral offsets; colorAt(i) gives each 2 m segment's colour (or null to skip it). */
function flatStrip(sp, latA, latB, y, colorAt) {
  const pos = [];
  const col = [];
  const c = new THREE.Color();
  for (let i = 0; i < sp.n; i++) {
    const k = (i + 1) % sp.n;
    const hex = colorAt(i);
    if (hex === null) continue;
    c.set(hex);
    const a1x = sp.px[i] + sp.nx[i] * latA, a1z = sp.pz[i] + sp.nz[i] * latA;
    const b1x = sp.px[i] + sp.nx[i] * latB, b1z = sp.pz[i] + sp.nz[i] * latB;
    const a2x = sp.px[k] + sp.nx[k] * latA, a2z = sp.pz[k] + sp.nz[k] * latA;
    const b2x = sp.px[k] + sp.nx[k] * latB, b2z = sp.pz[k] + sp.nz[k] * latB;
    pos.push(a1x, y, a1z, b1x, y, b1z, a2x, y, a2z, b1x, y, b1z, b2x, y, b2z, a2x, y, a2z);
    for (let v = 0; v < 6; v++) col.push(c.r, c.g, c.b);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  return geo;
}

/** A vertical wall along a lateral offset. */
function wallStrip(sp, lat, y0, y1, colorAt) {
  const pos = [];
  const col = [];
  const c = new THREE.Color();
  for (let i = 0; i < sp.n; i++) {
    const k = (i + 1) % sp.n;
    c.set(colorAt(i));
    const x1 = sp.px[i] + sp.nx[i] * lat, z1 = sp.pz[i] + sp.nz[i] * lat;
    const x2 = sp.px[k] + sp.nx[k] * lat, z2 = sp.pz[k] + sp.nz[k] * lat;
    pos.push(x1, y0, z1, x1, y1, z1, x2, y0, z2, x1, y1, z1, x2, y1, z2, x2, y0, z2);
    for (let v = 0; v < 6; v++) col.push(c.r, c.g, c.b);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  return geo;
}

export function buildTrackMesh(track) {
  const sp = track.spline;
  const p = track.palette;
  const group = new THREE.Group();
  const lambert = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });

  const ground = new THREE.Mesh(new THREE.CircleGeometry(3000, 48), new THREE.MeshLambertMaterial({ color: p.ground }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.05;
  group.add(ground);

  const road = new THREE.Color(p.road);
  const roadDark = road.clone().multiplyScalar(0.86).getHex();
  const roadLight = road.clone().multiplyScalar(1.08).getHex();
  group.add(new THREE.Mesh(flatStrip(sp, -ROAD_HALF_WIDTH, ROAD_HALF_WIDTH, 0.02, (i) => ((i * 7919) % 5 === 0 ? roadDark : (i * 104729) % 7 === 0 ? roadLight : p.road)), lambert));

  const lineMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  group.add(new THREE.Mesh(flatStrip(sp, -ROAD_HALF_WIDTH + 0.3, -ROAD_HALF_WIDTH + 0.6, 0.04, () => p.roadLine), lineMat));
  group.add(new THREE.Mesh(flatStrip(sp, ROAD_HALF_WIDTH - 0.6, ROAD_HALF_WIDTH - 0.3, 0.04, () => p.roadLine), lineMat));
  group.add(new THREE.Mesh(flatStrip(sp, -0.18, 0.18, 0.04, (i) => (Math.floor(i / 3) % 2 === 0 ? p.roadLine : null)), lineMat));

  // kerbs: striped where the road bends, plain shoulder elsewhere
  const kerb = (i) => {
    const bend = Math.abs(sp.curv[i]) > KERB_CURVATURE;
    if (!bend) return new THREE.Color(p.road).multiplyScalar(0.7).getHex();
    return Math.floor(i / 2) % 2 === 0 ? p.kerbA : p.kerbB;
  };
  group.add(new THREE.Mesh(flatStrip(sp, -ROAD_HALF_WIDTH - KERB_WIDTH, -ROAD_HALF_WIDTH, 0.05, kerb), lambert));
  group.add(new THREE.Mesh(flatStrip(sp, ROAD_HALF_WIDTH, ROAD_HALF_WIDTH + KERB_WIDTH, 0.05, kerb), lambert));

  // run-off between kerb and barrier
  const runoff = new THREE.Color(p.groundFar).lerp(new THREE.Color(p.road), 0.35).getHex();
  group.add(new THREE.Mesh(flatStrip(sp, -BARRIER_OFFSET, -ROAD_HALF_WIDTH - KERB_WIDTH, 0.01, () => runoff), lambert));
  group.add(new THREE.Mesh(flatStrip(sp, ROAD_HALF_WIDTH + KERB_WIDTH, BARRIER_OFFSET, 0.01, () => runoff), lambert));

  // barriers: blocks of colour, then a bright rail on top
  const block = (i) => (Math.floor(i / 3) % 2 === 0 ? p.barrierA : p.barrierB);
  for (const side of [-1, 1]) {
    group.add(new THREE.Mesh(wallStrip(sp, side * BARRIER_OFFSET, 0, 1.15, block), lambert));
    group.add(new THREE.Mesh(wallStrip(sp, side * (BARRIER_OFFSET + 0.02), 1.15, 1.4, () => p.barrierB), lineMat));
  }
  return group;
}
