// Every texture is painted at load time on a canvas (no image files): the chequered line,
// gantry banner, brake chevrons, corner arrows, smoke puff, lit windows and neon signs.
import * as THREE from '../../vendor/three/three.module.min.js';

function canvasTexture(w, h, paint, repeat = false) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  paint(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeat) tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function chequerTexture() {
  return canvasTexture(256, 64, (g, w, h) => {
    const sq = 16;
    for (let y = 0; y < h / sq; y++) for (let x = 0; x < w / sq; x++) {
      g.fillStyle = (x + y) % 2 === 0 ? '#f4f4f4' : '#111111';
      g.fillRect(x * sq, y * sq, sq, sq);
    }
  });
}

export function bannerTexture(text, sub, bg, fg) {
  return canvasTexture(1024, 128, (g, w, h) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 32) {
      g.fillStyle = (x / 32) % 2 === 0 ? '#111' : '#f4f4f4';
      g.fillRect(x, 0, 32, 14);
      g.fillStyle = (x / 32) % 2 === 1 ? '#111' : '#f4f4f4';
      g.fillRect(x, h - 14, 32, 14);
    }
    g.fillStyle = fg;
    g.font = '900 64px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 - (sub ? 8 : 0));
    if (sub) {
      g.font = '700 20px system-ui, sans-serif';
      g.fillText(sub, w / 2, h - 30);
    }
  });
}

export function brakeStripTexture() {
  return canvasTexture(512, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = 'rgba(230,30,40,0.92)';
    for (let x = -40; x < w; x += 64) {
      g.beginPath();
      g.moveTo(x, h);
      g.lineTo(x + 32, 0);
      g.lineTo(x + 56, 0);
      g.lineTo(x + 24, h);
      g.closePath();
      g.fill();
    }
    g.fillStyle = '#fff';
    g.font = '900 72px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.strokeStyle = '#a00';
    g.lineWidth = 8;
    g.strokeText('BRAKE', w / 2, h / 2 + 4);
    g.fillText('BRAKE', w / 2, h / 2 + 4);
  });
}

export function distanceBoardTexture(metres) {
  return canvasTexture(128, 160, (g, w, h) => {
    g.fillStyle = '#f6f6f6';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#d0202a';
    g.fillRect(0, 0, w, 18);
    g.fillRect(0, h - 18, w, 18);
    g.fillStyle = '#111';
    g.font = '900 64px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(String(metres), w / 2, h / 2);
  });
}

export function chevronTexture(left) {
  return canvasTexture(256, 96, (g, w, h) => {
    g.fillStyle = '#d71f2b';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff';
    for (let i = 0; i < 3; i++) {
      const x = 40 + i * 70;
      g.beginPath();
      if (left) {
        g.moveTo(x + 30, 10); g.lineTo(x, h / 2); g.lineTo(x + 30, h - 10); g.lineTo(x + 50, h - 10); g.lineTo(x + 20, h / 2); g.lineTo(x + 50, 10);
      } else {
        g.moveTo(x, 10); g.lineTo(x + 30, h / 2); g.lineTo(x, h - 10); g.lineTo(x + 20, h - 10); g.lineTo(x + 50, h / 2); g.lineTo(x + 20, 10);
      }
      g.closePath();
      g.fill();
    }
  });
}

export function puffTexture() {
  return canvasTexture(64, 64, (g, w, h) => {
    const grad = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    grad.addColorStop(0, 'rgba(255,255,255,0.95)');
    grad.addColorStop(0.45, 'rgba(255,255,255,0.5)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
  });
}

export function windowsTexture(seed, lit, dark) {
  let a = seed;
  const rnd = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
  return canvasTexture(64, 128, (g, w, h) => {
    g.fillStyle = dark;
    g.fillRect(0, 0, w, h);
    for (let y = 4; y < h - 4; y += 8) for (let x = 4; x < w - 4; x += 8) {
      if (rnd() < 0.55) {
        g.fillStyle = lit[Math.floor(rnd() * lit.length)];
        g.fillRect(x, y, 5, 4);
      }
    }
  }, true);
}

export function signTexture(text, color, bg = 'rgba(0,0,0,0.85)') {
  return canvasTexture(512, 128, (g, w, h) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.shadowColor = color;
    g.shadowBlur = 24;
    g.fillStyle = color;
    g.font = '900 78px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 4);
    g.fillText(text, w / 2, h / 2 + 4);
  });
}

export function numberTexture(n, bg, fg) {
  return canvasTexture(64, 64, (g, w, h) => {
    g.fillStyle = bg;
    g.beginPath();
    g.arc(w / 2, h / 2, 30, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = fg;
    g.font = '900 36px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(String(n), w / 2, h / 2 + 2);
  });
}
