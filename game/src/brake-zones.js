// Finds each corner on a track spline and where to brake for it: the apex, the radius, the
// speed it can be taken at, and a brake point far enough back to get there from top speed.
// The HUD's "BRAKE 120 M" marker, the roadside 150/100/50 boards and the AI's braking all read this.

const CORNER_CURVATURE = 1 / 150;
const REFERENCE_TOP = 74;
const REFERENCE_DECEL = 26;

export function cornerSpeed(radius, latGrip) {
  return Math.sqrt(latGrip * radius);
}

function cornerLabel(radius) {
  if (radius < 40) return 'HAIRPIN';
  if (radius < 75) return 'TIGHT';
  if (radius < 115) return 'MEDIUM';
  return 'FAST';
}

/** Lists the corners of a sampled spline in driving order. */
export function findCorners(sp, latGrip = 21) {
  const { n, ds, curv } = sp;
  const inCorner = new Uint8Array(n);
  for (let i = 0; i < n; i++) inCorner[i] = Math.abs(curv[i]) > CORNER_CURVATURE ? 1 : 0;
  // start scanning from a straight so a corner never straddles index 0
  let start = 0;
  while (start < n && inCorner[start]) start++;
  const corners = [];
  let i = 0;
  while (i < n) {
    const idx = (start + i) % n;
    if (!inCorner[idx]) { i++; continue; }
    let j = i;
    let apex = idx;
    let maxC = 0;
    let signSum = 0;
    while (j < n && inCorner[(start + j) % n]) {
      const k = (start + j) % n;
      signSum += curv[k];
      if (Math.abs(curv[k]) > maxC) { maxC = Math.abs(curv[k]); apex = k; }
      j++;
    }
    const lengthM = (j - i) * ds;
    if (lengthM > 10) {
      const radius = 1 / maxC;
      const speed = cornerSpeed(radius, latGrip);
      const brakeDist = Math.min(150, Math.max(30, (REFERENCE_TOP ** 2 - speed ** 2) / (2 * REFERENCE_DECEL)));
      const entryS = ((start + i) % n) * ds;
      corners.push({
        entryS,
        apexS: apex * ds,
        exitS: ((start + j) % n) * ds,
        brakeS: (entryS - brakeDist + sp.length) % sp.length,
        brakeDist,
        radius,
        speed,
        dir: signSum > 0 ? 'LEFT' : 'RIGHT',
        label: cornerLabel(radius),
      });
    }
    i = j;
  }
  corners.sort((a, b) => a.entryS - b.entryS);
  corners.forEach((c, k) => { c.number = k + 1; });
  return corners;
}

/** The next corner whose entry is ahead of s (wrapping), with the distance to its brake point and entry. */
export function nextCorner(sp, corners, s) {
  let best = null;
  let bestD = Infinity;
  for (const c of corners) {
    let d = c.entryS - s;
    if (d < -5) d += sp.length;
    if (d < bestD) { bestD = d; best = c; }
  }
  if (!best) return null;
  let toBrake = best.brakeS - s;
  if (toBrake < -best.brakeDist - 10) toBrake += sp.length;
  if (toBrake > sp.length / 2) toBrake -= sp.length;
  return { corner: best, toEntry: bestD, toBrake };
}
