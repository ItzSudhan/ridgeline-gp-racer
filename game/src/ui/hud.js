// The race HUD: POS x/8 and LAP x/3, race/lap/best timing, the live standings tower with
// gaps, the minimap, the brake marker for the next corner, the countdown lights, a big
// speedometer with gear, boost and slipstream, and the slim controls strip.
import { KMH } from '../config.js';
import { formatGap, formatTime } from '../lap-timer.js';
import { nextCorner } from '../brake-zones.js';
import { ghostDelta } from '../ghost.js';
import { createMinimap } from './minimap.js';
import { createCallouts } from './callouts.js';

function hex(n) { return '#' + n.toString(16).padStart(6, '0'); }

const CONTROLS = [
  ['W/S ↑↓', 'THROTTLE · BRAKE'], ['A/D ←→', 'STEER'], ['SPACE', 'HANDBRAKE DRIFT'], ['SHIFT', 'BOOST'], ['C', 'CAMERA'], ['R', 'RESET'], ['M', 'SOUND'], ['ESC', 'PAUSE'],
];

export function createHud(root) {
  root.innerHTML = `
    <div id="hud-top-left">
      <div class="panel stat"><div class="label">POSITION</div><div class="big" id="h-pos">1<small>/8</small></div></div>
      <div class="panel stat"><div class="label">LAP</div><div class="big" id="h-lap">1<small>/3</small></div></div>
    </div>
    <div id="hud-timing" class="panel">
      <span class="t-label" id="h-race-label">RACE</span><span id="h-race">0:00.000</span>
      <span class="t-label">LAP</span><span id="h-cur">0:00.000</span>
      <span class="t-label">BEST LAP</span><span id="h-best" class="best">-:--.---</span>
    </div>
    <div id="hud-tower" class="panel"><div class="tower-head">STANDINGS · GAP</div><div id="h-tower"></div></div>
    <div id="hud-map" class="panel"><div class="map-name" id="h-track"></div><canvas id="h-map"></canvas></div>
    <div id="hud-brake" class="panel hidden"></div>
    <div id="hud-lights" class="panel hidden">${'<div class="lamp"></div>'.repeat(5)}<div id="h-countnum"></div></div>
    <div id="hud-count" class="hidden"></div>
    <div id="hud-callouts"></div>
    <div id="hud-drift" class="hidden"></div>
    <div id="hud-pause" class="panel hidden"><div class="big">PAUSED</div><div class="label">ESC RESUME · Q QUIT TO MENU · C CAMERA</div></div>
    <div id="hud-speedo"><canvas id="h-speedo" width="580" height="500"></canvas></div>
    <div id="hud-car" class="panel"></div>
    <div id="hud-controls">${CONTROLS.map(([k, v]) => `<span><kbd>${k}</kbd>${v}</span>`).join('')}</div>`;
  const $ = (id) => root.querySelector(id);
  const el = {
    pos: $('#h-pos'), lap: $('#h-lap'), race: $('#h-race'), cur: $('#h-cur'), best: $('#h-best'),
    tower: $('#h-tower'), track: $('#h-track'), brake: $('#hud-brake'), lights: $('#hud-lights'),
    count: $('#hud-count'), car: $('#hud-car'), speedo: $('#h-speedo'), timing: $('#hud-timing'),
    towerBox: $('#hud-tower'),
  };
  const callouts = createCallouts($('#hud-callouts'), $('#hud-drift'));
  const raceLabel = $('#h-race-label');
  let minimap = null;
  let lastTower = '';

  function attach(race, carName, cameraName) {
    minimap = createMinimap($('#h-map'), race.track);
    el.track.textContent = race.track.name.toUpperCase();
    el.car.innerHTML = `<b>${carName}</b> · ${race.mode === 'trial' ? 'TIME TRIAL · GHOST' : race.mode === 'champ' ? 'RIDGELINE CUP' : 'RACE · 3 LAPS'} · CAM ${cameraName}`;
    const solo = race.mode === 'trial';
    el.towerBox.classList.toggle('hidden', solo);
  }

  function drawSpeedo(car, draft) {
    const g = el.speedo.getContext('2d');
    const W = 580, H = 500;
    g.clearRect(0, 0, W, H);
    const cx = 346, cy = 262, R = 214;
    const a0 = Math.PI * 0.8, a1 = Math.PI * 2.2;
    const kmh = Math.max(0, Math.round(car.speed * KMH));
    const maxK = 320;
    g.fillStyle = 'rgba(10,12,20,0.78)';
    g.beginPath();
    g.arc(cx, cy, R + 16, 0, Math.PI * 2);
    g.fill();
    // red line zone and ticks
    g.lineWidth = 16;
    g.strokeStyle = 'rgba(255,255,255,0.14)';
    g.beginPath(); g.arc(cx, cy, R - 10, a0, a1); g.stroke();
    const frac = Math.min(1, kmh / maxK);
    const grad = g.createLinearGradient(cx - R, 0, cx + R, 0);
    grad.addColorStop(0, '#3fe3ff'); grad.addColorStop(0.6, '#ffcc33'); grad.addColorStop(1, '#ff3b30');
    g.strokeStyle = car.nitro ? '#7ad0ff' : grad;
    g.beginPath(); g.arc(cx, cy, R - 10, a0, a0 + (a1 - a0) * frac); g.stroke();
    g.fillStyle = '#fff';
    g.font = '800 22px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (let k = 0; k <= maxK; k += 40) {
      const a = a0 + (a1 - a0) * (k / maxK);
      g.strokeStyle = 'rgba(255,255,255,0.8)';
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * (R - 30), cy + Math.sin(a) * (R - 30));
      g.lineTo(cx + Math.cos(a) * (R - 46), cy + Math.sin(a) * (R - 46));
      g.stroke();
      g.fillText(String(k), cx + Math.cos(a) * (R - 70), cy + Math.sin(a) * (R - 70));
    }
    // needle
    const na = a0 + (a1 - a0) * frac;
    g.strokeStyle = '#ff3b30';
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(cx + Math.cos(na) * 30, cy + Math.sin(na) * 30);
    g.lineTo(cx + Math.cos(na) * (R - 24), cy + Math.sin(na) * (R - 24));
    g.stroke();
    // digits
    g.font = 'italic 900 112px system-ui, sans-serif';
    g.fillStyle = '#fff';
    g.fillText(String(kmh), cx, cy + 6);
    g.font = '900 30px system-ui, sans-serif';
    g.fillStyle = 'rgba(255,255,255,0.75)';
    g.fillText('KM/H', cx, cy + 74);
    // gear
    g.fillStyle = '#ff3b30';
    g.beginPath(); g.arc(cx - 6, cy + 150, 40, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff';
    g.font = 'italic 900 50px system-ui, sans-serif';
    g.fillText(car.gear === 0 ? 'R' : String(car.gear), cx - 6, cy + 152);
    g.font = '900 18px system-ui, sans-serif';
    g.fillText('GEAR', cx - 6, cy + 112 - 6);
    // boost and draft bars on the left
    const bx = 12, by = 150, bh = 300;
    g.fillStyle = 'rgba(10,12,20,0.78)';
    g.fillRect(bx - 8, by - 12, 108, bh + 24);
    for (const [i, label, v, col] of [[0, 'BOOST', car.boost, car.nitro ? '#7ad0ff' : '#ffcc33'], [1, 'DRAFT', draft, '#2bff6a']]) {
      const x = bx + 6 + i * 50;
      g.fillStyle = 'rgba(255,255,255,0.14)';
      g.fillRect(x, by, 28, bh);
      g.fillStyle = col;
      g.fillRect(x, by + bh * (1 - v), 28, bh * v);
      // the label runs up the bar so the two never collide
      g.save();
      g.translate(x + 14, by + bh / 2);
      g.rotate(-Math.PI / 2);
      g.fillStyle = '#111';
      g.font = '900 22px system-ui, sans-serif';
      g.fillText(label, 1, 2);
      g.fillStyle = '#fff';
      g.fillText(label, 0, 0);
      g.restore();
    }
  }

  function update(race, dt, extra = {}) {
    const p = race.player;
    const solo = race.mode === 'trial';
    el.pos.innerHTML = solo ? `—` : `${p.position}<small>/${race.entries.length}</small>`;
    el.lap.innerHTML = `${Math.min(p.lap, race.laps)}<small>/${race.laps}</small>`;
    const delta = solo && race.ghost && race.phase === 'racing' ? ghostDelta(race.ghost, p.dist - (p.lap - 1) * race.sp.length, race.clock - p.lapStart) : null;
    raceLabel.textContent = solo ? 'GHOST' : 'RACE';
    if (solo) {
      el.race.textContent = delta === null ? 'NO GHOST YET' : `${delta <= 0 ? '−' : '+'}${Math.abs(delta).toFixed(3)}`;
      el.race.style.color = delta === null ? '' : delta <= 0 ? '#2bff6a' : '#ff5a4f';
    } else {
      el.race.textContent = formatTime(race.clock);
      el.race.style.color = '';
    }
    el.cur.textContent = formatTime(race.phase === 'countdown' ? 0 : race.clock - p.lapStart);
    el.best.textContent = formatTime(solo && race.ghost && race.ghost.bestTime !== null ? race.ghost.bestTime : p.bestLap);

    if (!solo) {
      const rows = race.order.map((e) => {
        const gap = race.phase === 'countdown' ? `GRID ${e.gridSlot + 1}` : e.position === 1 ? 'LEADER' : formatGap(e.gap);
        return `<div class="tower-row${e.isPlayer ? ' me' : ''}"><span class="pos">${e.position}</span><span class="chip" style="background:${hex(e.driver.livery[0])};box-shadow:inset -3px 0 0 ${hex(e.driver.livery[1])}"></span><span>${e.isPlayer ? 'YOU' : e.driver.short}</span><span class="gap">${gap}</span></div>`;
      }).join('');
      if (rows !== lastTower) { el.tower.innerHTML = rows; lastTower = rows; }
    }
    if (minimap) minimap.draw(race);

    // brake marker for the next corner
    const nc = race.phase === 'racing' ? nextCorner(race.sp, race.track.corners, p.car.s) : null;
    if (nc && !p.finished) {
      // always shows the next corner; turns red inside its brake zone
      const c = nc.corner;
      const now = nc.toBrake <= 0 && p.car.speed > c.speed * 0.95;
      el.brake.classList.remove('hidden');
      el.brake.classList.toggle('now', now);
      el.brake.classList.toggle('far', nc.toBrake > 160);
      const dist = Math.max(0, Math.round(nc.toBrake));
      const word = now ? 'BRAKE NOW' : nc.toBrake <= 0 ? 'TURN IN' : 'BRAKE IN';
      el.brake.innerHTML = `<span class="brake-word">${word}</span><span class="brake-dist">${nc.toBrake <= 0 ? Math.round(nc.toEntry) : dist} M</span><span class="brake-corner">T${c.number} ${c.name} · ${c.label} ${c.dir}<br>TAKE IT AT <span>${Math.round(c.speed * KMH)} KM/H</span></span>`;
    } else el.brake.classList.add('hidden');

    // countdown
    if (race.phase === 'countdown' || (race.phase === 'racing' && race.clock < 1.0)) {
      el.lights.classList.remove('hidden');
      el.count.classList.remove('hidden');
      const lamps = el.lights.querySelectorAll('.lamp');
      lamps.forEach((l, i) => {
        l.classList.toggle('on', race.phase === 'countdown' && i < race.lights);
        l.classList.toggle('go', race.phase !== 'countdown');
      });
      root.querySelector('#h-countnum').textContent = race.phase === 'countdown' ? (race.lights < 5 ? String(5 - race.lights) : '!') : 'GO!';
      el.count.innerHTML = race.phase === 'countdown'
        ? `<small>${race.lights} OF 5 LIGHTS ON · HOLD THROTTLE FOR A PERFECT LAUNCH</small>`
        : '<small>LIGHTS OUT · GO GO GO</small>';
    } else {
      el.lights.classList.add('hidden');
      el.count.classList.add('hidden');
    }
    drawSpeedo(p.car, p.draft);
    callouts.update(dt, p.drift);
    if (extra.cameraName) el.car.innerHTML = el.car.innerHTML.replace(/CAM \w+/, `CAM ${extra.cameraName}`);
  }

  function setPaused(v) { root.querySelector('#hud-pause').classList.toggle('hidden', !v); }

  return { attach, update, callouts, setPaused, show(v) { root.classList.toggle('hidden', !v); } };
}
