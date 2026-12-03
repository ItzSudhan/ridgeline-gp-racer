// Live running order: sorts the field by finish order then distance covered, and times the
// gaps between cars from 25 m timing markers each car records as it passes them.

const MARKER = 25;

/** Records the time a car passes each timing marker. */
export function recordMarkers(entry, clock) {
  const m = Math.floor(entry.dist / MARKER);
  while (entry.markers.length <= m && m >= 0) entry.markers.push(clock);
}

/** Sorts entries into race order and sets position, gap to the leader and interval to the car ahead. */
export function computeStandings(entries, clock) {
  const order = [...entries].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.dist - a.dist;
  });
  const leader = order[0];
  order.forEach((e, i) => {
    e.position = i + 1;
    e.gap = i === 0 ? 0 : gapBetween(leader, e, clock);
    e.interval = i === 0 ? 0 : gapBetween(order[i - 1], e, clock);
  });
  return order;
}

function gapBetween(front, back, clock) {
  if (front.finished && back.finished) return back.finishTime - front.finishTime;
  const m = Math.floor(back.dist / MARKER);
  if (m < 0) return 0;
  const t = front.markers[m];
  if (t === undefined) return 0;
  return Math.max(0, clock - t);
}
