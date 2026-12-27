const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const { gzipSync } = require('node:zlib');
const { routeScript, landmarkScript } = require('../route-payload.cjs');
const read = require('./read-route-data.cjs');

// Exact decimal microdegrees, higher precision, sparse KP values and extra
// dimensions can coexist. Never round a point or fill a gap to save bytes.
const cases = {
  simple: { marks: [[5.1, 34, 132], [5.2, 33.999999, 131.999999]], segs: [[[0,0],[0,-1]], []] },
  precise: { marks: [[4, 34.0123456789, 132]], segs: [[[34.3451588, 132.3131984]]], facilities: [] },
  gaps: { marks: [[0,1,1],[0.3,1,1]], segs: [[[1,2,3],[2,3,4]]] },
  empty: { marks: [], segs: [] }
};
const context = {window:{}};
vm.runInNewContext(routeScript(JSON.stringify(cases)), context);
assert.deepEqual(JSON.parse(JSON.stringify(context.window.KPMAP_ROUTES)), cases);

const html = fs.readFileSync('dist/index.html','utf8');
const url = html.match(/src="([^"]+)" id="kpmap-route-data"/)[1];
const payload = fs.readFileSync(path.join('dist',url));
const routes = read();
if (process.argv[2]) assert.deepEqual(routes, read(process.argv[2]), 'Every original road vertex, KP and facility must survive');
const previous = Buffer.from('window.KPMAP_ROUTES=' + JSON.stringify(routes) + ';');
assert(payload.length < previous.length * .55);
assert(gzipSync(payload).length < gzipSync(previous).length * .65);
console.log('PASS route round trip, raw/gzip bytes', previous.length, gzipSync(previous).length, '->', payload.length, gzipSync(payload).length);

const catalogueUrl = html.match(/src="(\/assets\/cache\/traffic-landmarks\.[a-f0-9]+\.js)"/)[1];
const catalogue = fs.readFileSync(path.join('dist',catalogueUrl));
const plain = fs.readFileSync('dist/traffic-landmarks.js');
const decode = script => {
  const ctx = {window:{}};
  vm.runInNewContext(script.toString(),ctx);
  return ctx.window.KPMAP_TRAFFIC_LANDMARKS;
};
assert.equal(JSON.stringify(decode(catalogue)),JSON.stringify(decode(plain)),
  'Hashed asset keeps every point, variant, alias, inspection record and source');
assert(catalogue.length < plain.length * .6 && gzipSync(catalogue).length < gzipSync(plain).length * .9);
const ref={lengthM:'21',distanceToModelM:12,sourceUrl:'test'};
const small={routes:{test:[
  {name:'A',path:[[34.423456789,132.1]],inspectionReference:ref,source:'test'},
  {name:'B',variants:[{path:[[34.2,132.1],[34.201,132.11]]}],inspectionReference:ref,source:'test'},
  {name:'C',path:[],inspectionReference:{sourceUrl:'other'}}
]}};
const restored=decode(landmarkScript(JSON.stringify(small)));
assert.deepEqual(JSON.parse(JSON.stringify(restored)),small);
assert.notEqual(restored.routes.test[0].inspectionReference,restored.routes.test[1].inspectionReference);
console.log('PASS landmark round trip, raw/gzip bytes',plain.length,gzipSync(plain).length,'->',catalogue.length,gzipSync(catalogue).length);
