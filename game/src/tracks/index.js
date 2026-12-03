// The track list in championship order, and a loader that builds each track's spline,
// corners and brake zones once.
import { SALTCLIFF_COAST } from './saltcliff-coast.js';
import { VELA_NIGHT_CIRCUIT } from './vela-night-circuit.js';
import { REDMESA_CANYON } from './redmesa-canyon.js';
import { buildTrackSpline } from '../track-spline.js';
import { findCorners } from '../brake-zones.js';

export const TRACKS = [SALTCLIFF_COAST, VELA_NIGHT_CIRCUIT, REDMESA_CANYON];

const cache = new Map();

/** The track definition plus its spline and named corners. */
export function loadTrack(id) {
  if (cache.has(id)) return cache.get(id);
  const def = TRACKS.find((t) => t.id === id) ?? TRACKS[0];
  const spline = buildTrackSpline(def.points);
  const corners = findCorners(spline);
  corners.forEach((c, i) => { c.name = def.cornerNames[i % def.cornerNames.length]; });
  const track = { ...def, spline, corners };
  cache.set(def.id, track);
  return track;
}
