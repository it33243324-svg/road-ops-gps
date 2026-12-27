const SOURCE_URL = 'https://ihighway.jp/datas/json/traffic.json';
const AREA_KEY = 'area07';
const DISPLAY_ROADS = new Set(['山陽道','中国道','広島道','広島岩国道路']);

const CATEGORY_LABELS = {
  closed: '通行止', oneLane: '片側交互通行', laneRestriction: '車線規制',
  underRegulation: '規制中', accident: '事故', broken: '故障車',
  ramp: 'IC・ランプ規制', falling: '落下物', jam: '渋滞',
  snowChain: 'チェーン規制', snowTires: '冬用タイヤ規制',
  snowPlow: '除雪作業', rainCaution: '雨天注意', antifreeze: '凍結防止作業', speed: '速度規制'
};

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function collectGroups(bucket, output) {
  // Publishing a partial list would make the client log false clearances.
  // An explicit empty object, on the other hand, is a valid empty group.
  if (!isRecord(bucket)) throw new Error('Invalid traffic group');
  for (const [category, roads] of Object.entries(bucket)) {
    if (!Array.isArray(roads)) throw new Error('Invalid traffic category');
    for (const road of roads) {
      if (typeof road?.roadName !== 'string' || !road.roadName.trim()) throw new Error('Invalid traffic road');
      const roadName = road.roadName.trim();
      if (!DISPLAY_ROADS.has(roadName)) continue;
      // IC-only ramp notices use a different upstream shape.
      if (category === 'ramp' && road.info === undefined && road.ic != null) continue;
      if (!Array.isArray(road.info)) throw new Error('Invalid traffic details');
      for (const event of road.info) {
        if (typeof event?.title !== 'string' || !event.title.trim()) throw new Error('Invalid traffic event');
        const title = event.title.trim();
        const coordinates = Array.isArray(event.coordinate) ? event.coordinate : event.coordinate ? [event.coordinate] : [];
        const points = coordinates.filter(c => c && typeof c === 'object').map(c => ({
          x: ((Number(c.startX) || 0) + (Number(c.endX) || Number(c.startX) || 0)) / 2,
          y: ((Number(c.startY) || 0) + (Number(c.endY) || Number(c.startY) || 0)) / 2
        })).filter(c => Number.isFinite(c.x) && Number.isFinite(c.y) && (c.x !== 0 || c.y !== 0));
        const mapX = points.length ? points.reduce((n, c) => n + c.x, 0) / points.length : null;
        const mapY = points.length ? points.reduce((n, c) => n + c.y, 0) / points.length : null;
        // iHighway supplies jam length separately from detail, in kilometres.
        const lengthText = String(event.distance ?? '').normalize('NFKC').trim();
        const lengthMatch = category === 'jam' && lengthText.match(/^(?:約\s*)?(\d+(?:\.\d+)?)\s*(?:km)?$/i);
        const length = lengthMatch ? Number(lengthMatch[1]) : NaN;
        const jamLengthKm = Number.isFinite(length) && length > 0 && length <= 500 ? length : null;
        output.push({
          road: roadName,
          category,
          categoryLabel: CATEGORY_LABELS[category] || category,
          title,
          direction: String(event.direction || '').trim(),
          reason: String(event.reason || '').trim(),
          detail: String(event.detail || '').trim() || (jamLengthKm !== null ? jamLengthKm + 'km' : ''),
          ...(jamLengthKm !== null ? { jamLengthKm } : {}),
          mapX, mapY,
          url: /^https:\/\//.test(event.url || '') ? event.url : ''
        });
      }
    }
  }
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  try {
    const upstream = await fetch(SOURCE_URL, { cache: 'no-store', headers: { 'User-Agent': 'KPMAP/1.0 traffic display', 'Cache-Control': 'no-cache' }, signal: AbortSignal.timeout(12000) });
    if (!upstream.ok) throw new Error('upstream status ' + upstream.status);
    const raw = await upstream.json();
    const area = raw?.[AREA_KEY];
    if (!isRecord(area)) throw new Error('area07 is missing');
    const events = [];
    collectGroups(area.trafficInfo, events);
    collectGroups(area.otherTrafficInfo, events);
    events.sort((a, b) => a.road.localeCompare(b.road, 'ja') || a.title.localeCompare(b.title, 'ja'));
    return res.status(200).json({ area: '中国地方', source: 'iHighway / JARTIC', fetchedAt: new Date().toISOString(), count: events.length, events });
  } catch (error) {
    return res.status(502).json({ error: '交通情報を取得できませんでした', detail: String(error?.message || error) });
  }
};

