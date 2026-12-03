// Boot and game flow: the menu over an attract-mode race, then Quick Race, Time Trial (with
// a saved ghost) or the three-round Ridgeline Cup (results, standings, garage upgrade, next
// round). Input is read every frame and the race advances in fixed 1/60 s steps.
//
// ?shot=cover|grid|select|results|standings&seed=N stages a scene for a screenshot instead
// and sets window.__shotReady when it is drawn.
import { createRaceSession } from './race-session.js';
import { createChampionship, gridSlotFor, isChampionshipOver, scoreRound } from './championship.js';
import { upgradeChoices } from './garage.js';
import { createHud } from './ui/hud.js';
import { createMenus } from './ui/menus.js';
import { createInput } from './input.js';
import { createRenderer } from './render/scene-setup.js';
import { createSpeedLines } from './render/speed-lines.js';
import { createEngineSound } from './audio/engine-sound.js';
import { SAVE_KEY, STEP } from './config.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 1e9);
// test hooks for the headless flow test: ?speed=N runs the clock N times faster, ?auto=1 lets the autopilot drive
const timeScale = Math.max(1, Math.min(30, Number(params.get('speed') ?? 1) || 1));
const autoDrive = params.get('auto') === '1';

const { renderer, camera } = createRenderer(document.getElementById('view'));
const speedLines = createSpeedLines(document.getElementById('fx'));
const hudRoot = document.getElementById('hud');
const menuRoot = document.getElementById('menu');
const hud = createHud(hudRoot);
const ctx = { renderer, camera, hud, speedLines };

function loadSave() {
  try { return JSON.parse(window.localStorage.getItem(SAVE_KEY) ?? '{}') || {}; } catch { return {}; }
}
function writeSave(save) {
  try { window.localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* storage off: ghosts last this visit only */ }
}

if (shot) stageShot(shot, ctx, seed, menuRoot);
else runGame();

function runGame() {
  const input = createInput();
  const sound = createEngineSound();
  const save = loadSave();
  let session = null;
  let screen = 'menu';
  let champ = null;
  let paused = false;
  let attractTrack = null;
  const menus = createMenus(menuRoot, { start: startFromMenu });

  function setSession(opts) {
    if (session) session.dispose();
    session = createRaceSession(ctx, opts);
    if (autoDrive) session.race.player.autopilot = true;
  }

  function attract() {
    screen = 'menu';
    hud.show(false);
    if (attractTrack !== menus.state.track || !session || session.race.mode !== 'attract') {
      attractTrack = menus.state.track;
      setSession({ trackId: attractTrack, mode: 'attract', carId: menus.state.car, seed });
      session.race.player.autopilot = true;
    }
    menus.select();
  }

  function startFromMenu(sel) {
    menus.hide();
    if (sel.mode === 'champ') {
      champ = createChampionship(sel.car);
      startRound();
      return;
    }
    champ = null;
    const ghostKey = `${sel.track}:${sel.car}`;
    setSession({ trackId: sel.track, mode: sel.mode, carId: sel.car, seed, gridSlot: 7, savedGhost: sel.mode === 'trial' ? save[ghostKey] ?? null : null });
    screen = 'race';
    hud.show(true);
  }

  function startRound() {
    menus.hide();
    setSession({ trackId: champ.rounds[champ.round], mode: 'champ', carId: champ.carId, upgrades: champ.upgrades, seed: seed + champ.round, gridSlot: gridSlotFor(champ) });
    screen = 'race';
    hud.show(true);
  }

  function raceOver() {
    const race = session.race;
    hud.show(false);
    if (race.mode === 'trial') {
      const key = `${race.track.id}:${race.player.driver.car}`;
      if (race.ghost.best && (!save[key] || race.ghost.bestTime < save[key].time)) { save[key] = race.ghost.best; writeSave(save); }
      menus.trialResult(race);
      screen = 'result';
      return;
    }
    if (champ) {
      scoreRound(champ, race.results);
      menus.results(race, { points: true, next: 'FOR CUP STANDINGS' });
      screen = 'champ-result';
      return;
    }
    menus.results(race, { next: 'FOR THE MENU' });
    screen = 'result';
  }

  function handlePress(code) {
    sound.start();
    if (code === 'KeyM') { hud.callouts.push(sound.toggleMute() ? 'SOUND OFF' : 'SOUND ON', 'info', 1); return; }
    if (screen === 'menu') { menus.key(code); if (screen === 'menu' && attractTrack !== menus.state.track) attract(); return; }
    if (screen === 'race') {
      if (code === 'KeyC') session.world.chase.cycle();
      else if (code === 'Escape' || code === 'KeyP') { paused = !paused; hud.setPaused(paused); }
      else if (code === 'KeyR') resetQueued = true;
      else if (code === 'KeyQ' && paused) { paused = false; hud.setPaused(false); attract(); }
      return;
    }
    if (code !== 'Enter' && code !== 'Space' && !(screen === 'garage' && /Digit[123]/.test(code))) return;
    if (screen === 'result') attract();
    else if (screen === 'champ-result') {
      menus.standings(champ, isChampionshipOver(champ) ? 'FINAL STANDINGS' : `AFTER ROUND ${champ.round}`);
      screen = isChampionshipOver(champ) ? 'result' : 'champ-standings';
    } else if (screen === 'champ-standings') {
      const choices = upgradeChoices(champ.upgrades, champ.round);
      screen = 'garage';
      menus.garage(choices, pickUpgrade, champ.carId);
      garageChoices = choices;
    } else if (screen === 'garage' && /Digit[123]/.test(code)) {
      pickUpgrade(garageChoices[Number(code.slice(5)) - 1]);
    }
  }

  let garageChoices = [];
  function pickUpgrade(u) {
    if (screen !== 'garage' || !u) return;
    champ.upgrades.push(u);
    startRound();
  }

  let resetQueued = false;
  let accumulator = 0;
  let last = performance.now();
  let frames = 0;
  // read-only probe for the headless play test
  window.__ridgeline = () => ({ screen, frames, phase: session?.race.phase, lights: session?.race.lights, clock: session?.race.clock, speed: session?.race.player.car.speed, lap: session?.race.player.lap });
  attract();

  function frame(now) {
    const dt = Math.max(0, Math.min(MAX_FRAME, (now - last) / 1000));
    last = now;
    frames += 1;
    for (const code of input.takePresses()) handlePress(code);
    const controls = input.controls();
    if (resetQueued) { controls.reset = true; resetQueued = false; }
    if (session && !paused) {
      accumulator += dt * timeScale;
      const steering = screen === 'race' ? controls : { throttle: 0, brake: 0, steer: 0 };
      const heard = [];
      while (accumulator >= STEP) {
        for (const ev of session.step(steering)) heard.push(ev);
        steering.reset = false;
        accumulator -= STEP;
      }
      sound.update(session.race.player.car, heard, screen === 'race');
      if (screen === 'race' && session.race.phase === 'finished') raceOver();
      if (screen === 'menu' && session.race.phase === 'finished') { attractTrack = null; attract(); }
    }
    if (session && paused) sound.update(session.race.player.car, [], false);
    if (session) {
      if (screen === 'race') session.frame(controls, dt);
      else { speedLines.draw(0, false, 0, dt); session.world.draw(); }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
