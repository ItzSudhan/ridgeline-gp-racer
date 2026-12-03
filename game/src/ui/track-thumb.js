// Draws a track's shape on a 2D canvas (minimap and track-select cards): the road outline,
// numbered corners, the chequered start line and an arrow for the driving direction.
import { trackBounds } from '../track-spline.js';

/** A transform from world x/z to canvas pixels that fits the track inside a box. */
export function fitTransform(sp, x0, y0, w, h, pad = 12) {
  const b = trackBounds(sp);
  const scale = Math.min((w - pad * 2) / (b.maxX - b.minX), (h - pad * 2) / (b.maxZ - b.minZ));
  const cx = (b.minX + b.maxX) / 2;
  const cz = (b.minZ + b.maxZ) / 2;
  // x is mirrored so the map reads the same way round as the chase view (left turns go left)
  return (x, z) => [x0 + w / 2 - (x - cx) * scale, y0 + h / 2 - (z - cz) * scale];
}

export function drawTrackShape(g, track, map, style) {
  const sp = track.spline;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  const path = () => {
    g.beginPath();
    for (let i = 0; i <= sp.n; i += 2) {
      const [x, y] = map(sp.px[i % sp.n], sp.pz[i % sp.n]);
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.closePath();
  };
  path();
  g.strokeStyle = style.edge;
  g.lineWidth = style.width + 5;
  g.stroke();
  path();
  g.strokeStyle = style.road;
  g.lineWidth = style.width;
  g.stroke();
  // start line
  const [sx, sy] = map(sp.px[0], sp.pz[0]);
  const [ax, ay] = map(sp.px[6], sp.pz[6]);
  const ang = Math.atan2(ay - sy, ax - sx);
  g.save();
  g.translate(sx, sy);
  g.rotate(ang);
  const q = style.width * 0.45;
  for (let k = 0; k < 4; k++) for (let j = 0; j < 2; j++) {
    g.fillStyle = (k + j) % 2 === 0 ? '#fff' : '#111';
    g.fillRect(-q + j * q, -style.width + k * (style.width / 2), q, style.width / 2);
  }
  // direction arrow
  g.fillStyle = style.arrow ?? '#ffcc33';
  g.beginPath();
  g.moveTo(style.width * 2.6, 0);
  g.lineTo(style.width * 1.4, -style.width * 0.8);
  g.lineTo(style.width * 1.4, style.width * 0.8);
  g.closePath();
  g.fill();
  g.restore();
  if (style.corners) {
    g.font = `900 ${style.cornerFont ?? 12}px system-ui, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (const c of track.corners) {
      const i = Math.round(c.apexS / sp.ds) % sp.n;
      const off = c.dir === 'LEFT' ? 1 : -1;
      const [x, y] = map(sp.px[i] + sp.nx[i] * off * 26, sp.pz[i] + sp.nz[i] * off * 26);
      g.fillStyle = 'rgba(0,0,0,0.7)';
      g.beginPath();
      g.arc(x, y, (style.cornerFont ?? 12) * 0.8, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#fff';
      g.fillText(String(c.number), x, y + 1);
    }
  }
}
