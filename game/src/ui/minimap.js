// The live minimap: the track outline with numbered corners, every car as a dot in its livery
// colour (the player's ringed and larger), and the race leader marked.
import { drawTrackShape, fitTransform } from './track-thumb.js';

function hex(n) { return '#' + n.toString(16).padStart(6, '0'); }

export function createMinimap(canvas, track) {
  const size = 472;
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext('2d');
  const map = fitTransform(track.spline, 0, 0, size, size, 30);
  // the static track is painted once into a back buffer
  const base = document.createElement('canvas');
  base.width = size;
  base.height = size;
  drawTrackShape(base.getContext('2d'), track, map, { road: 'rgba(255,255,255,0.92)', edge: 'rgba(0,0,0,0.85)', width: 11, corners: true, cornerFont: 17 });

  function draw(race) {
    g.clearRect(0, 0, size, size);
    g.drawImage(base, 0, 0);
    const ordered = [...race.entries].sort((a, b) => (a.isPlayer ? 1 : 0) - (b.isPlayer ? 1 : 0));
    for (const e of ordered) {
      const [x, y] = map(e.car.x, e.car.z);
      const r = e.isPlayer ? 15 : 10;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fillStyle = hex(e.driver.livery[0]);
      g.fill();
      g.lineWidth = e.isPlayer ? 5 : 3;
      g.strokeStyle = e.isPlayer ? '#ff3b30' : '#111';
      g.stroke();
      if (e.position === 1 && !e.isPlayer) {
        g.fillStyle = '#ffcc33';
        g.font = '900 18px system-ui, sans-serif';
        g.textAlign = 'center';
        g.fillText('P1', x, y - 16);
      }
    }
  }
  return { draw };
}
