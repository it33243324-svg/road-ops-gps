(function(root) {
  'use strict';
  const routeByName = { '山陽道': 'sanyo', '中国道': 'chugoku', '広島道': 'hiroshima', '広島岩国道路': 'hiroshima_iwakuni' };
  // Validate the entire response before the map or background log can
  // interpret an incomplete (or older) snapshot as cleared restrictions.
  function readFeed(data, previousFetch) {
    const fetched = Date.parse(data?.fetchedAt);
    if (!Array.isArray(data?.events) || (data.count !== undefined && data.count !== data.events.length) ||
        typeof data.fetchedAt !== 'string' || !Number.isFinite(fetched) || fetched < Date.parse(previousFetch)) {
      throw new Error('交通情報の件数または取得時刻が正しくありません');
    }
    const events = [];
    for (const event of data.events) {
      if (!['road', 'category', 'title'].every(field => typeof event?.[field] === 'string' && event[field].trim())) {
        throw new Error('交通情報の形式が正しくありません');
      }
      const road = event.road.trim();
      if (Object.hasOwn(routeByName, road)) events.push(road === event.road ? event : { ...event, road });
    }
    return events;
  }
  const distanceKm = (a, b) => {
    const rad = n => n * Math.PI / 180;
    const h = Math.sin(rad(b[0] - a[0]) / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(rad(b[1] - a[1]) / 2) ** 2;
    return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
  };
  function isClosure(e) {
    return e.category==='closed'||(e.category==='ramp'&&/通行止|閉鎖|封鎖|閉塞/.test([e.title,e.reason,e.detail].join(' ')));
  }
  function isRegulation(e) {
    if(isClosure(e))return false;
    if (['closed', 'accident', 'broken', 'falling'].includes(e.category)) return false;
    return ['oneLane', 'laneRestriction', 'underRegulation', 'snowChain', 'snowTires', 'snowPlow', 'antifreeze', 'speed'].includes(e.category) || /工事|作業|車線規制|交通規制/.test(e.reason || '');
  }
  function mapRank(e) {
    if (isClosure(e)) return 0;
    if (e.category === 'jam') return 1;
    if (e.category === 'accident') return 2;
    if (e.category === 'broken') return 3;
    if (e.category === 'falling') return 4;
    return isRegulation(e) ? 5 : 4;
  }
  function nearbyGroups(events, location, radius) {
    const near = events.filter(e => e.mapPoint)
      .map(e => ({ event: e, distance: distanceKm(location, e.mapPoint) }))
      .filter(item => item.distance <= radius)
      .sort((a, b) => a.distance - b.distance);
    return { priority: near.filter(x => !isRegulation(x.event)), regulation: near.filter(x => isRegulation(x.event)), count: near.length };
  }
  function screenGroups(events, project, gap) {
    const groups = [], anchors = [];
    for (const event of events.filter(e => e.mapPoint).sort((a, b) => mapRank(a) - mapRank(b))) {
      const point = project(event.mapPoint);
      const index = anchors.findIndex(anchor => Math.abs(anchor.x - point.x) < gap && Math.abs(anchor.y - point.y) < gap);
      if (index >= 0) groups[index].push(event);
      else { groups.push([event]); anchors.push(point); }
    }
    return groups;
  }
  function eventAge(timestamp, now = Date.now()) {
    // Only actual, absolute occurrence timestamps qualify. Fetch/first-seen time is never used.
    if (typeof timestamp !== 'string' || !/T.*(?:Z|[+-]\d{2}:\d{2})$/.test(timestamp)) return '';
    const time = Date.parse(timestamp);
    if (!Number.isFinite(time) || time > now + 60000) return '';
    const minutes = Math.max(0, Math.floor((now - time) / 60000));
    return minutes < 1 ? '発生から1分未満' : '発生から' + minutes + '分';
  }
  // Abbreviate popup text only; retain the original tunnel names in the feed/list.
  const readable = value => String(value || '').normalize('NFKC').trim().replace(/トンネル/g, 'TN');
  function popupLines(event) {
    const label = readable(event.categoryLabel).replace(/^(故障車|落下物)あり$/, '$1');
    const reason = readable(event.reason).replace(/による$/, '');
    const detail = readable(event.detail).replace(/^(故障車|落下物)あり$/, '$1');
    const laneRestriction = event.category === 'laneRestriction' || /車線規制/.test(label + ' ' + detail);
    let summary;
    if (isClosure(event)) {
      summary = reason ? reason + 'による通行止め' : '通行止め';
    } else if (laneRestriction) {
      const cause = ['accident', 'broken', 'falling'].includes(event.category) ? label : reason;
      summary = cause === '工事' ? '工事車線規制' : cause ? cause + 'による車線規制' : '車線規制';
      // A lane suffix requires explicit lane information; never guess from the road.
      const lanes = [];
      if (/走行(?:車線|レーン|規制)|^走行$/.test(detail)) lanes.push('走行');
      if (/追越(?:し)?(?:車線|レーン|規制)|^追越し?$/.test(detail)) lanes.push('追越');
      if (lanes.length) summary += '/' + lanes.join('・');
    } else if (event.category === 'underRegulation' && reason) {
      summary = reason + '規制';
    } else {
      summary = reason && !label.includes(reason) ? reason + 'による' + label : label;
    }
    // Keep useful specifics (length, contraflow, climbing lane, etc.) while
    // removing repeated category wording and the lane already shown above.
    let extra = detail;
    if (laneRestriction && !isClosure(event)) {
      extra = extra.replace(/(?:第\s*\d+\s*)?(?:走行|追越し?)(?:車線|レーン)?規制/g, '').replace(/^車線規制$/, '');
    }
    extra = extra.replace(/^[\s・/、,]+|[\s・/、,]+$/g, '');
    if (extra && extra !== '規制中' && !summary.includes(extra)) summary += ' / ' + extra;
    const rawDirection = readable(event.direction);
    const direction = /^上り/.test(rawDirection) ? '上り' : /^下り/.test(rawDirection) ? '下り' : '';
    return [summary || '交通情報', [readable(event.road), direction].filter(Boolean).join(' '), readable(event.title)];
  }
  const api = { routeByName, readFeed, distanceKm, isRegulation, isClosure, mapRank, nearbyGroups, screenGroups, eventAge, popupLines };
  root.KPMAPTrafficPresentation = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
