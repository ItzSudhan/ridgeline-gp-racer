// The track's centre line: a closed Catmull-Rom spline through a track's control points,
// resampled every ~2 m into one arc-length table (position, tangent, left normal, signed
// curvature) that physics, AI, meshes, minimap and HUD all share.

const DENSE_STEPS = 48;
const TARGET_SPACING = 2;

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

/** Builds the sampled spline from [[x, z], ...] control points (a closed loop, listed in driving order). */
export function buildTrackSpline(points) {
  const m = points.length;
  const dense = [];
  for (let i = 0; i < m; i++) {
    const p0 = points[(i - 1 + m) % m];
    const p1 = points[i];
    const p2 = points[(i + 1) % m];
    const p3 = points[(i + 2) % m];
    for (let k = 0; k < DENSE_STEPS; k++) {
      const t = k / DENSE_STEPS;
      dense.push([catmullRom(p0[0], p1[0], p2[0], p3[0], t), catmullRom(p0[1], p1[1], p2[1], p3[1], t)]);
    }
  }
  const cum = [0];
  for (let i = 1; i <= dense.length; i++) {
    const a = dense[i - 1];
    const b = dense[i % dense.length];
    cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const length = cum[dense.length];
  const n = Math.round(length / TARGET_SPACING);
  const ds = length / n;
  const px = new Float64Array(n);
  const pz = new Float64Array(n);
  let j = 0;
  for (let i = 0; i < n; i++) {
    const s = i * ds;
    while (cum[j + 1] < s) j++;
    const f = (s - cum[j]) / (cum[j + 1] - cum[j] || 1);
    const a = dense[j];
    const b = dense[(j + 1) % dense.length];
    px[i] = a[0] + (b[0] - a[0]) * f;
    pz[i] = a[1] + (b[1] - a[1]) * f;
  }
  const tx = new Float64Array(n);
  const tz = new Float64Array(n);
  const nx = new Float64Array(n);
  const nz = new Float64Array(n);
  const heading = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const a = (i - 1 + n) % n;
    const b = (i + 1) % n;
    const dx = px[b] - px[a];
    const dz = pz[b] - pz[a];
    const len = Math.hypot(dx, dz) || 1;
    tx[i] = dx / len;
    tz[i] = dz / len;
    nx[i] = -tz[i];
    nz[i] = tx[i];
    heading[i] = Math.atan2(tx[i], tz[i]);
  }
  const rawCurv = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const b = (i + 1) % n;
    rawCurv[i] = wrapAngle(heading[b] - heading[i]) / ds;
  }
  const curv = new Float64Array(n);
  const win = Math.max(1, Math.round(8 / ds));
  for (let i = 0; i < n; i++) {
    let sum = 0;
    for (let k = -win; k <= win; k++) sum += rawCurv[(i + k + n) % n];
    curv[i] = sum / (2 * win + 1);
  }
  return { n, ds, length, px, pz, tx, tz, nx, nz, heading, curv };
}

export function wrapAngle(a) {
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a < -Math.PI) a += 2 * Math.PI;
  return a;
}

/** Wraps a distance into [0, length). */
export function wrapS(sp, s) {
  return ((s % sp.length) + sp.length) % sp.length;
}

/** Interpolated frame at distance s along the centre line. */
export function sampleAt(sp, s) {
  const w = wrapS(sp, s);
  const f = w / sp.ds;
  const i = Math.floor(f) % sp.n;
  const k = (i + 1) % sp.n;
  const u = f - Math.floor(f);
  return {
    x: sp.px[i] + (sp.px[k] - sp.px[i]) * u,
    z: sp.pz[i] + (sp.pz[k] - sp.pz[i]) * u,
    tx: sp.tx[i], tz: sp.tz[i], nx: sp.nx[i], nz: sp.nz[i],
    heading: sp.heading[i],
    curv: sp.curv[i] + (sp.curv[k] - sp.curv[i]) * u,
  };
}

/** World point at distance s and lateral offset (positive = left of the driving direction). */
export function pointAt(sp, s, lateral) {
  const f = sampleAt(sp, s);
  return { x: f.x + f.nx * lateral, z: f.z + f.nz * lateral, heading: f.heading };
}

/** Projects a world point onto the centre line, searching near a sample index hint when given. */
export function projectToTrack(sp, x, z, hint = -1) {
  let best = -1;
  let bestD = Infinity;
  if (hint < 0) {
    for (let i = 0; i < sp.n; i++) {
      const d = (sp.px[i] - x) ** 2 + (sp.pz[i] - z) ** 2;
      if (d < bestD) { bestD = d; best = i; }
    }
  } else {
    for (let k = -24; k <= 24; k++) {
      const i = (hint + k + sp.n) % sp.n;
      const d = (sp.px[i] - x) ** 2 + (sp.pz[i] - z) ** 2;
      if (d < bestD) { bestD = d; best = i; }
    }
  }
  const dx = x - sp.px[best];
  const dz = z - sp.pz[best];
  const along = dx * sp.tx[best] + dz * sp.tz[best];
  return {
    index: best,
    s: wrapS(sp, best * sp.ds + along),
    lateral: dx * sp.nx[best] + dz * sp.nz[best],
  };
}

/** Signed distance from a to b along the loop, in (-length/2, length/2]. */
export function deltaS(sp, a, b) {
  let d = b - a;
  if (d > sp.length / 2) d -= sp.length;
  if (d < -sp.length / 2) d += sp.length;
  return d;
}

/** Track bounds of the sampled centre line, for minimaps and scenery placement. */
export function trackBounds(sp) {
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i < sp.n; i++) {
    minX = Math.min(minX, sp.px[i]); maxX = Math.max(maxX, sp.px[i]);
    minZ = Math.min(minZ, sp.pz[i]); maxZ = Math.max(maxZ, sp.pz[i]);
  }
  return { minX, maxX, minZ, maxZ };
}
