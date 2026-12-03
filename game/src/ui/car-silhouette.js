// Side-profile silhouettes for the garage and car-select cards, drawn from the same body
// dimensions as the 3D model, so each car's shape (wedge, boxy coupe, long nose) reads at a glance.

function hex(n) { return '#' + n.toString(16).padStart(6, '0'); }

export function drawCarSilhouette(g, body, livery, x0, y0, w, h) {
  const scale = Math.min((w * 0.92) / 5.4, (h * 0.9) / 1.75);
  const ground = y0 + h * 0.9;
  const cx = x0 + w / 2;
  const L = body.length * scale;
  const H = body.height * scale;
  const ride = body.wheel * 0.9 * scale;
  const rear = cx - L / 2;
  const front = cx + L / 2;
  const noseLen = (body.nose + 0.4) * scale;
  g.save();
  // shadow
  g.fillStyle = 'rgba(0,0,0,0.45)';
  g.beginPath();
  g.ellipse(cx, ground + 4, L * 0.55, 7, 0, 0, Math.PI * 2);
  g.fill();
  // body
  g.fillStyle = hex(livery[0]);
  g.beginPath();
  g.moveTo(rear, ground - ride);
  g.lineTo(rear, ground - ride - H * 0.62);
  g.lineTo(front - noseLen, ground - ride - H * 0.62);
  g.lineTo(front, ground - ride - H * 0.3);
  g.lineTo(front, ground - ride);
  g.closePath();
  g.fill();
  // cabin
  const cabL = body.cabinLength * scale;
  const cabC = cx + body.cabinOffset * scale;
  const cabTop = ground - ride - H * 0.6 - body.cabinHeight * scale;
  g.fillStyle = '#151a24';
  g.beginPath();
  g.moveTo(cabC - cabL / 2 - 0.25 * scale, ground - ride - H * 0.6);
  g.lineTo(cabC - cabL / 2 + 0.1 * scale, cabTop);
  g.lineTo(cabC + cabL / 2 - 0.25 * scale, cabTop);
  g.lineTo(cabC + cabL / 2 + 0.45 * scale, ground - ride - H * 0.6);
  g.closePath();
  g.fill();
  // stripe
  g.fillStyle = hex(livery[1]);
  g.fillRect(rear, ground - ride - H * 0.36, L - noseLen * 0.6, H * 0.12);
  // wing
  if (body.wing === 'tall') {
    g.fillRect(rear - 0.1 * scale, ground - ride - H - 0.55 * scale, 0.7 * scale, 0.12 * scale);
    g.fillStyle = '#111';
    g.fillRect(rear + 0.25 * scale, ground - ride - H - 0.45 * scale, 0.08 * scale, 0.5 * scale);
  } else if (body.wing === 'fin') {
    g.beginPath();
    g.moveTo(rear + 0.2 * scale, ground - ride - H * 0.6);
    g.lineTo(rear + 0.35 * scale, ground - ride - H * 0.6 - 0.6 * scale);
    g.lineTo(rear + 1.6 * scale, ground - ride - H * 0.6);
    g.closePath();
    g.fill();
  } else {
    g.fillRect(rear, ground - ride - H * 0.62 - 0.14 * scale, 0.35 * scale, 0.14 * scale);
  }
  // wheels
  const axle = (body.length / 2 - 0.85) * scale;
  for (const wx of [cx - axle, cx + axle]) {
    g.fillStyle = '#0c0c0c';
    g.beginPath(); g.arc(wx, ground - body.wheel * scale, body.wheel * scale, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#c8c8d0';
    g.beginPath(); g.arc(wx, ground - body.wheel * scale, body.wheel * scale * 0.5, 0, Math.PI * 2); g.fill();
  }
  // head and tail light
  g.fillStyle = '#fff6d8';
  g.fillRect(front - 0.3 * scale, ground - ride - H * 0.4, 0.3 * scale, 0.1 * scale);
  g.fillStyle = '#ff2a2a';
  g.fillRect(rear, ground - ride - H * 0.55, 0.15 * scale, 0.12 * scale);
  g.restore();
}
