// Selected startup preview 3: trace the road, reveal KPMAP, then dock to the
// existing header. GPS/map/feed initialization runs independently underneath.
(() => {
  if (window.KPMAPStartupAnimation) return;
  const duration = 2000;
  const cover = window.KPMAPStartupCover;
  let active = false, overlay = null, style = null, source = null, timer = 0;
  const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const events = ['pointerdown', 'touchstart', 'keydown', 'wheel', 'resize', 'pagehide'];
  const options = { capture: true, passive: true };
  function finish() {
    active = false;
    clearTimeout(timer);
    source?.classList.remove('kpmap-startup-source');
    overlay?.remove(); style?.remove();
    cover?.cancel();
    for (const name of events) window.removeEventListener(name, finish, options);
    document.removeEventListener('visibilitychange', visibility);
    motion?.removeEventListener?.('change', reducedMotion);
  }
  function visibility() { if (document.hidden) finish(); }
  function reducedMotion(event) { if (event.matches) finish(); }
  window.KPMAPStartupAnimation = { duration, getState: () => ({ active }) };
  if (document.hidden || motion?.matches || cover?.getState().canceled) { finish(); return; }
  try {
    source = document.querySelector('.kpmap-brand-header .kpmap-brand');
    if (!source) { finish(); return; }
    const rect = source.getBoundingClientRect();
    if (!rect.width || !rect.height) { finish(); return; }
    const width = Math.min(window.innerWidth <= 600 ? window.innerWidth * .9 : window.innerWidth * .72, window.innerWidth - 32, 560);
    const scale = Math.min((window.innerWidth - 32) / rect.width, width / rect.width);
    const startX = Math.max(16, (window.innerWidth - rect.width * scale) / 2);
    const startY = Math.max(16, (window.innerHeight - rect.height * scale) / 2);
    const background = getComputedStyle(document.body).backgroundColor;
    overlay = document.createElement('div');
    overlay.className = 'kpmap-startup';
    overlay.setAttribute('aria-hidden', 'true');
    overlay.dataset.duration = String(duration);
    overlay.style.setProperty('--startup-bg', background);
    overlay.style.setProperty('--startup-x', startX + 'px');
    overlay.style.setProperty('--startup-y', startY + 'px');
    overlay.style.setProperty('--startup-scale', String(scale));
    overlay.style.setProperty('--startup-target-x', rect.left + 'px');
    overlay.style.setProperty('--startup-target-y', rect.top + 'px');
    const path = 'M-20 95C90 95 95 12 190 12S310 88 390 65 480 18 620 18';
    overlay.innerHTML = '<div class="kpmap-startup-backdrop"></div>' +
      '<svg class="kpmap-startup-route" viewBox="0 0 600 110" preserveAspectRatio="none" fill="none" aria-hidden="true">' +
      '<path class="kpmap-startup-road" pathLength="1" d="' + path + '"/>' +
      '<path class="kpmap-startup-light" pathLength="1" d="' + path + '"/></svg>';
    const logo = document.createElement('div');
    logo.className = 'kpmap-startup-logo';
    logo.style.width = rect.width + 'px';
    logo.style.height = rect.height + 'px';
    logo.appendChild(source.cloneNode(true));
    overlay.appendChild(logo);
    style = document.createElement('style');
    style.textContent = `
.kpmap-startup-source{visibility:hidden!important}
.kpmap-startup{position:fixed;inset:0;z-index:5000;pointer-events:none;overflow:hidden;isolation:isolate}
.kpmap-startup *{pointer-events:none!important}
.kpmap-startup-backdrop{position:absolute;inset:0;background:var(--startup-bg,#fff);animation:kpmap-startup-backdrop 2s both}
.kpmap-startup-route{position:absolute;left:0;top:calc(50% - 15px);width:100%;height:clamp(120px,32vh,250px);overflow:visible;stroke-linecap:round;animation:kpmap-startup-art 2s both}
.kpmap-startup-road{stroke:#f18a2d;stroke-width:3;stroke-dasharray:1;stroke-dashoffset:1;opacity:.45;animation:kpmap-startup-trace 1.1s ease-in-out both}
.kpmap-startup-light{stroke:#e64769;stroke-width:6;stroke-dasharray:.06 .94;stroke-dashoffset:1;filter:drop-shadow(0 0 5px #f18a2d73);animation:kpmap-startup-travel 1.1s ease-in-out both}
.kpmap-startup-logo{position:absolute;left:0;top:0;transform-origin:left top;animation:kpmap-startup-dock 2s cubic-bezier(.42,0,.18,1) both}
.kpmap-startup-logo>.kpmap-brand{visibility:visible!important}
.kpmap-startup-logo .kpmap-brand>span{animation:kpmap-startup-word .6s .48s both,kpmap-brand-shine 8s ease-in-out infinite alternate}
.kpmap-startup-logo .kpmap-brand>svg{animation:kpmap-startup-mark .5s .35s both}
@keyframes kpmap-startup-dock{0%,73%{transform:translate(var(--startup-x),var(--startup-y)) scale(var(--startup-scale))}100%{transform:translate(var(--startup-target-x),var(--startup-target-y)) scale(1)}}
@keyframes kpmap-startup-backdrop{0%,74%{opacity:1}100%{opacity:0}}
@keyframes kpmap-startup-art{0%,61%{opacity:1}73%,100%{opacity:0}}
@keyframes kpmap-startup-trace{to{stroke-dashoffset:0}}
@keyframes kpmap-startup-travel{0%{stroke-dashoffset:1;opacity:0}14%{opacity:1}100%{stroke-dashoffset:0;opacity:0}}
@keyframes kpmap-startup-word{from{clip-path:inset(0 100% 0 0);transform:translateX(-8px)}to{clip-path:inset(0);transform:translateX(0)}}
@keyframes kpmap-startup-mark{from{opacity:0;transform:translateY(7px)}to{opacity:1;transform:translateY(0)}}
@media(max-width:600px){.kpmap-startup-route{height:160px}}
@media(prefers-reduced-motion:reduce){.kpmap-startup{display:none}.kpmap-startup-source{visibility:visible!important}}
`;
    document.head.appendChild(style);
    // Hide only after every element and cleanup path is ready. The header's
    // dimensions and the page layout remain unchanged during the entrance.
    source.classList.add('kpmap-startup-source');
    document.body.appendChild(overlay);
    // The entrance reveal and the normal gradient use separate properties.
    // Match the original phase so docking never snaps to another logo color.
    const originalGradient = source.querySelector('span')?.getAnimations?.().find(animation => animation.animationName === 'kpmap-brand-shine');
    const clonedGradient = logo.querySelector('span')?.getAnimations?.().find(animation => animation.animationName === 'kpmap-brand-shine');
    if (originalGradient && clonedGradient && Number.isFinite(originalGradient.currentTime)) {
      clonedGradient.currentTime = originalGradient.currentTime;
      if (originalGradient.playState === 'paused') clonedGradient.pause();
    }
    active = true;
    // The opaque animation backdrop is already in the DOM. Releasing the
    // early cover now exposes the animation, never an intermediate app frame.
    cover?.handoff();
    overlay.addEventListener('animationend', event => {
      if (event.target === logo && event.animationName === 'kpmap-startup-dock') finish();
    });
    for (const name of events) window.addEventListener(name, finish, options);
    document.addEventListener('visibilitychange', visibility);
    motion?.addEventListener?.('change', reducedMotion);
    // Browser animation events can be suppressed in background tabs. Always
    // release the original logo even if the animation is canceled or unavailable.
    timer = setTimeout(finish, duration + 150);
  } catch (_) { finish(); }
})();
