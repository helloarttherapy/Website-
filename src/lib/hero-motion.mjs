export function initHeroMotion({ window: win, document: doc }) {
  const root = doc.querySelector('[data-hero-motion]');
  const toggle = root?.querySelector('[data-hero-toggle]');
  if (!root || !toggle) return;

  const reducedMotion = win.matchMedia('(prefers-reduced-motion: reduce)');
  const connection = win.navigator.connection;
  let userPaused = false;
  let inView = true;
  let pageHidden = false;

  function update() {
    const useStill = reducedMotion.matches || connection?.saveData === true;
    const playing = !useStill && !userPaused && inView && !doc.hidden && !pageHidden;
    root.dataset.motionState = useStill ? 'still' : playing ? 'playing' : 'paused';
    toggle.textContent = userPaused ? 'Play animation' : 'Pause animation';
    toggle.hidden = useStill;
  }

  toggle.addEventListener('click', () => { userPaused = !userPaused; update(); });
  reducedMotion.addEventListener('change', update);
  connection?.addEventListener?.('change', update);
  doc.addEventListener('visibilitychange', update);
  win.addEventListener('pagehide', () => { pageHidden = true; update(); });
  win.addEventListener('pageshow', () => { pageHidden = false; update(); });
  if (win.IntersectionObserver) {
    new win.IntersectionObserver(entries => {
      inView = entries.some(entry => entry.isIntersecting);
      update();
    }, { threshold: 0 }).observe(root);
  }
  update();
}
