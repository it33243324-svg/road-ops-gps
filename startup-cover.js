// Inline in HEAD: cover the first body paint before any app scripts download.
// The opening animation must take over before releasing this cover.
(() => {
  if (window.KPMAPStartupCover) return;
  const root = document.documentElement;
  const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const events = ['pointerdown', 'touchstart', 'keydown', 'wheel', 'resize', 'pagehide'];
  const options = { capture: true, passive: true };
  let active = false, canceled = false, timer = 0;
  function release() {
    active = false;
    root.classList.remove('kpmap-startup-pending');
    clearTimeout(timer);
    for (const name of events) window.removeEventListener(name, cancel, options);
    document.removeEventListener('visibilitychange', visibility);
    motion?.removeEventListener?.('change', reducedMotion);
  }
  function cancel() { canceled = true; release(); }
  function visibility() { if (document.hidden) cancel(); }
  function reducedMotion(event) { if (event.matches) cancel(); }
  window.KPMAPStartupCover = {
    getState: () => ({ active, canceled }),
    handoff: release,
    cancel
  };
  if (document.hidden || motion?.matches) { canceled = true; return; }
  root.classList.add('kpmap-startup-pending');
  active = true;
  for (const name of events) window.addEventListener(name, cancel, options);
  document.addEventListener('visibilitychange', visibility);
  motion?.addEventListener?.('change', reducedMotion);
  // If the animation script fails or arrives too late, show the usable site
  // and never start a second cover over a page the user is already viewing.
  timer = setTimeout(cancel, 6000);
})();
