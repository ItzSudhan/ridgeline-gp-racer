// Brake-zone furniture for every corner: 150/100/50 m countdown boards on the outside, a red
// BRAKE chevron band painted across the road at the brake point, and red-and-white arrow
// boards on the outside barrier at the apex.
import * as THREE from '../../vendor/three/three.module.min.js';
import { BARRIER_OFFSET, ROAD_HALF_WIDTH } from '../config.js';
import { pointAt, sampleAt } from '../track-spline.js';
import { brakeStripTexture, chevronTexture, distanceBoardTexture } from './textures.js';

export function buildBrakeBoards(track) {
  const sp = track.spline;
  const group = new THREE.Group();
  const boardMats = new Map([150, 100, 50].map((m) => [m, new THREE.MeshBasicMaterial({ map: distanceBoardTexture(m), side: THREE.DoubleSide })]));
  const stripMat = new THREE.MeshBasicMaterial({ map: brakeStripTexture(), transparent: true, depthWrite: false });
  const arrowL = new THREE.MeshBasicMaterial({ map: chevronTexture(true), side: THREE.DoubleSide });
  const arrowR = new THREE.MeshBasicMaterial({ map: chevronTexture(false), side: THREE.DoubleSide });
  const postMat = new THREE.MeshLambertMaterial({ color: 0x333333 });

  for (const c of track.corners) {
    // outside of the corner: a left-hander's outside is the right side (positive lateral)
    const outside = c.dir === 'LEFT' ? 1 : -1;
    for (const m of [150, 100, 50]) {
      if (m > c.brakeDist + 60) continue;
      const pt = pointAt(sp, c.entryS - m, outside * (ROAD_HALF_WIDTH + 3.2));
      const board = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.0), boardMats.get(m));
      board.position.set(pt.x, 2.2, pt.z);
      board.rotation.y = pt.heading + Math.PI;
      group.add(board);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.2, 0.15), postMat);
      post.position.set(pt.x, 0.6, pt.z);
      group.add(post);
    }
    const f = sampleAt(sp, c.brakeS);
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_HALF_WIDTH * 2, 3.6), stripMat);
    strip.position.set(f.x, 0.07, f.z);
    strip.rotation.set(-Math.PI / 2, f.heading + Math.PI, 0, 'YXZ');
    group.add(strip);
    for (let k = -1; k <= 1; k++) {
      const a = pointAt(sp, c.apexS + k * 9, outside * (BARRIER_OFFSET - 0.15));
      const arrow = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.6), c.dir === 'LEFT' ? arrowL : arrowR);
      arrow.position.set(a.x, 2.2, a.z);
      arrow.rotation.y = a.heading + (Math.PI / 2) * outside;
      group.add(arrow);
    }
  }
  return group;
}
