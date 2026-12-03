// One race on screen: ties the race director to its 3D world view, the HUD and the speed
// lines, and steps them together. main.js runs it live; shots.js stages it for screenshots.
import { STEP } from './config.js';
import { carById } from './car-catalog.js';
import { createRace, stepRace } from './race-director.js';
import { loadTrack } from './tracks/index.js';
import { createWorldView } from './render/world-view.js';

/** ctx: { renderer, camera, hud, speedLines }; opts: createRace options plus trackId. */
export function createRaceSession(ctx, opts) {
  const track = loadTrack(opts.trackId);
  const race = createRace({ ...opts, track });
  const world = createWorldView(ctx.renderer, ctx.camera, race);
  ctx.hud.attach(race, carById(opts.carId).name, world.chase.viewName);
  let pending = [];

  /** One fixed simulation step; events are kept for the next view update. */
  function step(controls) {
    const events = stepRace(race, controls, STEP);
    ctx.hud.callouts.fromEvents(race, events);
    world.advance(events, STEP, controls);
    pending = pending.concat(events);
    return events;
  }

  /** Updates HUD and overlays for a displayed frame and draws the scene. */
  function frame(controls, dt, extra = {}) {
    ctx.hud.update(race, dt, { cameraName: world.chase.viewName, ...extra });
    const p = race.player;
    ctx.speedLines.draw(race.phase === 'racing' ? p.car.speed : 0, p.car.nitro, p.draft, dt);
    pending = [];
    world.draw();
  }

  return { race, world, step, frame, dispose: world.dispose };
}
