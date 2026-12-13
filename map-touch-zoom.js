// One-finger zoom on the main map: tap, then hold and drag on the second tap.
(() => {
  const container = map.getContainer();
  const noGesture = '.leaflet-control,.leaflet-popup,.leaflet-marker-icon,.map-road-legend,.location-panel,.kpmap-kp-ruler,.kp-pin-window,.kp-pin-backdrop,button,a,input,select,textarea';
  const tapTime = 280, tapRadius = 30, slop = 9, pixelsPerLevel = 85;
  const capture = {capture:true, passive:true};
  let first, lastTap, gesture, frame = 0;
  const same = (touch, point) => touch?.identifier === point?.id;
  const distance = (touch, point) => Math.hypot(touch.clientX - point.x, touch.clientY - point.y);
  const pointFor = touch => ({id:touch.identifier, x:touch.clientX, y:touch.clientY, time:performance.now()});

  function render() {
    frame = 0;
    const {zoom, anchor, offset} = gesture;
    if (zoom === map.getZoom()) return;
    const center = map.unproject(map.project(anchor, zoom).subtract(offset), zoom);
    map._move(map._limitCenter(center, zoom, map.options.maxBounds), zoom, {pinch:true, round:false});
  }

  function finish() {
    if (!gesture) return;
    if (frame) { cancelAnimationFrame(frame); render(); }
    const moved = gesture.moved;
    gesture = null;
    if (moved) map._moveEnd(true);
  }

  function start(event) {
    if (event.touches.length !== 1 || !map.touchZoom?.enabled() || event.target.closest?.(noGesture)) {
      finish(); first = lastTap = null; return;
    }
    const touch = event.touches[0];
    const point = pointFor(touch);
    if (lastTap && point.time - lastTap.time <= tapTime && distance(touch, lastTap) <= tapRadius && !map._animatingZoom) {
      gesture = point;
      // Leave the touch uncanceled here: a stationary second tap must still
      // produce the ordinary Leaflet double-tap click. Skip the pan handler.
      event.stopPropagation();
      first = lastTap = null;
      return;
    }
    lastTap = null;
    first = point;
  }

  function move(event) {
    const touch = event.touches[0];
    if (first && (!same(touch, first) || distance(touch, first) > slop)) first = null;
    if (!gesture || !same(touch, gesture) || event.touches.length !== 1) return;
    const delta = touch.clientY - gesture.y;
    if (!gesture.moved && distance(touch, gesture) <= slop) return;
    event.preventDefault();
    if (!gesture.moved) {
      if (Math.abs(delta) <= slop) return;
      window.dispatchEvent(new Event('kpmap-browse-map'));
      map._stop();
      const zoom = map.getZoom();
      const anchor = map.containerPointToLatLng(map.mouseEventToContainerPoint({clientX:gesture.x, clientY:gesture.y}));
      // A world-coordinate offset keeps the tapped point fixed even on a rotated map.
      gesture.offset = map.project(anchor, zoom).subtract(map.project(map.getCenter(), zoom));
      Object.assign(gesture, {anchor, startZoom:zoom, moved:true});
      map._moveStart(true, false);
    }
    const levels = Math.sign(delta) * Math.max(0, Math.abs(delta) - slop) / pixelsPerLevel;
    gesture.zoom = map._limitZoom(gesture.startZoom + levels);
    if (!frame) frame = requestAnimationFrame(render);
  }

  function end(event) {
    const touch = event.changedTouches[0];
    if (gesture && same(touch, gesture)) {
      if (gesture.moved && event.cancelable) event.preventDefault();
      finish();
    }
    if (first && same(touch, first)) {
      const now = performance.now();
      if (!event.touches.length && now - first.time <= tapTime && distance(touch, first) <= slop) {
        lastTap = {...first, time: now};
      }
      first = null;
    }
  }

  function cancel() { first = lastTap = null; finish(); }
  container.addEventListener('touchstart', start, capture);
  container.addEventListener('touchmove', move, {capture:true, passive:false});
  container.addEventListener('touchend', end, {capture:true, passive:false});
  container.addEventListener('touchcancel', cancel, capture);
  window.addEventListener('pagehide', cancel);
  map.on('unload', () => {
    if (frame) cancelAnimationFrame(frame);
    frame = 0; first = lastTap = gesture = null;
    container.removeEventListener('touchstart', start, true);
    container.removeEventListener('touchmove', move, true);
    container.removeEventListener('touchend', end, true);
    container.removeEventListener('touchcancel', cancel, true);
    window.removeEventListener('pagehide', cancel);
  });
})();
