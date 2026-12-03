import test from 'node:test';
import assert from 'node:assert/strict';
import { initHeroMotion } from '../src/lib/hero-motion.mjs';

function eventTarget(properties = {}) {
  const handlers = new Map();
  return {
    ...properties,
    addEventListener(name, handler) { const list = handlers.get(name) || []; list.push(handler); handlers.set(name, list); },
    emit(name) { for (const handler of handlers.get(name) || []) handler(); }
  };
}
function page({ reduced = false, saveData = false } = {}) {
  const motion = eventTarget({ matches: reduced });
  const connection = eventTarget({ saveData });
  const toggle = eventTarget({ hidden: true, textContent: 'Pause animation' });
  const root = { dataset: { motionState: 'still' }, querySelector: () => toggle };
  const doc = eventTarget({ hidden: false, querySelector: () => root });
  let intersection;
  const win = eventTarget({
    navigator: { connection },
    matchMedia: () => motion,
    IntersectionObserver: class {
      constructor(callback) { intersection = callback; }
      observe() {}
    }
  });
  initHeroMotion({ window: win, document: doc });
  return { root, toggle, motion, connection, doc, win, visible: value => intersection([{ isIntersecting: value }]) };
}

test('reduced-motion and data-saving preferences retain a still gradient without a motion control', () => {
  for (const options of [{ reduced: true }, { saveData: true }]) {
    const p = page(options);
    assert.equal(p.root.dataset.motionState, 'still');
    assert.equal(p.toggle.hidden, true);
  }
});
test('manual pause persists through scrolling, hidden tabs and page restoration until resumed', () => {
  const p = page();
  assert.equal(p.root.dataset.motionState, 'playing');
  assert.equal(p.toggle.hidden, false);
  p.toggle.emit('click');
  assert.equal(p.toggle.textContent, 'Play animation');
  p.visible(false); p.visible(true);
  p.doc.hidden = true; p.doc.emit('visibilitychange');
  p.doc.hidden = false; p.doc.emit('visibilitychange');
  p.win.emit('pagehide'); p.win.emit('pageshow');
  assert.equal(p.root.dataset.motionState, 'paused');
  p.toggle.emit('click');
  assert.equal(p.root.dataset.motionState, 'playing');
  assert.equal(p.toggle.textContent, 'Pause animation');
});
test('off-screen, hidden tabs and page departure suspend motion and safely resume it', () => {
  const p = page();
  p.visible(false); assert.equal(p.root.dataset.motionState, 'paused');
  p.visible(true); assert.equal(p.root.dataset.motionState, 'playing');
  p.doc.hidden = true; p.doc.emit('visibilitychange'); assert.equal(p.root.dataset.motionState, 'paused');
  p.doc.hidden = false; p.doc.emit('visibilitychange'); assert.equal(p.root.dataset.motionState, 'playing');
  p.win.emit('pagehide'); assert.equal(p.root.dataset.motionState, 'paused');
  p.win.emit('pageshow'); assert.equal(p.root.dataset.motionState, 'playing');
});
test('changing motion or data-saving preferences updates the current animation immediately', () => {
  const p = page();
  p.motion.matches = true; p.motion.emit('change');
  assert.equal(p.root.dataset.motionState, 'still'); assert.equal(p.toggle.hidden, true);
  p.motion.matches = false; p.motion.emit('change');
  assert.equal(p.root.dataset.motionState, 'playing');
  p.connection.saveData = true; p.connection.emit('change');
  assert.equal(p.root.dataset.motionState, 'still');
  p.connection.saveData = false; p.connection.emit('change');
  assert.equal(p.root.dataset.motionState, 'playing');
});
