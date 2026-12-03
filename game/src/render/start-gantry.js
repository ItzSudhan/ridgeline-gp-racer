// The start/finish gantry over the line at s = 0: two towers, a banner beam, five start
// lights that count down red and go out to green, and the chequered line on the road.
import * as THREE from '../../vendor/three/three.module.min.js';
import { BARRIER_OFFSET, ROAD_HALF_WIDTH } from '../config.js';
import { sampleAt } from '../track-spline.js';
import { bannerTexture, chequerTexture } from './textures.js';

export function buildStartGantry(track) {
  const f = sampleAt(track.spline, 0);
  const group = new THREE.Group();
  group.position.set(f.x, 0, f.z);
  group.rotation.y = f.heading;
  const p = track.palette;

  const line = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_HALF_WIDTH * 2 + 3, 3.2), new THREE.MeshBasicMaterial({ map: chequerTexture() }));
  line.rotation.x = -Math.PI / 2;
  line.position.y = 0.06;
  group.add(line);

  const towerMat = new THREE.MeshLambertMaterial({ color: 0x23252c });
  const span = BARRIER_OFFSET + 1.2;
  for (const side of [-1, 1]) {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(1.4, 9, 1.4), towerMat);
    tower.position.set(side * span, 4.5, 0);
    group.add(tower);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(span * 2 + 1.4, 2.6, 1.2), towerMat);
  beam.position.y = 8.2;
  group.add(beam);
  const accent = '#' + new THREE.Color(p.accent).getHexString();
  const bannerMat = new THREE.MeshBasicMaterial({ map: bannerTexture('START · FINISH', 'RIDGELINE GP', accent, '#111') });
  for (const z of [-0.62, 0.62]) {
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(span * 2 + 1.2, 2.4), bannerMat);
    banner.position.set(0, 8.2, z);
    if (z < 0) banner.rotation.y = Math.PI;
    group.add(banner);
  }

  // five start lights hanging below the beam, facing the grid
  const lights = [];
  const podMat = new THREE.MeshLambertMaterial({ color: 0x111111 });
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 2.2;
    const pod = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.7, 0.6), podMat);
    pod.position.set(x, 6.0, -0.4);
    group.add(pod);
    const lamp = new THREE.Mesh(new THREE.CircleGeometry(0.62, 20), new THREE.MeshBasicMaterial({ color: 0x330808 }));
    lamp.position.set(x, 6.0, -0.72);
    lamp.rotation.y = Math.PI;
    group.add(lamp);
    lights.push(lamp);
  }

  function setLights(lit, green) {
    lights.forEach((l, i) => {
      l.material.color.setHex(green ? 0x22ff55 : i < lit ? 0xff1a1a : 0x2a0606);
    });
  }
  setLights(0, false);
  return { group, setLights };
}
