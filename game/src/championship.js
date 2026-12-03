// The Ridgeline Cup: three rounds, one on each track, points for every finishing place, a
// garage upgrade between rounds, and a grid set by the reverse of the standings.
import { POINTS_TABLE } from './config.js';
import { RIVALS } from './drivers.js';
import { TRACKS } from './tracks/index.js';

export function createChampionship(carId) {
  const table = [{ id: 'player', name: 'You', short: 'YOU', points: 0, wins: 0 }];
  for (const r of RIVALS) table.push({ id: r.id, name: r.name, short: r.short, points: 0, wins: 0 });
  return { carId, round: 0, rounds: TRACKS.map((t) => t.id), table, upgrades: [], history: [] };
}

/** Adds a finished race's points; returns the points each driver scored in it. */
export function scoreRound(champ, results) {
  const scored = {};
  for (const r of results) {
    const pts = POINTS_TABLE[r.position - 1] ?? 0;
    const row = champ.table.find((t) => t.id === r.id);
    if (row) {
      row.points += pts;
      if (r.position === 1) row.wins += 1;
    }
    scored[r.id] = pts;
  }
  champ.history.push({ track: champ.rounds[champ.round], scored });
  champ.round += 1;
  return scored;
}

/** Championship order: points, then wins. */
export function championshipOrder(champ) {
  return [...champ.table].sort((a, b) => b.points - a.points || b.wins - a.wins);
}

/** The player's grid slot next round: the leader starts at the back. */
export function gridSlotFor(champ) {
  const order = championshipOrder(champ);
  const place = order.findIndex((r) => r.id === 'player');
  return Math.max(0, Math.min(7, 7 - place));
}

export function isChampionshipOver(champ) {
  return champ.round >= champ.rounds.length;
}
