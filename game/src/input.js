// Mouse and keyboard, read into one frame's input: a press (click or Space), a hold, keys pressed this frame,
// the wheel, and the pointer in play-field coordinates.
import { VIEW_W, VIEW_H } from './config.js';

export function makeInput(canvas) {
  const state = { down: false, space: false, pressed: false, keys: new Set(), wheel: 0, x: 0, y: 0, clicked: null };
  const toField = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * VIEW_W, y: ((e.clientY - r.top) / r.height) * VIEW_H };
  };
  canvas.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    const p = toField(e);
    state.down = true;
    state.pressed = true;
    state.clicked = p;
  });
  window.addEventListener('mouseup', () => (state.down = false));
  canvas.addEventListener('mousemove', (e) => Object.assign(state, toField(e)));
  canvas.addEventListener('wheel', (e) => {
    state.wheel += Math.sign(e.deltaY);
    e.preventDefault();
  }, { passive: false });
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (e.code === 'Space') {
      state.space = true;
      state.pressed = true;
      e.preventDefault();
    }
    state.keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') state.space = false;
  });
  window.addEventListener('blur', () => {
    state.down = false;
    state.space = false;
  });

  return {
    /** Take this frame's input and clear the one-shot parts. */
    read() {
      const frame = {
        press: state.pressed,
        held: state.down || state.space,
        keys: new Set(state.keys),
        wheel: state.wheel,
        clicked: state.clicked,
        reelIn: state.keys.has('KeyR'),
      };
      state.pressed = false;
      state.keys.clear();
      state.wheel = 0;
      state.clicked = null;
      return frame;
    },
  };
}
