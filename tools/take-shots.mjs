// Screenshot and smoke-test runner (Node 22, no packages). It serves game/ with serve.ts,
// starts headless Chrome with a DevTools port, and for each entry of shots.json opens the
// staged ?shot= scene at 1280x800, waits for window.__shotReady and saves a JPEG under
// 240 KiB into screenshots/. Any console error or uncaught exception fails the run.
//   node tools/take-shots.mjs                 all shots
//   node tools/take-shots.mjs --only 1-cover.jpg --out /tmp/x.jpg --query '?shot=cover&seed=3'
//   node tools/take-shots.mjs --play          boots the real game, presses keys, drives 8 s
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const argv = process.argv.slice(2);
const opt = (name) => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : null);
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 8431;
const DEVTOOLS = 9441;
const LIMIT = 240 * 1024;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function until(fn, ms, what) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try { const v = await fn(); if (v) return v; } catch { /* not up yet */ }
    await wait(150);
  }
  throw new Error(`timed out waiting for ${what}`);
}

function connect(url) {
  const ws = new WebSocket(url);
  let id = 0;
  const pending = new Map();
  const listeners = [];
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message)); else resolve(msg.result);
    } else if (msg.method) listeners.forEach((l) => l(msg));
  };
  const open = new Promise((r) => { ws.onopen = r; });
  return {
    open,
    send(method, params = {}) {
      const n = ++id;
      ws.send(JSON.stringify({ id: n, method, params }));
      return new Promise((resolve, reject) => pending.set(n, { resolve, reject }));
    },
    on(fn) { listeners.push(fn); },
    close() { ws.close(); },
  };
}

const server = spawn(process.execPath, [join(root, 'serve.ts'), '--port', String(PORT)], { stdio: 'ignore' });
const profile = mkdtempSync(join(tmpdir(), 'ridgeline-chrome-'));
const chrome = spawn(CHROME, [
  '--headless=new', `--remote-debugging-port=${DEVTOOLS}`, `--user-data-dir=${profile}`,
  ...(process.env.GPU ? ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']), '--window-size=1280,800',
  '--hide-scrollbars', '--mute-audio', '--no-first-run', 'about:blank',
], { stdio: 'ignore' });

const errors = [];
let exitCode = 0;
try {
  await until(() => fetch(`http://127.0.0.1:${PORT}/index.html`).then((r) => r.ok), 10000, 'the game server');
  const targets = await until(() => fetch(`http://127.0.0.1:${DEVTOOLS}/json/list`).then((r) => r.json()), 15000, 'Chrome');
  const page = targets.find((t) => t.type === 'page');
  const cdp = connect(page.webSocketDebuggerUrl);
  await cdp.open;
  cdp.on((msg) => {
    if (msg.method === 'Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text);
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'log') console.log('[page]', msg.params.args.map((a) => a.value ?? a.description).join(' '));
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') errors.push(msg.params.args.map((a) => a.value ?? a.description).join(' '));
    if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') errors.push(`${msg.params.entry.text} ${msg.params.entry.url ?? ''}`);
  });
  await cdp.send('Runtime.enable');
  await cdp.send('Log.enable');
  await cdp.send('Page.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });

  async function capture(file) {
    let quality = 90;
    for (let attempt = 0; ; attempt++) {
      let data;
      try {
        ({ data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality }));
      } catch (err) {
        // a slow software-rendered frame can refuse a capture; wait for it and try again
        if (attempt > 20) throw err;
        await wait(1500);
        continue;
      }
      const buf = Buffer.from(data, 'base64');
      if (buf.length <= LIMIT || quality <= 40) {
        writeFileSync(file, buf);
        console.log(`${file}: ${(buf.length / 1024).toFixed(0)} KiB at quality ${quality}`);
        return;
      }
      quality -= 5;
    }
  }

  async function key(code, keyName, type) {
    await cdp.send('Input.dispatchKeyEvent', { type, code, key: keyName, windowsVirtualKeyCode: { Enter: 13, KeyW: 87, KeyD: 68, Space: 32, ShiftLeft: 16, Tab: 9, Digit2: 50, ArrowRight: 39 }[code] ?? 0 });
  }

  const press = async (code, keyName) => { await key(code, keyName, 'keyDown'); await key(code, keyName, 'keyUp'); await wait(250); };
  const probe = async () => JSON.parse((await cdp.send('Runtime.evaluate', { expression: 'JSON.stringify(window.__ridgeline())', returnByValue: true })).result.value);
  async function waitScreen(screen, ms) {
    return until(async () => (await probe()).screen === screen, ms, `screen ${screen}`);
  }

  if (argv.includes('--flow')) {
    // the full cup on autopilot at 20x speed: race, results, standings, garage pick, three rounds, then a time trial
    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${PORT}/index.html?seed=9&speed=20&auto=1` });
    await wait(2500);
    const cup = !argv.includes('--trial-only');
    if (cup) {
    await press('Tab', 'Tab');
    await press('Tab', 'Tab');
    await press('Enter', 'Enter');
    }
    for (let round = 1; cup && round <= 3; round++) {
      await waitScreen('champ-result', 90000);
      console.log(`round ${round}: result card shown`);
      await press('Enter', 'Enter');
      if (round < 3) {
        await waitScreen('champ-standings', 5000);
        await press('Enter', 'Enter');
        await waitScreen('garage', 5000);
        await press('Digit2', '2');
        await waitScreen('race', 5000);
        console.log(`round ${round}: standings, garage upgrade picked, next round started`);
      }
    }
    mkdirSync(join(root, 'out'), { recursive: true });
    if (cup) {
      await waitScreen('result', 5000);
      console.log('cup: final standings shown');
      await capture(join(root, 'out', 'flow-cup.jpg'));
      await press('Enter', 'Enter');
      await waitScreen('menu', 5000);
      await press('Tab', 'Tab');
      await press('Tab', 'Tab');
    } else await press('Tab', 'Tab');
    await press('ArrowRight', 'ArrowRight');
    await press('Enter', 'Enter');
    await waitScreen('result', 90000);
    console.log('time trial: finished, result shown');
    await capture(join(root, 'out', 'flow-trial.jpg'));
  } else if (argv.includes('--play')) {
    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${PORT}/index.html?seed=5` });
    await wait(2500);
    await key('Enter', 'Enter', 'keyDown');
    await key('Enter', 'Enter', 'keyUp');
    await key('KeyW', 'w', 'keyDown');
    for (let i = 0; i < 8; i++) {
      await wait(1000);
      const probe = await Promise.race([
        cdp.send('Runtime.evaluate', { expression: 'JSON.stringify(window.__ridgeline())', returnByValue: true }).then((r) => r.result.value),
        wait(5000).then(() => 'page busy (no answer in 5 s)'),
      ]);
      console.log(`t+${i + 1}s`, probe);
    }
    await key('KeyD', 'd', 'keyDown');
    await key('Space', ' ', 'keyDown');
    await wait(600);
    await key('Space', ' ', 'keyUp');
    await key('KeyD', 'd', 'keyUp');
    for (const [code, name] of [['KeyC', 'c'], ['KeyC', 'c'], ['KeyR', 'r'], ['Escape', 'Escape'], ['Escape', 'Escape'], ['KeyC', 'c']]) {
      await key(code, name, 'keyDown');
      await key(code, name, 'keyUp');
      await wait(300);
    }
    await key('ShiftLeft', 'Shift', 'keyDown');
    await wait(800);
    await key('ShiftLeft', 'Shift', 'keyUp');
    const state = await cdp.send('Runtime.evaluate', { expression: 'JSON.stringify(window.__ridgeline())', returnByValue: true });
    console.log('game state after driving:', state.result.value);
    const st = JSON.parse(state.result.value);
    if (st.phase !== 'racing' || !(st.speed > 10)) errors.push(`play test: the car is not racing (${state.result.value})`);
    mkdirSync(join(root, 'out'), { recursive: true });
    await capture(opt('--out') ?? join(root, 'out', 'play-check.jpg'));
  } else {
    let shots = JSON.parse(readFileSync(join(root, 'shots.json'), 'utf8'));
    if (opt('--only')) shots = shots.filter((s) => s.name === opt('--only'));
    if (opt('--query')) shots = [{ name: opt('--only') ?? 'probe.jpg', query: opt('--query') }];
    for (const s of shots) {
      await cdp.send('Runtime.evaluate', { expression: 'window.__shotReady = false' });
      await cdp.send('Page.navigate', { url: `http://127.0.0.1:${PORT}/index.html${s.query}` });
      await wait(400);
      await until(() => cdp.send('Runtime.evaluate', { expression: 'window.__shotReady === true', returnByValue: true }).then((r) => r.result.value), 120000, s.name);
      await wait(300);
      await capture(opt('--out') ?? join(root, 'screenshots', s.name));
    }
  }
  cdp.close();
} catch (err) {
  console.error(err.message);
  exitCode = 1;
} finally {
  chrome.kill();
  server.kill();
  await wait(300);
  rmSync(profile, { recursive: true, force: true });
}
if (errors.length > 0) {
  console.error(`console errors:\n  ${errors.join('\n  ')}`);
  exitCode = 1;
} else console.log('no console errors');
process.exit(exitCode);
