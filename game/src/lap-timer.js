// Lap timing: turns each car's unwrapped distance into lap number, lap times and a best lap,
// and formats times for the HUD and result cards.

/** Called each step; returns a completed lap's record when the car just crossed the line. */
export function updateLapTimer(entry, trackLength, clock) {
  // the grid sits behind the line, so the first crossing still belongs to lap 1
  const lap = Math.max(1, Math.floor(entry.dist / trackLength) + 1);
  if (lap > entry.lap) {
    const time = clock - entry.lapStart;
    entry.lapTimes.push(time);
    const isBest = entry.bestLap === null || time < entry.bestLap;
    if (isBest) entry.bestLap = time;
    entry.lapStart = clock;
    entry.lap = lap;
    return { lap: lap - 1, time, isBest };
  }
  if (lap < entry.lap) entry.lap = lap;
  return null;
}

/** 83.456 -> "1:23.456" */
export function formatTime(t) {
  if (t === null || t === undefined || !Number.isFinite(t)) return '-:--.---';
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return `${m}:${s.toFixed(3).padStart(6, '0')}`;
}

/** A gap in seconds: "+1.234", or laps down. */
export function formatGap(gap) {
  if (gap === null || !Number.isFinite(gap)) return '';
  if (gap < 0.0005) return 'LEADER';
  return `+${gap.toFixed(3)}`;
}
