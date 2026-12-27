'use strict';

// Ship integral microdegree deltas instead of repeating full decimal pairs.
// Leave an entire series untouched if it has finer precision, extra fields,
// gaps in its KP sequence, or any value that would not round-trip exactly.
function packSeries(rows, marks, scale = 1e6) {
  if (!rows.length) return rows;
  const first = marks ? Math.round(rows[0][0] * 10) : 0;
  const packed = marks ? [first] : [];
  let lat = 0, lng = 0;
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    if (row.length !== (marks ? 3 : 2) || (marks && row[0] !== (first + i) / 10)) return rows;
    const y = Math.round(row[marks ? 1 : 0] * scale), x = Math.round(row[marks ? 2 : 1] * scale);
    if (!Number.isSafeInteger(y) || !Number.isSafeInteger(x) ||
        y / scale !== row[marks ? 1 : 0] || x / scale !== row[marks ? 2 : 1]) return rows;
    packed.push(y - lat, x - lng);
    lat = y; lng = x;
  }
  return packed;
}

// This function is included verbatim in the immutable browser asset. All
// consumers receive the original nested arrays before the map initializes.
function unpackSeries(rows, marks, scale = 1e6) {
  if (typeof rows[0] !== 'number') return rows;
  const points = [];
  let lat = 0, lng = 0;
  for (let i = marks ? 1 : 0; i < rows.length; i += 2) {
    lat += rows[i]; lng += rows[i + 1];
    points.push(marks ? [(rows[0] + points.length) / 10, lat / scale, lng / scale] : [lat / scale, lng / scale]);
  }
  return points;
}

function unpackRoutes(routes, unpack) {
  for (const route of Object.values(routes)) {
    route.segs = route.segs.map(line => unpack(line, false));
    route.marks = unpack(route.marks, true);
  }
  return routes;
}

function routeScript(json) {
  const routes = JSON.parse(json);
  for (const route of Object.values(routes)) {
    route.segs = route.segs.map(line => packSeries(line, false));
    route.marks = packSeries(route.marks, true);
  }
  const packed = JSON.stringify(routes);
  if (JSON.stringify(unpackRoutes(routes, unpackSeries)) !== json) throw Error('Route coordinate round trip failed');
  return 'window.KPMAP_ROUTES=(' + unpackRoutes + ')(' + packed + ',' + unpackSeries + ');';
}

function unpackLandmarks({data, sources, templates}, unpack) {
  for (const rows of Object.values(data.routes)) for (const item of rows) {
    if (typeof item.source === 'number') item.source = sources[item.source];
    if (Array.isArray(item.inspectionReference)) {
      const [id, lengthM, distanceToModelM] = item.inspectionReference;
      item.inspectionReference = { ...templates[id], lengthM, distanceToModelM };
    }
    if (item.path) item.path = unpack(item.path, false, 1e7);
    if (item.variants) for (const v of item.variants) if (v.path) v.path = unpack(v.path, false, 1e7);
  }
  return data;
}

function landmarkScript(json) {
  const data = JSON.parse(json), sources = [], templates = [];
  const ids = new Map();
  for (const rows of Object.values(data.routes)) for (const item of rows) {
    if (typeof item.source === 'string') {
      if (!sources.includes(item.source)) sources.push(item.source);
      item.source = sources.indexOf(item.source);
    }
    const ref = item.inspectionReference;
    if (ref && Object.hasOwn(ref, 'lengthM') && Object.hasOwn(ref, 'distanceToModelM')) {
      // Only the length and measured offset vary within a source template.
      // Keep all other fields, including provenance and their original order.
      const template = { ...ref, lengthM: null, distanceToModelM: null };
      const key = JSON.stringify(template);
      if (!ids.has(key)) { ids.set(key, templates.length); templates.push(template); }
      item.inspectionReference = [ids.get(key), ref.lengthM, ref.distanceToModelM];
    }
    if (item.path) item.path = packSeries(item.path, false, 1e7);
    if (item.variants) for (const v of item.variants) if (v.path) v.path = packSeries(v.path, false, 1e7);
  }
  const bundle = {data, sources, templates}, packed = JSON.stringify(bundle);
  if (JSON.stringify(unpackLandmarks(bundle, unpackSeries)) !== json) throw Error('Landmark round trip failed');
  return 'window.KPMAP_TRAFFIC_LANDMARKS=(' + unpackLandmarks + ')(' + packed + ',' + unpackSeries + ');';
}
module.exports = { routeScript, landmarkScript };
