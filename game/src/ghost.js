// Time-trial ghost: records the player's line every 50 ms through a lap, keeps the best lap's
// recording, and replays it beside the player on the next lap.

const INTERVAL = 0.05;

export function createGhost(saved = null) {
  return { recording: [], recordClock: 0, best: saved, bestTime: saved ? saved.time : null };
}

/** Adds a sample of the car to the lap being recorded. */
export function recordGhost(ghost, car, lapElapsed, lapDist) {
  if (lapElapsed >= ghost.recordClock) {
    ghost.recording.push([car.x, car.z, car.h, lapDist]);
    ghost.recordClock = ghost.recording.length * INTERVAL;
  }
}

/** On a completed lap: keeps the recording if it was the fastest, then starts a new one. */
export function finishGhostLap(ghost, lapTime) {
  if (ghost.recording.length > 10 && (ghost.bestTime === null || lapTime < ghost.bestTime)) {
    ghost.best = { time: lapTime, samples: ghost.recording };
    ghost.bestTime = lapTime;
  }
  ghost.recording = [];
  ghost.recordClock = 0;
}

/** Seconds ahead (negative) or behind (positive) the ghost at this point of the lap, or null. */
export function ghostDelta(ghost, lapDist, lapElapsed) {
  if (!ghost.best || lapDist < 5) return null;
  const samples = ghost.best.samples;
  if (samples[0].length < 4) return null;
  let lo = 0;
  let hi = samples.length - 1;
  if (samples[hi][3] < lapDist) return null;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (samples[mid][3] < lapDist) lo = mid + 1; else hi = mid;
  }
  return lapElapsed - lo * INTERVAL;
}

/** The ghost car's pose at a moment of the lap, or null without a best lap. */
export function ghostPose(ghost, lapElapsed) {
  if (!ghost.best) return null;
  const samples = ghost.best.samples;
  const f = lapElapsed / INTERVAL;
  const i = Math.min(samples.length - 1, Math.floor(f));
  const j = Math.min(samples.length - 1, i + 1);
  const u = Math.min(1, f - i);
  const a = samples[i];
  const b = samples[j];
  let dh = b[2] - a[2];
  if (dh > Math.PI) dh -= 2 * Math.PI;
  if (dh < -Math.PI) dh += 2 * Math.PI;
  return { x: a[0] + (b[0] - a[0]) * u, z: a[1] + (b[1] - a[1]) * u, h: a[2] + dh * u };
}
