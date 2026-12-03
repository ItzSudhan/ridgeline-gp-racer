// The 3D view of a race: builds the track's scene (atmosphere, road, gantry, brake boards,
// scenery, cars, effects) and each frame poses it from the race state, turning race events
// into smoke, skid marks, sparks, camera shake and start lights.
import * as THREE from '../../vendor/three/three.module.min.js';
import { createAtmosphere } from './scene-setup.js';
import { buildTrackMesh } from './track-mesh.js';
import { buildStartGantry } from './start-gantry.js';
import { buildBrakeBoards } from './brake-boards.js';
import { buildScenery } from './scenery.js';
import { buildCarModel } from './car-model.js';
import { createTyreSmoke } from './tyre-smoke.js';
import { createSkidMarks } from './skid-marks.js';
import { createSparks } from './sparks.js';
import { createChaseCamera } from './chase-camera.js';
import { carById } from '../car-catalog.js';
import { ghostPose } from '../ghost.js';

const MODEL_SCALE = 1.22;

export function createWorldView(renderer, camera, race) {
  const track = race.track;
  const { scene, sky, sun } = createAtmosphere(track);
  scene.add(buildTrackMesh(track));
  const gantry = buildStartGantry(track);
  scene.add(gantry.group);
  scene.add(buildBrakeBoards(track));
  scene.add(buildScenery(track));

  const models = new Map();
  for (const e of race.entries) {
    const body = carById(e.driver.car).body;
    const m = buildCarModel(body, e.driver.livery, e.driver.number);
    m.object.scale.setScalar(MODEL_SCALE);
    scene.add(m.object);
    models.set(e.id, m);
  }
  let ghostModel = null;
  if (race.ghost) {
    ghostModel = buildCarModel(carById(race.player.driver.car).body, [0x9fe8ff, 0xffffff], 0, { ghost: true });
    ghostModel.object.scale.setScalar(MODEL_SCALE);
    ghostModel.object.visible = false;
    scene.add(ghostModel.object);
  }

  const smoke = createTyreSmoke(scene, track.scenery === 'desert' ? 0xe2b98a : 0xf2f2f2);
  const skids = createSkidMarks(scene);
  const sparks = createSparks(scene);
  const chase = createChaseCamera(camera);
  const smokeTimers = new Map();

  function wheelPoint(car, side, along) {
    const fx = Math.sin(car.h), fz = Math.cos(car.h);
    const rx = -fz, rz = fx;
    return { x: car.x + fx * along + rx * side, z: car.z + fz * along + rz * side };
  }

  /** Spawns effects for this step's race events and car states. */
  function applyEffects(events, dt) {
    for (const ev of events) {
      if (ev.type === 'scrape') {
        const e = race.entries.find((en) => en.id === ev.id);
        const c = e.car;
        const p = wheelPoint(c, ev.side * 1.2, 0.5);
        sparks.burst(p.x, 0.5, p.z, Math.sin(c.h), Math.cos(c.h), Math.round(6 + ev.intensity * 14));
        if (e.isPlayer) chase.bump(0.25 * ev.intensity);
      } else if (ev.type === 'contact') {
        sparks.burst(ev.x, 0.7, ev.z, 0, 0, Math.round(10 + ev.intensity * 20));
        if (ev.a === race.player.id || ev.b === race.player.id) chase.bump(0.6 * ev.intensity);
      }
    }
    for (const e of race.entries) {
      const c = e.car;
      const m = models.get(e.id);
      const slide = Math.abs(c.slip) > 0.14 && Math.abs(c.speed) > 8;
      const launching = race.phase === 'racing' && race.clock < 1.2 && c.speed < 25;
      const off = c.offroad && Math.abs(c.speed) > 10;
      const axle = -m.axle * MODEL_SCALE;
      for (const side of [-1, 1]) {
        const p = wheelPoint(c, side * 0.95 * MODEL_SCALE, axle);
        skids.mark(`${e.id}${side}`, p.x, p.z, slide || (launching && e.isPlayer));
      }
      const t = (smokeTimers.get(e.id) ?? 0) - dt;
      if ((slide || launching || off) && t <= 0) {
        const strength = Math.min(1, Math.abs(c.slip) * 2 + (off ? 0.4 : 0) + (launching ? 0.5 : 0));
        for (const side of [-1, 1]) {
          const p = wheelPoint(c, side * 1.0, axle - 0.4);
          smoke.emit(p.x, 0.5, p.z, c.vx, c.vz, strength);
        }
        smokeTimers.set(e.id, 0.035);
      } else smokeTimers.set(e.id, t);
    }
  }

  /** Poses everything for this step without drawing (staged shots run many of these, then draw once). */
  function advance(events, dt, playerControls, opts = {}) {
    if (events) applyEffects(events, dt);
    smoke.update(dt, camera);
    sparks.update(dt);
    for (const e of race.entries) {
      const braking = e.isPlayer && !e.autopilot ? playerControls.brake > 0 : Boolean(e.controls && e.controls.brake > 0);
      models.get(e.id).update(e.car, dt, braking);
    }
    if (ghostModel) {
      const pose = race.phase === 'racing' ? ghostPose(race.ghost, race.clock - race.player.lapStart) : null;
      ghostModel.object.visible = Boolean(pose);
      if (pose) ghostModel.update({ x: pose.x, z: pose.z, h: pose.h, slip: 0, yawRate: 0, speed: 40, steer: 0 }, dt, false);
    }
    gantry.setLights(race.phase === 'countdown' ? race.lights : 0, race.phase !== 'countdown' && race.clock < 2.5);
    chase.update(race.player.car, dt, opts.swing ?? 0);
    sky.position.copy(camera.position);
    sun.position.set(camera.position.x, 0, camera.position.z).add(new THREE.Vector3(...track.palette.sunDir).normalize().multiplyScalar(2200));
  }

  function draw() { renderer.render(scene, camera); }

  function render(events, dt, playerControls, opts = {}) {
    advance(events, dt, playerControls, opts);
    draw();
  }

  function dispose() {
    scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); });
    });
  }

  return { render, advance, draw, dispose, chase, scene, smoke, skids, sparks };
}
