// Synthesised sound, no audio files: an engine note whose pitch follows revs and gear, tyre
// squeal from filtered noise while the car slides, a scrape rasp on barrier contact, and the
// start-light beeps (four low, one high on lights out). Starts on the first key press, M mutes.

export function createEngineSound() {
  let ac = null;
  let master = null;
  let engine = null;
  let engine2 = null;
  let engineGain = null;
  let squeal = null;
  let scrape = null;
  let muted = false;

  function noiseBuffer() {
    const buf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const data = buf.getChannelData(0);
    let seed = 7;
    for (let i = 0; i < data.length; i++) {
      seed = (seed * 16807) % 2147483647;
      data[i] = (seed / 2147483647) * 2 - 1;
    }
    return buf;
  }

  function noiseVoice(type, freq, q) {
    const src = ac.createBufferSource();
    src.buffer = noiseBuffer();
    src.loop = true;
    const filter = ac.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    const gain = ac.createGain();
    gain.gain.value = 0;
    src.connect(filter).connect(gain).connect(master);
    src.start();
    return gain;
  }

  /** Call from a user gesture (a key press) so the browser lets audio start. */
  function start() {
    if (ac) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    ac = new Ctx();
    master = ac.createGain();
    master.gain.value = muted ? 0 : 0.35;
    master.connect(ac.destination);
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    const g = ac.createGain();
    g.gain.value = 0;
    engineGain = g;
    engine = ac.createOscillator();
    engine.type = 'sawtooth';
    engine2 = ac.createOscillator();
    engine2.type = 'square';
    engine.connect(filter);
    engine2.connect(filter);
    filter.connect(g).connect(master);
    engine.start();
    engine2.start();
    squeal = noiseVoice('bandpass', 1800, 6);
    scrape = noiseVoice('highpass', 2500, 0.7);
  }

  function beep(freq, length) {
    if (!ac) return;
    const o = ac.createOscillator();
    o.type = 'square';
    o.frequency.value = freq;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.25, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + length);
    o.connect(g).connect(master);
    o.start();
    o.stop(ac.currentTime + length);
  }

  /** Follows the player's car each frame and plays this frame's race events. */
  function update(car, events, active) {
    if (!ac) return;
    const t = ac.currentTime;
    const on = active ? 1 : 0;
    const base = 55 + car.rpm * 170 + car.gear * 6;
    engineGain.gain.setTargetAtTime(0.22 * on, t, 0.1);
    engine.frequency.setTargetAtTime(base, t, 0.05);
    engine2.frequency.setTargetAtTime(base * 0.5, t, 0.05);
    const slide = Math.min(1, Math.max(0, Math.abs(car.slip) - 0.12) * 3) * (car.speed > 8 ? 1 : 0);
    squeal.gain.setTargetAtTime(0.18 * slide * on, t, 0.06);
    scrape.gain.setTargetAtTime(car.scrape > 0.2 ? 0.25 * on : 0, t, 0.03);
    for (const ev of events) {
      if (ev.type === 'light') beep(440, 0.25);
      else if (ev.type === 'go') beep(880, 0.6);
    }
  }

  function toggleMute() {
    muted = !muted;
    if (master) master.gain.value = muted ? 0 : 0.35;
    return muted;
  }

  return { start, update, toggleMute };
}
