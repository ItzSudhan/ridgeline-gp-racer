// Speed lines: streaks drawn on a 2D overlay canvas, rushing out from the vanishing point as
// speed climbs, thicker and blue-tinted under nitro, with a darkened vignette at the edges.

export function createSpeedLines(canvas) {
  const g = canvas.getContext('2d');
  const streaks = Array.from({ length: 90 }, (_, i) => ({ a: (i / 90) * Math.PI * 2 + i * 0.37, r: (i * 53) % 100 / 100, len: 0.1 + ((i * 29) % 10) / 40 }));

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  /** speed in m/s, nitro and slipstream flags; cy is the vanishing point height as a fraction of the screen. */
  function draw(speed, nitro, draft, dt, cy = 0.42) {
    const w = canvas.width;
    const h = canvas.height;
    g.clearRect(0, 0, w, h);
    const k = Math.max(0, Math.min(1, (speed - 25) / 32)) + (nitro ? 0.35 : 0);
    if (k <= 0) return;
    const cx = w / 2;
    const vy = h * cy;
    const R = Math.hypot(w, h) * 0.6;
    g.lineCap = 'round';
    for (const s of streaks) {
      s.r += dt * (0.8 + k * 2.6) * (0.6 + s.len);
      if (s.r > 1) s.r -= 0.65;
      const r0 = R * (0.25 + s.r * 0.75);
      const r1 = r0 + R * s.len * k;
      const ca = Math.cos(s.a);
      const sa = Math.sin(s.a);
      const alpha = Math.min(0.7, k * 0.75) * (s.r - 0.15);
      if (alpha <= 0) continue;
      g.strokeStyle = nitro ? `rgba(120,200,255,${alpha})` : draft > 0.5 ? `rgba(160,255,200,${alpha})` : `rgba(255,255,255,${alpha})`;
      g.lineWidth = 1.5 + k * 2.5 * s.len * 4;
      g.beginPath();
      g.moveTo(cx + ca * r0, vy + sa * r0 * 0.75);
      g.lineTo(cx + ca * r1, vy + sa * r1 * 0.75);
      g.stroke();
    }
    const vig = g.createRadialGradient(cx, vy, R * 0.35, cx, vy, R);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, `rgba(0,0,0,${0.35 * k})`);
    g.fillStyle = vig;
    g.fillRect(0, 0, w, h);
  }
  return { draw };
}
