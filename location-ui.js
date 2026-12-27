(() => {
  let activeWatch = null;
  let disposed = false;
  let latest = null;
  let previousSample = null;
  let lastMotionHeading = null;
  let lastHeadingSource = null;
  let headingTimestamp = null;
  let vehicleSince = null;
  let directionStatus = 'unavailable';
  let pendingCenter = 'initial';
  let locationMarker = null;
  let accuracyCircle = null;

  const MIN_VEHICLE_SPEED = 40 / 3.6;
  const MIN_TRACK_SPEED = MIN_VEHICLE_SPEED;
  const VEHICLE_CONFIRM_MS = 30000;
  const MAX_FIX_AGE_MS = 30000;
  const MAX_HEADING_AGE_MS = 60000;

  const finite = value => Number.isFinite(value);
  const rad = value => value * Math.PI / 180;
  const distanceMeters = (a, b) => {
    const dLat = rad(b[0] - a[0]), dLng = rad(b[1] - a[1]);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLng / 2) ** 2;
    return 12742000 * Math.asin(Math.sqrt(h));
  };
  const bearing = (a, b) => (Math.atan2(
    Math.sin(rad(b[1] - a[1])) * Math.cos(rad(b[0])),
    Math.cos(rad(a[0])) * Math.sin(rad(b[0])) - Math.sin(rad(a[0])) * Math.cos(rad(b[0])) * Math.cos(rad(b[1] - a[1]))
  ) * 180 / Math.PI + 360) % 360;

  function clearHeading() {
    lastMotionHeading = lastHeadingSource = headingTimestamp = null;
  }

  function centerOnFix() {
    // Leaflet reapplies its target center at the end of an animated zoom.
    // Wait for it to finish so a fast first fix or recenter isn't undone.
    if (!pendingCenter || !latest || map._animatingZoom || Date.now() - latest.timestamp > MAX_FIX_AGE_MS) return;
    const mode = pendingCenter;
    pendingCenter = null;
    // The ruler may still resize the map during startup, which would shift
    // the endpoint of Leaflet's animated pan. Animate only explicit requests.
    if (mode === 'initial') setDefaultView(latest.point, { animate: false });
    else map.stop().panTo(latest.point, { animate: true, duration: .9, easeLinearity: .25 });
  }

  function showPosition(incoming) {
    // An outage resets motion tracking, but an older queued fix from the same
    // watch still must not replace the last position accepted before it.
    if (activeWatch.hadError && incoming?.timestamp < activeWatch.updatedAt) return;
    const position = KPMAPLocationQuality.chooseFix(incoming, previousSample);
    if (!position) return;
    activeWatch.hadError = false;
    activeWatch.updatedAt = position.timestamp;
    // Match heading-up's freshness limit. A short stop retains the last
    // confirmed vehicle heading, but walking cannot renew it indefinitely.
    if (headingTimestamp !== null && Date.now() - headingTimestamp > MAX_HEADING_AGE_MS) clearHeading();
    const { latitude, longitude, accuracy, heading, speed } = position.coords;
    const point = [latitude, longitude];
    let vehicleCandidate = false;
    let candidateHeading = null;
    let candidateSource = null;
    if (finite(accuracy) && accuracy <= 35 && finite(speed) && speed >= MIN_VEHICLE_SPEED &&
        finite(heading) && heading >= 0 && heading < 360) {
      vehicleCandidate = true; candidateHeading = heading; candidateSource = 'vehicle-gps';
    }
    if (previousSample) {
      const elapsed = (position.timestamp - previousSample.time) / 1000;
      const goodAccuracy = finite(accuracy) && accuracy <= 35;
      const moved = distanceMeters(previousSample.point, point);
      const gpsSpeedConfirmsVehicle = goodAccuracy && finite(speed) && speed >= MIN_VEHICLE_SPEED;

      if (gpsSpeedConfirmsVehicle) {
        vehicleCandidate = true;
        if (finite(heading) && heading >= 0 && heading < 360) {
          candidateHeading = heading;
          candidateSource = 'vehicle-gps';
        } else if (previousSample.accuracy <= 35 && elapsed >= 1 && elapsed <= 10 && moved >= Math.max(5, accuracy * .5)) {
          candidateHeading = bearing(previousSample.point, point);
          candidateSource = 'vehicle-track';
        }
      } else if (!finite(speed) && goodAccuracy && accuracy <= 25 && previousSample.accuracy <= 25 && elapsed >= 1 && elapsed <= 10 &&
                 moved / elapsed >= MIN_TRACK_SPEED && moved <= elapsed * 45) {
        // Some devices omit coords.speed; infer vehicle movement only from
        // sustained, accurate GPS fixes at highway-like speeds.
        vehicleCandidate = true;
        candidateHeading = bearing(previousSample.point, point);
        candidateSource = 'vehicle-track';
      }
    }

    const continuous = previousSample && position.timestamp - previousSample.time <= 10000;
    if (vehicleCandidate && finite(candidateHeading)) {
      if (vehicleSince === null || !continuous) vehicleSince = position.timestamp;
      directionStatus = 'judging';
      if (position.timestamp - vehicleSince >= VEHICLE_CONFIRM_MS) {
        lastMotionHeading = candidateHeading;
        headingTimestamp = position.timestamp;
        lastHeadingSource = candidateSource;
        directionStatus = 'ready';
      }
    } else {
      vehicleSince = null;
      directionStatus = finite(lastMotionHeading) ? 'ready' : 'unavailable';
    }
    previousSample = { point, time: position.timestamp, accuracy };
    latest = { point, accuracy, speed, heading: lastMotionHeading, headingSource: lastHeadingSource, timestamp: position.timestamp, headingTimestamp, directionStatus };

    if (!map.getPane('locationPane')) {
      map.createPane('locationPane');
      map.getPane('locationPane').style.zIndex = '700';
      map.getPane('markerPane').parentElement.appendChild(map.getPane('locationPane'));
    }
    const arrow = finite(lastMotionHeading) ? lastMotionHeading : 0;
    if (!locationMarker) {
    const icon = L.divIcon({
      className: '', iconSize: [52, 52], iconAnchor: [26, 26],
      html: '<div style="width:52px;height:52px;position:relative;"><span class="location-wave"></span><span class="location-wave second"></span></div><div class="location-direction-arrow" style="width:52px;height:52px;position:absolute;left:0;top:0;filter:drop-shadow(0 2px 4px #00101888);transform:rotate(' + arrow + 'deg)"><div style="position:absolute;left:20px;top:0;width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-bottom:20px solid #ff304f"></div><div style="position:absolute;left:10px;top:10px;width:32px;height:32px;box-sizing:border-box;border-radius:50%;background:#ff304f;border:4px solid white;box-shadow:0 0 0 2px #ff304f55"></div></div>'
    });
    locationMarker = L.marker(point, { icon, pane: 'locationPane', zIndexOffset: 10000, rotateWithView: true, interactive: false }).addTo(here);
    } else {
      if (!locationMarker.getLatLng().equals(point)) locationMarker.setLatLng(point);
      const arrowElement = locationMarker.getElement()?.querySelector('.location-direction-arrow');
      const rotation = 'rotate(' + arrow + 'deg)';
      if (arrowElement && arrowElement.style.transform !== rotation) arrowElement.style.transform = rotation;
    }
    if (!accuracyCircle) accuracyCircle = L.circle(point, { radius: accuracy, color: '#ff304f', weight: 1, fillColor: '#ff304f', fillOpacity: .06, interactive: false }).addTo(here);
    else {
      if (!accuracyCircle.getLatLng().equals(point)) accuracyCircle.setLatLng(point);
      if (accuracyCircle.getRadius() !== accuracy) accuracyCircle.setRadius(accuracy);
    }

    centerOnFix();
    const headingSource = finite(lastMotionHeading) ? lastHeadingSource : null;
    window.dispatchEvent(new CustomEvent('kpmap-location', { detail: {
      lat: latitude, lng: longitude, heading: lastMotionHeading, headingSource,
      speed, accuracy, timestamp: position.timestamp, headingTimestamp, directionStatus
    }}));
    if (loc.disabled) loc.disabled = false;
    if (loc.textContent !== '現在地') loc.textContent = '現在地';
    // labels() used to immediately overwrite the GPS message with the KP
    // summary. Retain that summary without rebuilding all labels on each fix.
    if (msg.textContent !== kpSummary) msg.textContent = kpSummary;
    scheduleVisibleLabels();
  }

  function clearPosition(message) {
    latest = previousSample = vehicleSince = null;
    clearHeading();
    directionStatus = 'unavailable';
    if (locationMarker) here.removeLayer(locationMarker);
    if (accuracyCircle) here.removeLayer(accuracyCircle);
    locationMarker = accuracyCircle = null;
    window.dispatchEvent(new CustomEvent('kpmap-location-error', { detail: { message } }));
  }

  function stopWatch() {
    const watch = activeWatch;
    activeWatch = null;
    if (watch?.id != null) navigator.geolocation?.clearWatch(watch.id);
  }

  function onError(error) {
    // TIMEOUT/POSITION_UNAVAILABLE do not cancel a browser watch. Keep it so
    // the next successful fix can recover without requiring another tap.
    if (error.code === 1) {
      stopWatch();
      pendingCenter = null;
    } else if (activeWatch) {
      // Browsers can report the same outage several times in a row.
      if (activeWatch.hadError) return;
      activeWatch.hadError = true;
    }
    loc.disabled = false;
    loc.textContent = '現在地';
    const message = error.code === 1 ? '位置情報の使用が許可されていません' : '現在地を取得できません';
    msg.textContent = message;
    clearPosition(message);
  }

  function requestLocation(recenter = false) {
    if (disposed) return;
    if (!navigator.geolocation) {
      onError({ code: 2 });
      return;
    }
    const now = Date.now();
    const stale = activeWatch && now - activeWatch.updatedAt > MAX_FIX_AGE_MS;
    if (stale && latest) clearPosition('現在地を取得中です…');
    if (recenter) {
      pendingCenter = 'recenter';
      if (latest) return centerOnFix();
    }
    // Repeated taps or brief tab switches must not restart a fresh request.
    if (activeWatch && !stale && !(recenter && activeWatch.hadError)) return;
    stopWatch();
    if (recenter) msg.textContent = '現在地を取得中です…';
    loc.disabled = true;
    loc.textContent = '取得中…';
    // A cleared watch can still have queued callbacks. Only the current
    // registration may update the map or report a permission failure.
    const watch = { updatedAt: now, hadError: false };
    activeWatch = watch;
    watch.id = navigator.geolocation.watchPosition(
      position => { if (activeWatch === watch) showPosition(position); },
      error => { if (activeWatch === watch) onError(error); },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 }
    );
  }

  function cancelPendingCenter() {
    pendingCenter = null;
  }
  window.KPMAPLocation = { request: requestLocation, getLatest: () => latest, cancelPendingCenter };
  function resumeWatch() {
    // Resuming a suspended page may leave an old watch registered but silent.
    // Permission-denied watches are null and are never retried automatically.
    if (!document.hidden && activeWatch) requestLocation(false);
  }
  document.addEventListener('visibilitychange', resumeWatch);
  map.on('zoomend', centerOnFix);
  map.on('unload', () => {
    disposed = true;
    stopWatch();
    latest = previousSample = null;
    map.off('zoomend', centerOnFix);
    document.removeEventListener('visibilitychange', resumeWatch);
  });
  loc.onclick = () => requestLocation(true);
  const recenterControl = L.control({ position: 'topleft' });
  recenterControl.onAdd = () => {
    const button = L.DomUtil.create('button', 'map-recenter');
    button.type = 'button';
    button.title = '現在地に戻る';
    button.setAttribute('aria-label', '現在地に戻る');
    button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v3m0 14v3M2 12h3m14 0h3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg>';
    L.DomEvent.disableClickPropagation(button);
    L.DomEvent.disableScrollPropagation(button);
    button.onclick = () => requestLocation(true);
    return button;
  };
  recenterControl.addTo(map);
  requestLocation(false);
})();

