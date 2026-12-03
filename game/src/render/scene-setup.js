// The WebGL renderer, camera, and each track's atmosphere: a gradient sky dome, a low sun
// disc, fog in the horizon colour, and hemisphere plus sun lighting with shadows off.
import * as THREE from '../../vendor/three/three.module.min.js';

export function createRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const camera = new THREE.PerspectiveCamera(62, 16 / 10, 0.5, 4000);
  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);
  return { renderer, camera };
}

function skyDome(p) {
  const geo = new THREE.SphereGeometry(2600, 32, 16);
  const colors = [];
  const top = new THREE.Color(p.skyTop);
  const mid = new THREE.Color(p.skyMid);
  const low = new THREE.Color(p.skyLow);
  const pos = geo.attributes.position;
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / 2600;
    if (y > 0.25) c.copy(mid).lerp(top, Math.min(1, (y - 0.25) / 0.5));
    else c.copy(low).lerp(mid, Math.max(0, y / 0.25));
    colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false });
  return new THREE.Mesh(geo, mat);
}

function sunDisc(p) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 8, 64, 64, 64);
  const col = new THREE.Color(p.sun);
  const rgb = `${Math.round(col.r * 255)},${Math.round(col.g * 255)},${Math.round(col.b * 255)}`;
  grad.addColorStop(0, `rgba(${rgb},1)`);
  grad.addColorStop(0.35, `rgba(${rgb},0.9)`);
  grad.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, fog: false, depthWrite: false, transparent: true }));
  sprite.scale.set(520, 520, 1);
  return sprite;
}

/** A fresh scene dressed in the track's palette. */
export function createAtmosphere(track) {
  const p = track.palette;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(p.skyMid);
  scene.fog = new THREE.Fog(p.fog, 260, 2300);
  const sky = skyDome(p);
  scene.add(sky);
  const dir = new THREE.Vector3(...p.sunDir).normalize();
  const sun = sunDisc(p);
  sun.position.copy(dir).multiplyScalar(2200);
  scene.add(sun);
  scene.add(new THREE.HemisphereLight(0xffffff, p.ground, track.timeOfDay === 'NIGHT' ? 1.1 : 1.5));
  scene.add(new THREE.AmbientLight(p.ambient, 0.8));
  const light = new THREE.DirectionalLight(p.sun, track.timeOfDay === 'NIGHT' ? 0.9 : 2.2);
  // light from higher than the visible sun so the road is lit even at sunset
  light.position.set(dir.x, Math.max(dir.y, 0.6), dir.z).multiplyScalar(500);
  scene.add(light);
  return { scene, sky, sun };
}
