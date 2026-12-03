// Staged screenshot scenes, each a real state of the game reached by running its own race code
// with the seeded autopilot: the mid-race cover (a drift into a corner beside a rival), the
// starting grid under the lights, track select, the championship table and a race result.
// URL: ?shot=<name>&seed=N[&track=id][&corner=n]. Sets window.__shotReady once drawn.
import { STEP } from './config.js';
import { createRaceSession } from './race-session.js';
import { createRace, finishRace, stepRace } from './race-director.js';
import { loadTrack } from './tracks/index.js';
import { aiControls } from './rival-ai.js';
import { createMenus } from './ui/menus.js';
import { createChampionship, scoreRound } from './championship.js';
import { pointAt, projectToTrack } from './track-spline.js';
import { UPGRADES } from './garage.js';

const params = new URLSearchParams(window.location.search);
const IDLE = { throttle: 0, brake: 0, steer: 0, handbrake: false, boost: false };

function ready(draw) {
  let frames = 0;
  function paint() {
    draw();
    frames += 1;
    if (frames < 3) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

/** Moves a car to distance s and lateral offset, matching a speed along the road. */
function place(sp, car, s, lateral, speed) {
  const p = pointAt(sp, s, lateral);
  car.x = p.x; car.z = p.z; car.h = p.heading;
  car.vx = Math.sin(p.heading) * speed; car.vz = Math.cos(p.heading) * speed;
  const pr = projectToTrack(sp, p.x, p.z);
  car.index = pr.index; car.s = pr.s; car.lateral = pr.lateral;
}

function cover(ctx, seed) {
  const trackId = params.get('track') ?? 'saltcliff';
  const track = loadTrack(trackId);
  const cornerIndex = Number(params.get('corner') ?? 0);
  const corner = track.corners[cornerIndex % track.corners.length];
  const session = createRaceSession(ctx, { trackId, mode: 'race', carId: params.get('car') ?? 'kestrel', seed, gridSlot: 6 });
  const race = session.race;
  const sp = race.sp;
  const player = race.player;
  player.autopilot = true;
  const target = sp.length + corner.entryS - Number(params.get('lead') ?? 70);
  let guard = 0;
  while (player.dist < target && guard++ < 60 * 200) session.step({ ...IDLE, throttle: 1 });
  // bring the nearest rival ahead alongside, so the pass happens into the corner
  const rival = race.order.find((e) => !e.isPlayer && e.dist > player.dist) ?? race.order.find((e) => !e.isPlayer);
  const gapBack = race.entries.filter((e) => !e.isPlayer && e !== rival).sort((a, b) => Math.abs(a.dist - player.dist) - Math.abs(b.dist - player.dist))[0];
  const ahead = Number(params.get('ahead') ?? 1.5);
  place(sp, rival.car, player.car.s + ahead, player.car.lateral > 0 ? -4.6 : 4.6, player.car.speed * 0.9);
  rival.dist = player.dist + ahead;
  if (gapBack) { place(sp, gapBack.car, player.car.s - 22, player.car.lateral, player.car.speed * 0.98); gapBack.dist = player.dist - 22; }
  rival.lastS = rival.car.s;
  // the rival holds its new line through the corner instead of swerving back across
  rival.brain.wobble = rival.car.lateral - rival.driver.line;
  rival.brain.sideTimer = 0;
  if (gapBack) gapBack.lastS = gapBack.car.s;
  // the moved cars share the player's timing history, so the tower's gaps stay true to their new places
  rival.markers = player.markers.slice();
  if (gapBack) gapBack.markers = player.markers.slice(0, Math.max(0, player.markers.length - 1));
  // turn in with the handbrake: the drift that follows is the player's own physics
  player.autopilot = false;
  session.world.chase.setSwing(Number(params.get('swing') ?? 0));
  const steps = Number(params.get('steps') ?? 60);
  const hbFrom = Number(params.get('hb0') ?? 10);
  const hbTo = Number(params.get('hb1') ?? 22);
  const gain = Number(params.get('gain') ?? 1.2);
  for (let i = 0; i < steps; i++) {
    const c = aiControls(sp, player.brain, player, race.entries, STEP);
    const hb = i >= hbFrom && i < hbTo;
    session.step({ ...c, throttle: 1, brake: 0, handbrake: hb, steer: Math.max(-1, Math.min(1, c.steer * gain)), boost: false });
  }
  console.log(`cover: speed ${(player.car.speed * 3.6).toFixed(0)} slip ${player.car.slip.toFixed(2)} lateral ${player.car.lateral.toFixed(1)} pos ${player.position}`);
  ready(() => session.frame(IDLE, 1 / 60));
}

function grid(ctx, seed) {
  const trackId = params.get('track') ?? 'vela';
  const session = createRaceSession(ctx, { trackId, mode: 'race', carId: params.get('car') ?? 'vanta', seed, gridSlot: Number(params.get('slot') ?? 3) });
  session.world.chase.cycle();
  const lights = Number(params.get('lights') ?? 3);
  while (session.race.lights < lights) session.step({ ...IDLE, throttle: 1 });
  for (let i = 0; i < 12; i++) session.step({ ...IDLE, throttle: 1 });
  ready(() => session.frame(IDLE, 1 / 60));
}

function backdrop(ctx, seed, trackId, steps) {
  const session = createRaceSession(ctx, { trackId, mode: 'attract', carId: 'lancer', seed });
  session.race.player.autopilot = true;
  for (let i = 0; i < steps; i++) session.step(IDLE);
  return session;
}

function select(ctx, seed, menuRoot) {
  const session = backdrop(ctx, seed, params.get('track') ?? 'redmesa', 60 * 9);
  ctx.hud.show(false);
  const menus = createMenus(menuRoot, { start() {} });
  menus.state.track = params.get('pick') ?? 'saltcliff';
  menus.state.car = params.get('car') ?? 'kestrel';
  menus.state.mode = params.get('mode') ?? 'champ';
  menus.select();
  ready(() => session.world.draw());
}

function standings(ctx, seed, menuRoot) {
  const champ = createChampionship('vanta');
  for (let round = 0; round < 2; round++) {
    const race = createRace({ track: loadTrack(champ.rounds[round]), mode: 'champ', carId: 'vanta', seed: seed + round, gridSlot: 5, upgrades: champ.upgrades });
    race.player.autopilot = true;
    let guard = 0;
    while (race.phase !== 'finished' && guard++ < 60 * 400) stepRace(race, IDLE, STEP);
    finishRace(race);
    scoreRound(champ, race.results);
    champ.upgrades.push(UPGRADES[round]);
  }
  const session = backdrop(ctx, seed, champ.rounds[2], 60 * 6);
  ctx.hud.show(false);
  createMenus(menuRoot, { start() {} }).standings(champ, 'AFTER ROUND 2');
  ready(() => session.world.draw());
}

function results(ctx, seed, menuRoot) {
  const trackId = params.get('track') ?? 'saltcliff';
  const session = createRaceSession(ctx, { trackId, mode: 'race', carId: params.get('car') ?? 'vanta', seed, gridSlot: 4 });
  const race = session.race;
  race.player.autopilot = true;
  let guard = 0;
  while (race.phase !== 'finished' && guard++ < 60 * 400) session.step(IDLE);
  ctx.hud.show(false);
  createMenus(menuRoot, { start() {} }).results(race, { next: 'FOR THE MENU' });
  ready(() => session.world.draw());
}

export function stageShot(name, ctx, seed, menuRoot) {
  ctx.hud.show(true);
  if (name === 'cover') cover(ctx, seed);
  else if (name === 'grid') grid(ctx, seed);
  else if (name === 'select') select(ctx, seed, menuRoot);
  else if (name === 'standings') standings(ctx, seed, menuRoot);
  else results(ctx, seed, menuRoot);
}
