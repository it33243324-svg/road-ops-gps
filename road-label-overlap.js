// Reveal only road strokes covered by map labels and incident icons.
(() => {
  const container = map.getContainer();
  const canvas = document.createElement('canvas');
  canvas.className = 'kpmap-road-label-overlap';
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, { position: 'absolute', inset: '0', width: '100%',
    height: '100%', zIndex: '900', pointerEvents: 'none' });
  container.appendChild(canvas);
  const buffer = document.createElement('canvas');
  const ctx = canvas.getContext('2d'), ink = buffer.getContext('2d');
  if (!ctx || !ink) { canvas.remove(); return; }
  const labelSelector = '.kplabel,.facility .fname,.facility .dot,.detail-label,' +
    '.traffic-event-marker,.traffic-interval-marker,.traffic-cluster-count,.traffic-map-new';
  let frame = 0, moving = false, inView = true, geometryDirty = true, inkDirty = true, projected = [];

  function projectRoads() {
    const colors = new Set(Object.values(D).map(route => route.color));
    // Conservative segment bounds retain crossings even when both endpoints
    // lie outside the screen. No simplification of the actual road geometry.
    const viewport = map.getBounds().pad(.2);
    const south = viewport.getSouth(), north = viewport.getNorth();
    const west = viewport.getWest(), east = viewport.getEast();
    projected = [];
    // Paint selected strokes last into an opaque buffer, avoiding double alpha
    // where the selected and ordinary road layers cover the same geometry.
    for (const group of [roads, sel]) group.eachLayer(line => {
      if (!line.getLatLngs || !colors.has(line.options.color)) return;
      // Leaflet maintains each polyline's full bounds. Reject whole distant
      // polylines before visiting their vertices, including on selected roads.
      // Intersections continue through the exact crossing test below.
      const bounds = line.getBounds?.();
      if (bounds && (!bounds.isValid() || !viewport.intersects(bounds))) return;
      function part(points) {
        if (!points.length) return;
        if (Array.isArray(points[0])) { points.forEach(part); return; }
        let run = [], previous = null;
        const flush = () => {
          if (run.length > 1) projected.push({color: line.options.color,
            weight: line.options.weight, points: run});
          run = []; previous = null;
        };
        for (let i = 1; i < points.length; i++) {
          const a = points[i - 1], b = points[i];
          if (Math.max(a.lat,b.lat) < south || Math.min(a.lat,b.lat) > north ||
              Math.max(a.lng,b.lng) < west || Math.min(a.lng,b.lng) > east) {
            if (previous) flush();
            continue;
          }
          if (previous !== a) run.push(map.latLngToContainerPoint(a));
          run.push(map.latLngToContainerPoint(b)); previous = b;
        }
        flush();
      }
      part(line.getLatLngs());
    });
    geometryDirty = false; inkDirty = true;
  }

  function draw() {
    frame = 0;
    if (moving || document.hidden || !inView) return;
    const size = map.getSize(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (!size.x || !size.y) return;
    const width = Math.round(size.x * dpr), height = Math.round(size.y * dpr);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = buffer.width = width; canvas.height = buffer.height = height;
      geometryDirty = true;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const bounds = container.getBoundingClientRect();
    // Account for CSS scaling of the map container as well as display density.
    const sx = bounds.width ? size.x / bounds.width : 1;
    const sy = bounds.height ? size.y / bounds.height : 1;
    const rectangles = Array.from(container.querySelectorAll(labelSelector))
      .map(element => element.getBoundingClientRect())
      .filter(rect => rect.width && rect.height && rect.right > bounds.left &&
        rect.left < bounds.right && rect.bottom > bounds.top && rect.top < bounds.bottom);
    if (!rectangles.length) return;
    if (geometryDirty) projectRoads();
    if (inkDirty) {
    ink.setTransform(1, 0, 0, 1, 0, 0);
    ink.clearRect(0, 0, width, height);
    ink.setTransform(dpr, 0, 0, dpr, 0, 0);
    ink.lineCap = ink.lineJoin = 'round';
    for (const line of projected) {
      ink.strokeStyle = line.color; ink.lineWidth = line.weight;
      ink.beginPath();
      line.points.forEach((point, index) => {
        if (index === 0) ink.moveTo(point.x, point.y);
        else ink.lineTo(point.x, point.y);
      });
      ink.stroke();
    }
      inkDirty = false;
    }
    ctx.save();
    ctx.beginPath();
    // One union clip and one composite keep transparency at exactly 70%,
    // including where several labels or road layers overlap one another.
    for (const rect of rectangles) ctx.rect((rect.left - bounds.left) * sx * dpr,
      (rect.top - bounds.top) * sy * dpr, rect.width * sx * dpr, rect.height * sy * dpr);
    ctx.clip(); ctx.globalAlpha = .3;
    ctx.drawImage(buffer, 0, 0);
    ctx.restore();
  }
  function schedule() { if (!frame && !moving && !document.hidden && inView) frame = requestAnimationFrame(draw); }
  function visibility() {
    if (document.hidden || !inView) { if (frame) cancelAnimationFrame(frame); frame = 0; }
    else schedule();
  }
  document.addEventListener?.('visibilitychange', visibility);
  const visibilityObserver = window.IntersectionObserver ? new window.IntersectionObserver(entries => {
    inView = entries[0]?.isIntersecting !== false; visibility();
  }, {rootMargin:'100px'}) : null;
  visibilityObserver?.observe(container);
  map.on('movestart zoomstart', () => { moving = true; canvas.hidden = true; });
  map.on('moveend zoomend resize rotate', () => {
    moving = false; canvas.hidden = false; geometryDirty = true; schedule();
  });
  for (const group of [roads, sel]) group.on('layeradd layerremove', () => {
    geometryDirty = true; schedule();
  });
  const hasLabel = node => node?.nodeType === 1 &&
    (node.matches(labelSelector) || node.querySelector(labelSelector));
  const observer = new MutationObserver(records => {
    // GPS arrows, accuracy circles and compass tags do not cover road labels.
    // Ignore their frequent transforms; map movement has its own invalidation.
    if (records.some(record => record.target !== canvas && (
      record.type === 'attributes' ? hasLabel(record.target) :
      [...record.addedNodes, ...record.removedNodes].some(hasLabel)
    ))) schedule();
  });
  observer.observe(container, { childList: true, subtree: true, attributes: true,
    attributeFilter: ['style', 'class'] });
  // Existing scripts apply zoom-dependent stroke widths in the same event turn.
  r.addEventListener('change', () => { geometryDirty = true; schedule(); });
  map.on('unload', () => {
    observer.disconnect(); visibilityObserver?.disconnect(); document.removeEventListener?.('visibilitychange', visibility); if (frame) cancelAnimationFrame(frame); canvas.remove();
  });
  schedule();
})();
