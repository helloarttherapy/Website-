import test from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate as tick } from 'node:timers/promises';
import { initHeroVideo } from '../src/lib/hero-video.mjs';

function eventTarget(properties = {}) {
  const handlers = new Map();
  return {
    ...properties,
    addEventListener(name, handler) { const list = handlers.get(name) || []; list.push(handler); handlers.set(name, list); },
    emit(name) { for (const handler of handlers.get(name) || []) handler(); }
  };
}
function page({ reduced = false, saveData = false, mobile = false, rejectPlay = false } = {}) {
  const motion = eventTarget({ matches: reduced });
  const connection = eventTarget({ saveData });
  const toggle = eventTarget({ hidden: true, textContent: 'Pause video' });
  const video = eventTarget({
    dataset: { desktopSrc: '/videos/desktop.mp4', mobileSrc: '/videos/mobile.mp4' },
    paused: true, src: '', muted: false, plays: 0, rejectPlay,
    async play() { this.plays++; if (this.rejectPlay) throw new Error('Autoplay blocked'); this.paused = false; },
    pause() { this.paused = true; this.emit('pause'); }
  });
  const root = {
    dataset: { videoState: 'still' },
    querySelector: selector => selector === 'video' ? video : toggle
  };
  const doc = eventTarget({ hidden: false, querySelector: () => root });
  let intersection;
  const win = eventTarget({
    navigator: { connection },
    matchMedia: query => query.includes('reduced-motion') ? motion : { matches: mobile },
    IntersectionObserver: class {
      constructor(callback) { intersection = callback; }
      observe() {}
    }
  });
  initHeroVideo({ window: win, document: doc });
  return { root, video, toggle, motion, connection, doc, win, visible: value => intersection([{ isIntersecting: value }]) };
}

test('reduced motion and data saving load no video and retain the still-image state', async () => {
  for (const options of [{ reduced: true }, { saveData: true }]) {
    const p = page(options); await tick();
    assert.equal(p.video.src, ''); assert.equal(p.video.plays, 0);
    assert.equal(p.root.dataset.videoState, 'still'); assert.equal(p.toggle.hidden, true);
  }
});
test('mobile visitors receive the smaller source, with muted playback and an accurate pause control', async () => {
  for (const mobile of [true, false]) {
    const p = page({ mobile }); await tick();
    assert.equal(p.video.src, mobile ? '/videos/mobile.mp4' : '/videos/desktop.mp4');
    assert.equal(p.video.muted, true); assert.equal(p.root.dataset.videoState, 'playing');
    assert.equal(p.toggle.textContent, 'Pause video'); assert.equal(p.toggle.hidden, false);
  }
});
test('a manual pause stays paused across scrolling and tab visibility changes until explicitly resumed', async () => {
  const p = page(); await tick(); p.toggle.emit('click'); await tick();
  assert.equal(p.video.paused, true); assert.equal(p.toggle.textContent, 'Play video');
  const plays = p.video.plays;
  p.visible(false); p.visible(true); p.doc.hidden = true; p.doc.emit('visibilitychange');
  p.doc.hidden = false; p.doc.emit('visibilitychange'); await tick();
  assert.equal(p.video.plays, plays); assert.equal(p.root.dataset.videoState, 'paused');
  p.toggle.emit('click'); await tick();
  assert.equal(p.root.dataset.videoState, 'playing'); assert.equal(p.video.plays, plays + 1);
});
test('scrolling away and hiding the page pause playback without preventing automatic resumption', async () => {
  const p = page(); await tick();
  p.visible(false); await tick(); assert.equal(p.video.paused, true);
  p.visible(true); await tick(); assert.equal(p.video.paused, false);
  p.doc.hidden = true; p.doc.emit('visibilitychange'); await tick(); assert.equal(p.video.paused, true);
  p.doc.hidden = false; p.doc.emit('visibilitychange'); await tick(); assert.equal(p.video.paused, false);
});
test('blocked autoplay keeps the still image and offers a working manual play action', async () => {
  const p = page({ rejectPlay: true }); await tick();
  assert.equal(p.root.dataset.videoState, 'still'); assert.equal(p.toggle.textContent, 'Play video'); assert.equal(p.toggle.hidden, false);
  p.video.rejectPlay = false; p.toggle.emit('click'); await tick();
  assert.equal(p.root.dataset.videoState, 'playing');
});
test('a changed motion preference or media failure returns to the still composition', async () => {
  const p = page(); await tick();
  p.motion.matches = true; p.motion.emit('change'); await tick();
  assert.equal(p.video.paused, true); assert.equal(p.root.dataset.videoState, 'still'); assert.equal(p.toggle.hidden, true);
  p.motion.matches = false; p.motion.emit('change'); await tick();
  assert.equal(p.root.dataset.videoState, 'playing');
  p.video.emit('error'); await tick();
  assert.equal(p.root.dataset.videoState, 'still'); assert.equal(p.toggle.hidden, true);
});
