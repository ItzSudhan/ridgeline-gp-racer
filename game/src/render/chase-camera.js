// Chase camera with three views (C cycles): close chase, high chase and bumper. It trails
// the car's velocity so slides show the car's flank, widens the field of view with speed
// and shakes on scrapes and contact.
import * as THREE from '../../vendor/three/three.module.min.js';

export const CAMERA_VIEWS = [
  { name: 'CHASE', back: 8.2, up: 2.9, look: 10, fov: 60 },
  { name: 'HIGH', back: 15, up: 6.5, look: 14, fov: 58 },
  { name: 'BUMPER', back: -0.4, up: 1.05, look: 30, fov: 70 },
];

export function createChaseCamera(camera) {
  const pos = new THREE.Vector3();
  const look = new THREE.Vector3();
  let heading = 0;
  let shake = 0;
  let view = 0;
  let first = true;

  function cycle() { view = (view + 1) % CAMERA_VIEWS.length; first = true; return CAMERA_VIEWS[view].name; }
  function bump(amount) { shake = Math.min(1, shake + amount); }
  function snap() { first = true; }

  /** Follows a physics car; `swing` offsets the view angle (radians) for staged shots. */
  function update(car, dt, swing = 0) {
    const v = CAMERA_VIEWS[view];
    const speed = Math.hypot(car.vx, car.vz);
    const travel = speed > 4 ? Math.atan2(car.vx, car.vz) : car.h;
    let target = car.h + (travel - car.h) * (view === 2 ? 0 : 0.55) + swing;
    let d = target - heading;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    heading = first ? target : heading + d * Math.min(1, dt * 4.5);
    const sx = Math.sin(heading);
    const sz = Math.cos(heading);
    const back = v.back + Math.min(2.5, speed * 0.03);
    const want = new THREE.Vector3(car.x - sx * back, v.up, car.z - sz * back);
    if (first) pos.copy(want); else pos.lerp(want, Math.min(1, dt * 8));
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
  return { update, cycle, bump, snap, get viewName() { return CAMERA_VIEWS[view].name; } };
}
