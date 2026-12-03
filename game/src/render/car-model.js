// Builds a car from primitives with its livery: a low wedge (Vanta GT), a short boxy coupe
// with a tall wing (Kestrel RS) or a long-nosed streamliner with a fin (Lancer 800), each
// with wheels that spin and steer, glowing head and brake lights, a race number and a shadow.
import * as THREE from '../../vendor/three/three.module.min.js';
import { numberTexture } from './textures.js';

function box(w, h, l, color, opts = {}) {
  const mat = opts.basic ? new THREE.MeshBasicMaterial({ color }) : new THREE.MeshLambertMaterial({ color, ...opts.mat });
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, l), mat);
}

/** body: dimensions from the car catalog; livery: [main, accent]. Forward is +z. */
export function buildCarModel(body, livery, number, opts = {}) {
  const car = new THREE.Group();
  const root = new THREE.Group();
  car.add(root);
  const [main, accent] = livery;
  const L = body.length;
  const W = body.width;
  const H = body.height;
  const ride = body.wheel * 0.9;

  const lower = box(W, H * 0.55, L - body.nose, main);
  lower.position.set(0, ride + H * 0.28, -body.nose / 2);
  root.add(lower);
  // nose: a sloped wedge in front of the main tub
  const noseGeo = new THREE.BoxGeometry(W * 0.92, H * 0.32, body.nose + 0.6);
  noseGeo.translate(0, 0, 0);
  const nose = new THREE.Mesh(noseGeo, new THREE.MeshLambertMaterial({ color: main }));
  nose.position.set(0, ride + H * 0.18, L / 2 - (body.nose + 0.6) / 2);
  root.add(nose);
  const splitter = box(W * 1.02, 0.06, 0.5, 0x111111);
  splitter.position.set(0, ride + 0.02, L / 2 - 0.2);
  root.add(splitter);
  // stripe down the middle
  const stripe = box(W * 0.24, 0.04, L * 0.98, accent);
  stripe.position.set(0, ride + H * 0.56 + 0.02, 0);
  root.add(stripe);
  // side pods in the accent colour
  for (const side of [-1, 1]) {
    const pod = box(0.12, H * 0.22, L * 0.55, accent);
    pod.position.set(side * (W / 2 + 0.03), ride + H * 0.3, -0.2);
    root.add(pod);
  }
  // cabin: glass with a painted roof
  const cabin = box(W * 0.74, body.cabinHeight, body.cabinLength, 0x15181f, { mat: { emissive: 0x0b1020 } });
  cabin.position.set(0, ride + H * 0.55 + body.cabinHeight / 2, body.cabinOffset);
  root.add(cabin);
  const roof = box(W * 0.66, 0.08, body.cabinLength * 0.7, main);
  roof.position.set(0, ride + H * 0.55 + body.cabinHeight + 0.03, body.cabinOffset - 0.1);
  root.add(roof);
  // number roundel on the roof and doors
  const numMat = new THREE.MeshBasicMaterial({ map: numberTexture(number, '#ffffff', '#111111'), transparent: true });
  const roofNum = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.75), numMat);
  roofNum.rotation.x = -Math.PI / 2;
  roofNum.position.set(0, ride + H * 0.55 + body.cabinHeight + 0.08, body.cabinOffset - 0.1);
  root.add(roofNum);
  for (const side of [-1, 1]) {
    const door = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.7), numMat);
    door.position.set(side * (W / 2 + 0.1), ride + H * 0.32, 0.1);
    door.rotation.y = side * Math.PI / 2;
    root.add(door);
  }

  // rear wing by type
  if (body.wing === 'tall') {
    const wing = box(W * 1.05, 0.08, 0.55, accent);
    wing.position.set(0, ride + H + 0.55, -L / 2 + 0.35);
    root.add(wing);
    for (const side of [-1, 1]) {
      const post = box(0.08, 0.55, 0.2, 0x111111);
      post.position.set(side * W * 0.32, ride + H + 0.28, -L / 2 + 0.35);
      root.add(post);
      const plate = box(0.05, 0.35, 0.6, main);
      plate.position.set(side * W * 0.53, ride + H + 0.6, -L / 2 + 0.35);
      root.add(plate);
    }
  } else if (body.wing === 'fin') {
    const fin = box(0.08, 0.55, 1.4, accent);
    fin.position.set(0, ride + H * 0.55 + 0.4, -L / 2 + 0.9);
    root.add(fin);
    const wing = box(W * 0.9, 0.06, 0.4, 0x111111);
    wing.position.set(0, ride + H * 0.62, -L / 2 + 0.2);
    root.add(wing);
  } else {
    const lip = box(W * 0.95, 0.14, 0.3, accent);
    lip.position.set(0, ride + H * 0.6, -L / 2 + 0.2);
    root.add(lip);
  }

  // lights
  const head = [];
  for (const side of [-1, 1]) {
    const hl = box(0.42, 0.14, 0.06, 0xfff6d8, { basic: true });
    hl.position.set(side * W * 0.32, ride + H * 0.3, L / 2 + 0.01);
    root.add(hl);
    head.push(hl);
  }
  const brakeMat = new THREE.MeshBasicMaterial({ color: 0x7a0a0a });
  const tail = new THREE.Mesh(new THREE.BoxGeometry(W * 0.8, 0.12, 0.06), brakeMat);
  tail.position.set(0, ride + H * 0.42, -L / 2 + body.nose * 0 - 0.02);
  root.add(tail);

  // wheels
  const wheelGeo = new THREE.CylinderGeometry(body.wheel, body.wheel, 0.34, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  const tyre = new THREE.MeshLambertMaterial({ color: 0x121212 });
  const rimGeo = new THREE.CylinderGeometry(body.wheel * 0.55, body.wheel * 0.55, 0.36, 8);
  rimGeo.rotateZ(Math.PI / 2);
  const rimMat = new THREE.MeshLambertMaterial({ color: 0xc8c8d0 });
  const wheels = [];
  const axle = L / 2 - 0.85;
  for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const holder = new THREE.Group();
    holder.position.set(x * (W / 2 - 0.08), body.wheel, z * axle);
    const w = new THREE.Mesh(wheelGeo, tyre);
    w.add(new THREE.Mesh(rimGeo, rimMat));
    holder.add(w);
    car.add(holder);
    wheels.push({ holder, wheel: w, front: z > 0 });
  }

  // soft shadow
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.25, L * 1.1), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.38, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.08;
  car.add(shadow);

  if (opts.ghost) {
    car.traverse((o) => {
      if (o.material) {
        o.material = o.material.clone();
        o.material.transparent = true;
        o.material.opacity = 0.35;
        o.material.depthWrite = false;
      }
    });
  }

  let roll = 0;
  /** Poses the model from a physics car: position, heading, body roll in slides, wheel spin and steer. */
  function update(state, dt, braking) {
    car.position.set(state.x, 0, state.z);
    car.rotation.y = state.h;
    roll += ((-state.slip * 0.25 - state.yawRate * state.speed * 0.0025) - roll) * Math.min(1, dt * 6);
    root.rotation.z = Math.max(-0.08, Math.min(0.08, roll));
    root.rotation.x = braking ? 0.02 : -Math.min(0.015, state.speed * 0.0002);
    for (const w of wheels) {
      w.wheel.rotation.x += (state.speed / body.wheel) * dt;
      if (w.front) w.holder.rotation.y = state.steer * 0.45;
    }
    brakeMat.color.setHex(braking ? 0xff2a2a : 0x7a0a0a);
  }
  return { object: car, update, length: L, width: W, axle };
}
