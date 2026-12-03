// Keyboard input: held keys become driving controls (W/S or arrows, A/D or arrows, Space for
// the handbrake, Shift for boost) and one-shot presses (C camera, R reset, Esc pause, Enter)
// are queued for the game to read once.

const HELD = new Set(['KeyW', 'KeyS', 'KeyA', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'ShiftLeft', 'ShiftRight']);

export function createInput(target = window) {
  const down = new Set();
  const presses = [];
  target.addEventListener('keydown', (e) => {
    if (HELD.has(e.code) || e.code === 'Tab' || e.code === 'Enter') e.preventDefault();
    if (!e.repeat) presses.push(e.code);
    down.add(e.code);
  });
  target.addEventListener('keyup', (e) => down.delete(e.code));
  window.addEventListener('blur', () => down.clear());

  function controls() {
    const left = down.has('KeyA') || down.has('ArrowLeft');
    const right = down.has('KeyD') || down.has('ArrowRight');
    return {
      throttle: down.has('KeyW') || down.has('ArrowUp') ? 1 : 0,
      brake: down.has('KeyS') || down.has('ArrowDown') ? 1 : 0,
      steer: (left ? 1 : 0) - (right ? 1 : 0),
      handbrake: down.has('Space'),
      boost: down.has('ShiftLeft') || down.has('ShiftRight'),
      reset: false,
    };
  }
  /** One-shot key presses since the last call. */
  function takePresses() {
    return presses.splice(0, presses.length);
  }
  return { controls, takePresses };
}
