// Big on-screen callouts that read without sound: overtakes, lost places, FINAL LAP, BEST
// LAP, SCRAPE!, slipstream, launches and the photo finish, plus the running drift counter.
// Race events go in, timed banners come out.

const STYLE = {
  overtake: 'gold', 'lost-position': '', 'final-lap': 'blue', best: 'gold', scrape: 'small', contact: 'small',
  slipstream: 'blue small', launch: 'gold', finish: 'gold', photo: 'gold', drift: 'gold small', info: 'blue small',
};

export function createCallouts(root, driftEl) {
  let active = [];

  function push(text, kind, life = 1.6) {
    active = active.filter((c) => c.kind !== kind);
    active.push({ text, kind, life });
    if (active.length > 2) active.shift();
  }

  /** Turns this step's race events into callouts. */
  function fromEvents(race, events) {
    for (const ev of events) {
      if (ev.type === 'overtake') push(`OVERTAKE! P${ev.position} · PASSED ${ev.passed}`, 'overtake');
      else if (ev.type === 'lost-position') push(`${ev.by} GOES BY · P${ev.position}`, 'lost-position', 1.3);
      else if (ev.type === 'final-lap') push('FINAL LAP!', 'final-lap', 2.4);
      else if (ev.type === 'lap' && ev.id === race.player.id && ev.isBest && ev.lap >= 1) push(`BEST LAP ${fmt(ev.time)}`, 'best', 2.2);
      else if (ev.type === 'scrape' && ev.id === race.player.id) push('SCRAPE!', 'scrape', 0.8);
      else if (ev.type === 'contact' && (ev.a === race.player.id || ev.b === race.player.id)) push('CONTACT!', 'contact', 0.8);
      else if (ev.type === 'slipstream') push('SLIPSTREAM ▲ DRAFTING', 'slipstream', 1.4);
      else if (ev.type === 'go') push(ev.launch === 2 ? 'PERFECT LAUNCH!' : ev.launch === 1 ? 'GOOD START' : 'GO! GO! GO!', 'launch', 1.6);
      else if (ev.type === 'drift-bank') push(`DRIFT x${ev.chain} +${ev.points}`, 'drift', 1.6);
      else if (ev.type === 'drift-break') push('DRIFT LOST · SCRAPE!', 'scrape', 1.0);
      else if (ev.type === 'finish' && ev.id === race.player.id) push(`FINISH! P${race.player.position}`, 'finish', 4);
      else if (ev.type === 'photo-finish') push('PHOTO FINISH!', 'photo', 4);
      else if (ev.type === 'wrong-way') push('WRONG WAY! · PRESS R TO RESET', 'lost-position', 3);
    }
  }

  /** Ages the callouts by one simulation step. */
  function tick(dt) {
    active = active.filter((c) => (c.life -= dt) > 0);
  }

  function update(dt, drift) {
    tick(dt);
    root.innerHTML = active.map((c) => `<div><span class="callout ${STYLE[c.kind] ?? ''}">${c.text}</span></div>`).join('');
    if (drift && drift.active && drift.points > 30) {
      driftEl.classList.remove('hidden');
      driftEl.textContent = `DRIFT x${drift.chain}  +${Math.round(drift.points)}`;
    } else driftEl.classList.add('hidden');
  }
  return { push, fromEvents, tick, update };
}

function fmt(t) {
  const m = Math.floor(t / 60);
  return `${m}:${(t - m * 60).toFixed(3).padStart(6, '0')}`;
}
