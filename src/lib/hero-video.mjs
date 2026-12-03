export function initHeroVideo({ window: win, document: doc }) {
  const root = doc.querySelector('[data-hero-video]');
  const video = root?.querySelector('video');
  const toggle = root?.querySelector('[data-hero-toggle]');
  if (!root || !video || !toggle) return;

  const reducedMotion = win.matchMedia('(prefers-reduced-motion: reduce)');
  const smallScreen = win.matchMedia('(max-width: 600px)');
  const connection = win.navigator.connection;
  let userPaused = false;
  let inView = true;
  let loaded = false;
  let failed = false;
  let attempt = 0;

  const useStill = () => reducedMotion.matches || connection?.saveData === true;
  const mayPlay = () => !useStill() && !userPaused && inView && !doc.hidden && !failed;
  function render(state, showControl) {
    root.dataset.videoState = state;
    toggle.textContent = state === 'playing' ? 'Pause video' : 'Play video';
    toggle.hidden = !showControl;
  }

  async function update() {
    const currentAttempt = ++attempt;
    if (useStill() || failed) {
      video.pause();
      render('still', false);
      return;
    }
    if (!mayPlay()) {
      video.pause();
      render(loaded ? 'paused' : 'still', loaded);
      return;
    }
    if (!loaded) {
      const src = smallScreen.matches ? video.dataset.mobileSrc : video.dataset.desktopSrc;
      if (!src) return;
      video.src = src;
      loaded = true;
    }
    video.muted = true;
    try {
      await video.play();
      if (currentAttempt !== attempt) return;
      if (!mayPlay()) { video.pause(); return; }
      render('playing', true);
    } catch {
      if (currentAttempt === attempt) render('still', true);
    }
  }

  toggle.addEventListener('click', () => {
    userPaused = !video.paused;
    void update();
  });
  video.addEventListener('pause', () => {
    if (!useStill() && !failed && loaded) render('paused', true);
  });
  video.addEventListener('error', () => {
    failed = true;
    ++attempt;
    render('still', false);
  });
  reducedMotion.addEventListener('change', update);
  connection?.addEventListener?.('change', update);
  doc.addEventListener('visibilitychange', update);
  win.addEventListener('pagehide', () => { ++attempt; video.pause(); });
  win.addEventListener('pageshow', update);
  if (win.IntersectionObserver) {
    new win.IntersectionObserver(entries => {
      inView = entries.some(entry => entry.isIntersecting);
      void update();
    }, { threshold: 0 }).observe(root);
  }
  void update();
}
