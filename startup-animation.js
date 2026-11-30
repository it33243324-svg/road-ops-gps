// Selected startup preview 7: draw the outlines, fill KPMAP, then dock to the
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
    overlay.dataset.effect = 'outline';
    overlay.style.setProperty('--startup-bg', background);
    overlay.style.setProperty('--startup-x', startX + 'px');
    overlay.style.setProperty('--startup-y', startY + 'px');
    overlay.style.setProperty('--startup-scale', String(scale));
    overlay.style.setProperty('--startup-target-x', rect.left + 'px');
    overlay.style.setProperty('--startup-target-y', rect.top + 'px');
    const path = 'M-30 285C165 285 215 270 312 270H830';
    overlay.innerHTML = '<div class="kpmap-startup-backdrop"></div>' +
      '<svg class="kpmap-startup-route" viewBox="0 0 800 420" preserveAspectRatio="none" fill="none" aria-hidden="true">' +
      '<path class="kpmap-startup-road" pathLength="1" d="' + path + '"/></svg>';
    const logo = document.createElement('div');
    logo.className = 'kpmap-startup-logo';
    logo.style.width = rect.width + 'px';
    logo.style.height = rect.height + 'px';
    logo.appendChild(source.cloneNode(true));
    const clonedBrand = logo.querySelector('.kpmap-brand');
    const originalWord = source.querySelector('span');
    const word = clonedBrand.querySelector('span');
    const wordStyle = getComputedStyle(originalWord);
    const wordRect = originalWord.getBoundingClientRect();
    const wordWidth = wordRect.width || Math.max(1, rect.width - 56);
    const wordHeight = wordRect.height || rect.height;
    const letters = document.createElement('i');
    letters.className = 'kpmap-startup-letters';
    letters.setAttribute('aria-hidden', 'true');
    Object.assign(letters.style, {
      left: (wordRect.width ? wordRect.left - rect.left : 56) + 'px',
      top: (wordRect.height ? wordRect.top - rect.top : 0) + 'px',
      width: wordWidth + 'px', height: wordHeight + 'px',
      fontFamily: wordStyle.fontFamily, fontSize: wordStyle.fontSize,
      fontWeight: wordStyle.fontWeight, lineHeight: wordStyle.lineHeight,
      letterSpacing: wordStyle.letterSpacing, fontStyle: 'normal'
    });
    const text = originalWord.firstChild;
    const backgroundWidth = wordWidth * (parseFloat(wordStyle.backgroundSize) / 100 || 2.5);
    const backgroundPosition = parseFloat(wordStyle.backgroundPosition) / 100 || 0;
    const gradientLeft = (wordWidth - backgroundWidth) * backgroundPosition;
    Array.from(word.textContent).forEach((letter, index, all) => {
      let left = wordWidth * index / all.length, width = wordWidth / all.length;
      if (text?.nodeType === 3 && typeof document.createRange === 'function') {
        const range = document.createRange();
        range.setStart(text, index); range.setEnd(text, index + 1);
        const box = range.getBoundingClientRect?.();
        if (box?.width) { left = box.left - wordRect.left; width = box.width; }
        range.detach?.();
      }
      const glyph = document.createElement('i');
      glyph.className = 'kpmap-startup-glyph';
      glyph.dataset.letter = letter; glyph.textContent = letter;
      glyph.style.setProperty('--letter', String(index));
      Object.assign(glyph.style, { left: left + 'px', width: width + 'px',
        backgroundImage: wordStyle.backgroundImage,
        backgroundPositionX: gradientLeft - left + 'px' });
      glyph.style.setProperty('--fill-width', backgroundWidth + 'px');
      letters.appendChild(glyph);
    });
    clonedBrand.appendChild(letters);
    const mark = clonedBrand.querySelector('svg');
    if (mark) {
      mark.innerHTML = '<path class="kpmap-startup-mark-edge" d="M11 5 5 43M37 5l6 38"/>' +
        '<path class="kpmap-startup-mark-center" d="M24 5v6m0 6v6m0 6v6m0 6v2"/>';
    }
    overlay.appendChild(logo);
    style = document.createElement('style');
    style.textContent = `
.kpmap-startup-source{visibility:hidden!important}
.kpmap-startup{position:fixed;inset:0;z-index:5000;pointer-events:none;overflow:hidden;isolation:isolate}
.kpmap-startup *{pointer-events:none!important}
.kpmap-startup-backdrop{position:absolute;inset:0;background:var(--startup-bg,#fff);animation:kpmap-startup-backdrop 2s both}
.kpmap-startup-route{position:absolute;inset:0;width:100%;height:100%;overflow:visible;stroke-linecap:round;animation:kpmap-startup-art 2s both}
.kpmap-startup-road{stroke:#f18a2d;stroke-width:3;stroke-dasharray:1;stroke-dashoffset:1;opacity:.5;animation:kpmap-startup-road .95s .15s both}
.kpmap-startup-logo{position:absolute;left:0;top:0;transform-origin:left top;animation:kpmap-startup-dock 2s cubic-bezier(.42,0,.18,1) both}
.kpmap-startup-logo>.kpmap-brand{position:relative;visibility:visible!important}
.kpmap-startup-logo .kpmap-brand>span{animation:kpmap-startup-word 2s both,kpmap-brand-shine 8s ease-in-out infinite alternate}
.kpmap-startup-letters{position:absolute;display:block;pointer-events:none;animation:kpmap-startup-letters 2s both}
.kpmap-startup-glyph{position:absolute;top:0;display:block;height:100%;font:inherit;letter-spacing:inherit;color:transparent;background-size:var(--fill-width) 100%;background-position-y:100%;background-repeat:no-repeat;background-clip:text;-webkit-background-clip:text;animation:kpmap-startup-fill 1.05s calc(var(--letter)*.025s) both}
.kpmap-startup-glyph::before{content:attr(data-letter);position:absolute;inset:0;font:inherit;letter-spacing:inherit;color:transparent;background:none;-webkit-text-stroke:1px #f18a2d;opacity:0;animation:kpmap-startup-outline .95s calc(var(--letter)*.04s) both}
.kpmap-startup-mark-edge{animation:kpmap-startup-mark .8s both}
.kpmap-startup-mark-center{animation:kpmap-startup-mark .65s .25s both}
@keyframes kpmap-startup-dock{0%,74%{transform:translate(var(--startup-x),var(--startup-y)) scale(var(--startup-scale))}100%{transform:translate(var(--startup-target-x),var(--startup-target-y)) scale(1)}}
@keyframes kpmap-startup-backdrop{0%,76%{opacity:1}100%{opacity:0}}
@keyframes kpmap-startup-art{0%,60%{opacity:1}74%,100%{opacity:0}}
@keyframes kpmap-startup-road{to{stroke-dashoffset:0}}
@keyframes kpmap-startup-outline{0%{opacity:0;clip-path:inset(0 100% 0 0)}30%,65%{opacity:.7;clip-path:inset(0)}100%{opacity:0;clip-path:inset(0)}}
@keyframes kpmap-startup-fill{0%,32%{background-size:var(--fill-width) 0}100%{background-size:var(--fill-width) 100%}}
@keyframes kpmap-startup-word{0%,57.5%{opacity:0}65%,100%{opacity:1}}
@keyframes kpmap-startup-letters{0%,58%{opacity:1}65%,100%{opacity:0}}
@keyframes kpmap-startup-mark{from{clip-path:inset(100% 0 0)}to{clip-path:inset(0)}}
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
