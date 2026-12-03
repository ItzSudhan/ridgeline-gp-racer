// Chase camera with three views (C cycles): close chase, high chase and bumper. It trails
// the car's velocity so slides show the car's flank, widens the field of view with speed
// and shakes on scrapes and contact.
import * as THREE from '../../vendor/three/three.module.min.js';

export const CAMERA_VIEWS = [
  { name: 'CHASE', back: 7.2, up: 2.6, look: 10, fov: 60 },
  { name: 'HIGH', back: 15, up: 6.5, look: 14, fov: 58 },
  { name: 'BUMPER', back: -3.1, up: 0.95, look: 30, fov: 72 },
];

export function createChaseCamera(camera) {
  const pos = new THREE.Vector3();
  const look = new THREE.Vector3();
  let heading = 0;
  let shake = 0;
  let view = 0;
  let first = true;
  let swingBias = 0;

  function cycle() { view = (view + 1) % CAMERA_VIEWS.length; first = true; return CAMERA_VIEWS[view].name; }
  function bump(amount) { shake = Math.min(1, shake + amount); }
  function snap() { first = true; }

  /** Follows a physics car; `swing` offsets the view angle (radians) for staged shots. */
  function update(car, dt, swing = 0) {
    const v = CAMERA_VIEWS[view];
    const speed = Math.hypot(car.vx, car.vz);
    // lean toward the direction of travel to show a slide, but never more than ~24 degrees off
    // the car's nose, so a spin or a bounce off a wall keeps the car in frame
    let slide = speed > 4 ? Math.atan2(car.vx, car.vz) - car.h : 0;
    while (slide > Math.PI) slide -= Math.PI * 2;
    while (slide < -Math.PI) slide += Math.PI * 2;
    slide = Math.max(-0.7, Math.min(0.7, slide));
    let target = car.h + slide * (view === 2 ? 0 : 0.6) + swing + swingBias;
    let d = target - heading;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    heading = first || view === 2 ? target : heading + d * Math.min(1, dt * 4.5);
    const sx = Math.sin(heading);
    const sz = Math.cos(heading);
    const back = v.back + (view === 2 ? 0 : Math.min(2.5, speed * 0.03));
    const want = new THREE.Vector3(car.x - sx * back, v.up, car.z - sz * back);
    if (first || view === 2) pos.copy(want); else pos.lerp(want, Math.min(1, dt * 8));
    look.set(car.x + Math.sin(car.h) * v.look, view === 2 ? 1.0 : 1.2, car.z + Math.cos(car.h) * v.look);
    first = false;
    shake = Math.max(0, shake - dt * 2.5);
    const j = shake * 0.35;
    camera.position.set(pos.x + (Math.random() - 0.5) * j, pos.y + (Math.random() - 0.5) * j, pos.z + (Math.random() - 0.5) * j);
    camera.lookAt(look);
    const fov = v.fov + Math.min(18, Math.max(0, speed - 20) * 0.3);
    if (Math.abs(camera.fov - fov) > 0.05) {
      camera.fov += (fov - camera.fov) * Math.min(1, dt * 3);
      camera.updateProjectionMatrix();
    }
  }
  /** Swings the chase view round the car by an angle (radians), for a three-quarter view. */
  function setSwing(a) { swingBias = a; }

  return { update, cycle, bump, snap, setSwing, get viewName() { return CAMERA_VIEWS[view].name; } };
}
