const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const locate = require('../traffic-location.js');
const readRoutes = require('./read-route-data.cjs');
const source = JSON.parse(fs.readFileSync('traffic-landmarks.json', 'utf8'));
const runtime = { window: {} };
vm.runInNewContext(fs.readFileSync('dist/traffic-landmarks.js', 'utf8'), runtime);
const built = JSON.parse(JSON.stringify(runtime.window.KPMAP_TRAFFIC_LANDMARKS));
const routes = readRoutes();

function distanceToPath(point, path) {
  const sx = Math.cos(point[0] * Math.PI / 180);
  let best = Infinity;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i];
    const dx = (b[1] - a[1]) * sx, dy = b[0] - a[0];
    const t = Math.max(0, Math.min(1, ((point[1] - a[1]) * sx * dx + (point[0] - a[0]) * dy) / (dx * dx + dy * dy)));
    best = Math.min(best, 111195 * Math.hypot((point[1] - a[1] - t * (b[1] - a[1])) * sx, point[0] - a[0] - t * dy));
  }
  return best;
}

for (const catalogue of [source, built]) {
  for (const [name, way, original] of [
    ['神代川橋', 545640192, [34.9746619, 133.3714828]],
    ['西川橋', 136249502, [34.9995625, 133.3993771]]
  ]) {
    const bridge = catalogue.routes.chugoku.find(e => e.name === name && e.geometryVerification?.source.endsWith('/' + way));
    assert.deepEqual(bridge.point, original, 'Already correct bridge representative points must remain unchanged');
    assert(distanceToPath(bridge.point, bridge.path) < 1, name + ' must use its own named OSM geometry');
    assert.equal(bridge.structureDetails, undefined, 'Metadata from a different nearby bridge must not remain attached');
    assert(bridge.geometryVerification.source.endsWith('/' + way));
  }
  const miyago = catalogue.routes.hiroshima.filter(e => e.name.split(';').at(-1) === '宮郷トンネル');
  assert.equal(miyago.length, 1, 'One tunnel name must index both recorded bores');
  const tunnel = miyago[0];
  assert.deepEqual(tunnel.point, [34.5096478, 132.415121], 'The original map representative point is preserved');
  assert.deepEqual(tunnel.variants.map(v => v.direction).sort(), ['down', 'up']);
  for (const direction of ['up', 'down']) {
    const bore = tunnel.variants.find(v => v.direction === direction);
    for (const [suffix, field] of [['入口', 'entry'], ['出口', 'exit']]) {
      const hit = locate.matchEndpoint(routes.hiroshima, catalogue.routes.hiroshima, '宮郷TN' + suffix, direction);
      assert.equal(hit.portalKnown, true, direction + suffix + ' must resolve to a bore portal, not the centre');
      assert.deepEqual(hit.point, bore[field]);
    }
  }
  const alias = locate.matchEndpoint(routes.hiroshima, catalogue.routes.hiroshima, '広島自動車道;宮郷トンネル出口', 'down');
  assert.deepEqual(alias.point, tunnel.variants.find(v => v.direction === 'down').exit);
}
console.log('PASS: named bridge paths, preserved representative positions, Miyago both-direction portals and alias');
