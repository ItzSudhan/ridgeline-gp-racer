// Menu screens drawn as DOM over the 3D backdrop: title with mode choice, track select with
// each circuit's shape, car select with silhouettes and handling bars, the garage upgrade
// choice, the race result podium card, and the championship standings.
import { TRACKS, loadTrack } from '../tracks/index.js';
import { CARS } from '../car-catalog.js';
import { formatTime } from '../lap-timer.js';
import { POINTS_TABLE } from '../config.js';
import { drawTrackShape, fitTransform } from './track-thumb.js';
import { drawCarSilhouette } from './car-silhouette.js';
import { championshipOrder } from '../championship.js';

const MODES = [
  { id: 'race', name: 'QUICK RACE' },
  { id: 'trial', name: 'TIME TRIAL' },
  { id: 'champ', name: 'RIDGELINE CUP' },
];

function hex(n) { return '#' + n.toString(16).padStart(6, '0'); }

function trackCanvas(track, w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  const p = track.palette;
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, hex(p.skyTop));
  grad.addColorStop(0.6, hex(p.skyMid));
  grad.addColorStop(1, hex(p.skyLow));
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);
  drawTrackShape(g, track, fitTransform(track.spline, 0, 0, w, h, 26), { road: '#ffffff', edge: 'rgba(0,0,0,0.85)', width: 9, corners: true, cornerFont: 15, arrow: '#ffcc33' });
  return c;
}

function carCanvas(car, livery, w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#2a2f3e');
  grad.addColorStop(1, '#0d0f16');
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);
  drawCarSilhouette(g, car.body, livery, 0, 0, w, h);
  return c;
}

function liveryFor(carId) { return CARS.find((c) => c.id === carId).livery; }

export function createMenus(root, actions) {
  const state = { mode: 'race', track: TRACKS[0].id, car: CARS[0].id };

  function show(html) {
    root.classList.remove('hidden');
    root.innerHTML = html;
  }
  function hide() { root.classList.add('hidden'); root.innerHTML = ''; }

  function select() {
    show(`
      <div class="logo">RIDGELINE <span>GP</span></div>
      <div class="subtitle">3 TRACKS · 3 CARS · 7 RIVALS · 3 LAPS</div>
      <div class="modes">${MODES.map((m) => `<button class="btn${m.id === state.mode ? ' sel' : ''}" data-mode="${m.id}">${m.name}</button>`).join('')}</div>
      <div class="section-title">SELECT <span>TRACK</span></div>
      <div class="row" id="m-tracks"></div>
      <div class="section-title">SELECT <span>CAR</span></div>
      <div class="row" id="m-cars"></div>
      <div class="hint">◀ ▶ TRACK · ▲ ▼ CAR · TAB MODE · ENTER TO RACE</div>`);
    const tracksRow = root.querySelector('#m-tracks');
    for (const def of TRACKS) {
      const t = loadTrack(def.id);
      const card = document.createElement('div');
      card.className = 'card' + (def.id === state.track ? ' sel' : '');
      card.appendChild(trackCanvas(t, 360, 156));
      card.insertAdjacentHTML('beforeend', `<h3>${t.name.toUpperCase()}</h3><p>${t.tagline}</p><div class="facts"><b>${(t.spline.length / 1000).toFixed(2)} KM</b><b>${t.corners.length} CORNERS</b><b>${t.timeOfDay}</b></div>`);
      card.onclick = () => { state.track = def.id; select(); };
      tracksRow.appendChild(card);
    }
    const carsRow = root.querySelector('#m-cars');
    for (const car of CARS) {
      const card = document.createElement('div');
      card.className = 'card' + (car.id === state.car ? ' sel' : '');
      card.appendChild(carCanvas(car, liveryFor(car.id), 360, 84));
      const bars = Object.entries(car.stats).map(([k, v]) => `<span>${k.toUpperCase()}</span><span class="bar"><i style="width:${v * 20}%"></i></span>`).join('');
      card.insertAdjacentHTML('beforeend', `<h3>${car.name} <small style="font-size:16px;color:#ffcc33">${car.role}</small></h3><div class="bars">${bars}</div>`);
      card.onclick = () => { state.car = car.id; select(); };
      carsRow.appendChild(card);
    }
    root.querySelectorAll('[data-mode]').forEach((b) => { b.onclick = () => { state.mode = b.dataset.mode; select(); }; });
  }

  function key(code) {
    const ti = TRACKS.findIndex((t) => t.id === state.track);
    const ci = CARS.findIndex((c) => c.id === state.car);
    const mi = MODES.findIndex((m) => m.id === state.mode);
    if (code === 'ArrowLeft' || code === 'KeyA') state.track = TRACKS[(ti + TRACKS.length - 1) % TRACKS.length].id;
    else if (code === 'ArrowRight' || code === 'KeyD') state.track = TRACKS[(ti + 1) % TRACKS.length].id;
    else if (code === 'ArrowUp' || code === 'KeyW') state.car = CARS[(ci + CARS.length - 1) % CARS.length].id;
    else if (code === 'ArrowDown' || code === 'KeyS') state.car = CARS[(ci + 1) % CARS.length].id;
    else if (code === 'Tab') state.mode = MODES[(mi + 1) % MODES.length].id;
    else if (code === 'Enter' || code === 'Space') { actions.start({ ...state }); return; }
    else return;
    select();
  }

  function results(race, opts = {}) {
    const res = race.results;
    const podium = [res[1], res[0], res[2]].filter(Boolean);
    const cls = (r) => `p${r.position}`;
    const best = Math.min(...res.map((r) => r.bestLap ?? Infinity));
    const me = res.find((r) => r.isPlayer);
    const close = res[1] ? res[1].gap : Infinity;
    const headline = me.position === 1
      ? (close < 1 ? `VICTORY BY ${close.toFixed(3)} S!` : 'VICTORY!')
      : close < 1 ? `PHOTO FINISH · P1 BY ${close.toFixed(3)} S` : `P${me.position} · ${me.gap.toFixed(3)} S OFF THE WIN`;
    const rows = res.map((r) => `<tr class="${r.isPlayer ? 'me' : ''}"><td><b>P${r.position}</b></td><td>${r.isPlayer ? 'YOU' : r.name.toUpperCase()}</td><td>${r.car}</td><td class="style">${r.style}</td>${[0, 1, 2].map((k) => `<td>${formatTime(r.lapTimes[k])}</td>`).join('')}<td class="${r.bestLap === best ? 'best' : ''}">${formatTime(r.bestLap)}${r.bestLap === best ? ' ★' : ''}</td><td>${r.position === 1 ? formatTime(r.time) : '+' + r.gap.toFixed(3)}</td>${opts.points ? `<td class="pts">+${POINTS_TABLE[r.position - 1]}</td>` : ''}</tr>`).join('');
    show(`
      <div class="panel result-card">
        <div class="section-title" style="text-align:center">RACE RESULT · <span>${race.track.name.toUpperCase()}</span> · ${race.laps} LAPS</div>
        <div style="text-align:center"><span class="callout gold">${headline}</span></div>
        <div class="podium">${podium.map((r) => `<div class="step ${cls(r)}"><div class="p">P${r.position}</div><div class="n">${r.isPlayer ? 'YOU' : r.short}</div><div class="t">${formatTime(r.time)}</div><div class="t">BEST ${formatTime(r.bestLap)}</div></div>`).join('')}</div>
        <table class="results"><tr><th>POS</th><th>DRIVER</th><th>CAR</th><th>STYLE</th><th>LAP 1</th><th>LAP 2</th><th>LAP 3</th><th>BEST LAP</th><th>TIME</th>${opts.points ? '<th>PTS</th>' : ''}</tr>${rows}</table>
        <div class="facts" style="justify-content:center;margin-top:10px;display:flex;gap:10px;font-size:18px;font-weight:900">
          <b class="chip-stat">TOP SPEED ${Math.round(race.stats.topSpeed * 3.6)} KM/H</b>
          <b class="chip-stat">OVERTAKES ${race.stats.overtakes}</b>
          <b class="chip-stat">DRIFT POINTS ${race.player.drift.total.toLocaleString('en-US')}</b>
          <b class="chip-stat">FASTEST LAP ${res.find((r) => r.bestLap === best).short} ${formatTime(best)}</b>
        </div>
        <div class="hint" style="text-align:center">ENTER ${opts.next ?? 'TO CONTINUE'}</div>
      </div>`);
  }

  function trialResult(race) {
    const p = race.player;
    show(`
      <div class="panel result-card" style="text-align:center">
        <div class="section-title">TIME TRIAL · <span>${race.track.name.toUpperCase()}</span></div>
        <div class="logo" style="font-size:64px">BEST LAP ${formatTime(race.ghost.bestTime)}</div>
        <div class="subtitle">${p.lapTimes.map((t, i) => `LAP ${i + 1} ${formatTime(t)}`).join(' · ')}</div>
        <div class="hint">YOUR BEST LAP IS SAVED AS THE GHOST · ENTER TO CONTINUE</div>
      </div>`);
  }

  function standings(champ, title) {
    const order = championshipOrder(champ);
    const rows = order.map((r, i) => {
      const last = champ.history[champ.history.length - 1];
      const gained = last ? last.scored[r.id] ?? 0 : 0;
      return `<tr class="${r.id === 'player' ? 'me' : ''}"><td><b>P${i + 1}</b></td><td>${r.id === 'player' ? 'YOU' : r.name.toUpperCase()}</td><td>${r.wins}</td><td class="pts">+${gained}</td><td><b>${r.points}</b></td></tr>`;
    }).join('');
    const rounds = champ.rounds.map((id, i) => {
      const t = loadTrack(id);
      return `<b style="opacity:${i < champ.round ? 0.5 : 1}">R${i + 1} ${t.name.toUpperCase()}${i < champ.round ? ' ✓' : i === champ.round ? ' ◀ NEXT' : ''}</b>`;
    }).join('');
    show(`
      <div class="panel result-card">
        <div class="section-title" style="text-align:center">RIDGELINE CUP · <span>${title}</span></div>
        <div class="card" style="max-width:none;cursor:default"><div class="facts" style="justify-content:center">${rounds}</div></div>
        <table class="results" style="margin-top:10px"><tr><th>POS</th><th>DRIVER</th><th>WINS</th><th>THIS ROUND</th><th>POINTS</th></tr>${rows}</table>
        <div class="hint" style="text-align:center">POINTS ${POINTS_TABLE.join('-')} · ENTER TO CONTINUE</div>
      </div>`);
  }

  function garage(choices, onPick, carId) {
    const car = CARS.find((c) => c.id === carId);
    show(`
      <div class="section-title">GARAGE · <span>PICK ONE UPGRADE</span></div>
      <div class="row" style="max-width:1100px" id="g-car"></div>
      <div class="row" style="max-width:1100px;margin-top:14px">${choices.map((u, i) => `<div class="card" data-up="${i}"><h3>${i + 1} · ${u.name}</h3><p>${u.blurb}</p></div>`).join('')}</div>
      <div class="hint">PRESS 1, 2 OR 3 · OR CLICK A CARD</div>`);
    root.querySelector('#g-car').appendChild(carCanvas(car, liveryFor(car.id), 520, 150));
    root.querySelectorAll('[data-up]').forEach((c) => { c.onclick = () => onPick(choices[Number(c.dataset.up)]); });
  }

  return { state, select, key, results, trialResult, standings, garage, hide };
}
