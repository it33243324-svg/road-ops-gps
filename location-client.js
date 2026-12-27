(() => {
  const roadEl = document.getElementById('locationRoad');
  const directionEl = document.getElementById('locationDirection');
  const kpEl = document.getElementById('locationKp');
  const statusEl = document.getElementById('locationStatus');
  const noteEl = document.getElementById('locationNote');
  const routesData = typeof D !== 'undefined' ? D : {};
  const panel = document.getElementById('locationPanel');
  map.getContainer().appendChild(panel);
  L.DomEvent.disableClickPropagation(panel);
  L.DomEvent.disableScrollPropagation(panel);
  // Keep publishing every fix. Replacing identical text wakes observers on
  // the compact ruler and nearest-KP panel even when the car hasn't moved.
  function setText(el,value) {
    if (el.textContent !== value) el.textContent = value;
  }
  function showLocation(road,kp,status,note,ready=false) {
    setText(roadEl,road);
    setText(kpEl,kp);
    setText(statusEl,status);
    setText(noteEl,note);
    statusEl.classList.toggle('ready',ready);
  }
  function showDirection(text, placeholder = '--') {
    const known = text === '上り' || text === '下り';
    setText(directionEl,known ? text : placeholder);
    directionEl.classList.toggle('is-known', known);
  }
  showDirection(null, 'ーー');
  const routeKeys = ['sanyo', 'chugoku', 'hiroshima', 'hiroshima_iwakuni'];
  const directionRules = { sanyo: 'down', chugoku: 'down', hiroshima: 'down', hiroshima_iwakuni: 'down' };
  const roadSelect = document.getElementById('r');
  let lastSelected;

  function distanceKm(a, b) {
    const rad = n => n * Math.PI / 180;
    const dLat = rad(b[0] - a[0]), dLng = rad(b[1] - a[1]);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLng / 2) ** 2;
    return 12742 * Math.asin(Math.sqrt(h));
  }

  const nearestOnRoute = KPMAPSpatial.nearestOnRoute;
  const nearestKp = KPMAPSpatial.nearestKp;

  function bearing(a, b) {
    const rad = n => n * Math.PI / 180;
    return (Math.atan2(
      Math.sin(rad(b[1] - a[1])) * Math.cos(rad(b[0])),
      Math.cos(rad(a[0])) * Math.sin(rad(b[0])) - Math.sin(rad(a[0])) * Math.cos(rad(b[0])) * Math.cos(rad(b[1] - a[1]))
    ) * 180 / Math.PI + 360) % 360;
  }

  function increasingKpBearing(route, point, nearest) {
    const marks = KPMAPSpatial.sortedMarks(route);
    if (marks.length < 2) return null;
    const nearestIndex = (nearest || nearestKp(route, point))?.index;
    if (!Number.isInteger(nearestIndex)) return null;
    const lower = marks[Math.max(0, nearestIndex - 1)];
    const upper = marks[Math.min(marks.length - 1, nearestIndex + 1)];
    return lower === upper ? null : bearing([lower[1], lower[2]], [upper[1], upper[2]]);
  }

  function getTravelDirection(routeKey, route, point, heading, detailHeadingSource, nearest) {
    if (!Number.isFinite(heading)) return { text: '取得できません', note: '40km/h以上で30秒以上の走行をGPSで確認すると判定します。歩行中のGPSは判定に使いません。' };
    if (!(routeKey in directionRules)) return { text: '判定対象外', note: 'この路線は上り・下りの自動判定に対応していません。' };
    const routeBearing = increasingKpBearing(route, point, nearest);
    if (!Number.isFinite(routeBearing)) return { text: '判定できません', note: '道路の方向を確認できませんでした。' };
    const delta = Math.abs(((heading - routeBearing + 540) % 360) - 180);
    if (Math.abs(delta - 90) < 35) return { text: '判定できません', note: 'GPSの進行方向が道路の向きと合わないため、方向を判定できませんでした。' };
    const increasing = delta < 90;
    const sourceNote = detailHeadingSource === 'vehicle-track'
      ? '車両走行速度とGPS軌跡から推定しました。'
      : '車両走行中のGPS進行方向から判定しました。';
    return { text: increasing === (directionRules[routeKey] === 'down') ? '下り' : '上り', note: sourceNote + '歩行中のGPSは判定に使いません。道路上の参考表示です.' };
  }

  function locate(detail) {
    const point = [Number(detail.lat), Number(detail.lng)];
    if (!point.every(Number.isFinite) || Math.abs(point[0]) > 90 || Math.abs(point[1]) > 180) return;
    const routes = routeKeys.map(key => ({ key, route: routesData[key], closest: routesData[key] && nearestOnRoute(routesData[key], point) }))
      .filter(item => item.route && item.closest).sort((a, b) => a.closest.distance - b.closest.distance);
    if (!routes.length) {
      showLocation('道路データがありません','—','未対応','この地域の高速道路データが見つかりませんでした。');
      showDirection('取得できません'); return;
    }
    const selected = roadSelect?.value;
    lastSelected = selected;
    const closestDistance = routes[0].closest.distance;
    const preferred = routes.find(item => item.key === selected && item.closest.distance <= closestDistance + 0.2);
    const match = preferred || routes[0];
    if (closestDistance > 5) {
      window.dispatchEvent(new CustomEvent('kpmap-road-location',{detail:{roadDistance:closestDistance}}));
      showLocation('対象の高速道路が近くにありません','—','範囲外','対象路線から約' + (Math.round(closestDistance * 10) / 10) + 'km離れています。');
      showDirection('取得できません'); return;
    }
    const roadPoint = match.closest.point || point;
    const nearest = nearestKp(match.route, roadPoint);
    const direction = detail.directionStatus === 'judging' ? { text: '判定中', note: '40km/h以上の走行を30秒間確認しています。' } : getTravelDirection(match.key, match.route, roadPoint, Number.isFinite(detail.heading) ? detail.heading : NaN, detail.headingSource, nearest);
    window.dispatchEvent(new CustomEvent('kpmap-road-location', {detail:{routeKey:match.key,kp:nearest?.value,direction:direction.text,roadDistance:match.closest.distance}}));
    showDirection(direction.text);
    const accuracy = Number.isFinite(detail.accuracy) ? 'GPS精度 約' + Math.round(detail.accuracy) + 'm' : '';
    const roadDistance = match.closest.distance > 0.1 ? '道路まで約' + Math.round(match.closest.distance * 1000) + 'm' : '道路付近';
    showLocation(match.route.name,nearest ? Number(nearest.value).toFixed(1) + ' KP' : '—',
      '現在地を取得',[direction.note, roadDistance, accuracy].filter(Boolean).join(' ・ '),true);
  }

  window.addEventListener('kpmap-location', event => locate(event.detail || {}));
  // At a junction the selected road breaks a near tie. A stationary GPS
  // watch may not send another fix after the user changes that preference.
  function roadChanged() {
    if (roadSelect?.value === lastSelected) return;
    const fix = window.KPMAPLocation?.getLatest();
    if (fix && Date.now() - fix.timestamp <= 30000) locate({ ...fix, lat: fix.point[0], lng: fix.point[1] });
  }
  roadSelect?.addEventListener('change', roadChanged);
  document.querySelectorAll('.chip').forEach(chip => chip.addEventListener('click', roadChanged));
  window.addEventListener('kpmap-kp-selected', roadChanged);
  window.addEventListener('kpmap-location-error', event => {
    showDirection(null, 'ーー');
    showLocation('ーー','—','未取得',event.detail?.message || '現在地を取得できませんでした。');
  });
})();

