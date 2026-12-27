const assert = require('node:assert/strict');
const fs = require('node:fs');
const locate = require('../traffic-location.js');
const vm = require('node:vm');
const runtime = {window:{}};
vm.runInNewContext(fs.readFileSync('dist/traffic-landmarks.js','utf8'),runtime);
const catalogue = JSON.parse(JSON.stringify(runtime.window.KPMAP_TRAFFIC_LANDMARKS));
const html = fs.readFileSync(process.argv[2] || 'dist/index.html', 'utf8');
const routes = require('./read-route-data.cjs')(process.argv[2] || 'dist/index.html');
const byName = {'山陽道':'sanyo','中国道':'chugoku','岡山道':'okayama','米子道':'yonago','広島道':'hiroshima','広島呉道路':'hiroshima_kure','山陰道':'sanin'};
const events = JSON.parse(fs.readFileSync(__dirname + '/fixtures/traffic-2026-10-03.json')).events;
locate.resolveEvents(events, routes, catalogue, byName);
assert.equal(events.length, 42);
const supported = events.filter(e => routes[byName[e.road]]);
assert.equal(events.filter(e => e.mapPoint).length, supported.length, 'Every real event on a supported road must remain available');
for(const event of events.filter(e=>!routes[byName[e.road]]))assert.equal(event.mapPoint,undefined,'Unsupported roads must not inherit a supported road coordinate');
const numata = events.find(e => e.title.includes('沼田'));
for (const e of events.filter(e => /塩納|龍王山/.test(e.title))) {
  assert(e.mapPoint[1] > 134 && e.mapPoint[0] > 34.7, 'Okayama tunnels must not be at Numata');
  assert(Math.abs(e.mapPoint[1] - numata.mapPoint[1]) > 1.5);
}
for (const e of events.filter(e => /米満/.test(e.title))) assert(e.mapPoint[1] > 132.7 && e.mapPoint[1] < 132.74);
for (const name of ['米満トンネル','塩納トンネル','龍王山トンネル']) {
  const entry = catalogue.routes.sanyo.find(e => e.name === name);
  for (const direction of ['up','down']) {
    const variant = entry.variants.find(v => v.direction === direction);
    assert(variant, name + ' must have both carriageways');
    assert.deepEqual(locate.matchEndpoint(routes.sanyo, catalogue.routes.sanyo, name.replace('トンネル','TN') + '出口付近', direction).point, variant.exit);
    assert.deepEqual(locate.matchEndpoint(routes.sanyo, catalogue.routes.sanyo, name + '入口', direction).point, variant.entry);
  }
}
const unknown = {road:'山陽道',title:'まだ登録していないTN付近',direction:'下り',mapX:2502,mapY:7082,mapPoint:numata.mapPoint};
locate.resolveEvents([unknown],routes,catalogue,byName);
assert.equal(unknown.mapQuality,'unresolved');
assert.equal(unknown.mapPoint,undefined,'Unknown positions must not inherit another event or schematic coordinates');
const unrecorded=[419.4,418.8].map(kp=>({road:'山陽道',title:kp+'KP付近',direction:'下り'}));
locate.resolveEvents(unrecorded,routes,catalogue,byName);
for(const event of unrecorded){assert.equal(event.mapPoint,undefined,'Unrecorded KP traffic must not clamp to a road endpoint');assert.equal(event.mapQuality,'unresolved');assert(event.mapLocationNote.includes('未収録'));}
const covered={road:'山陽道',title:'418.7KP付近',direction:'下り'};
locate.resolveEvents([covered],routes,catalogue,byName);assert.equal(covered.mapQuality,'kp');
assert.equal(locate.normalize('米満ﾄﾝﾈﾙ'),locate.normalize('米満TN'));
const bend = {segs:[[[34,132],[34.02,132],[34.02,132.04]]]};
const path = locate.intervalPath(bend,[34,132],[34.02,132.04]);
assert.deepEqual(path, bend.segs[0]);
const mid = locate.midpoint(path);
assert.equal(mid[0],34.02,'Interval midpoint must follow the road rather than cut across the bend');
const reverse = locate.intervalPath(bend,[34.02,132.04],[34,132]);
assert.deepEqual(reverse,path.slice().reverse());
console.log('PASS: 42 real events, separated tunnel locations, both-direction portals, aliases, unknown positions and road intervals');

// Repeated endpoint projection must reuse work without changing the road path.
let projectionWork=0;
const countedMath=Object.create(Math);countedMath.sin=(value)=>{projectionWork++;return Math.sin(value);};
const cachedRuntime={module:{exports:{}},Math:countedMath};
vm.runInNewContext(fs.readFileSync('traffic-location.js','utf8'),cachedRuntime);
const cached=cachedRuntime.module.exports;
const a=routes.sanyo.marks.find(m=>m[0]===294.8).slice(1),b=routes.sanyo.marks.find(m=>m[0]===295.8).slice(1);
const expected=JSON.stringify(locate.intervalPath(routes.sanyo,a,b));
assert.equal(JSON.stringify(cached.intervalPath(routes.sanyo,a,b)),expected);assert(projectionWork>100);
projectionWork=0;
for(let i=0;i<20;i++)assert.equal(JSON.stringify(cached.intervalPath(routes.sanyo,a,b)),expected);
assert.equal(projectionWork,0,'Warm endpoints never rescan an unchanged road');
assert.equal(JSON.stringify(cached.intervalPath(routes.sanyo,b,a)),JSON.stringify(JSON.parse(expected).reverse()));
const freshRoute={segs:JSON.parse(JSON.stringify(routes.sanyo.segs))};
cached.intervalPath(freshRoute,a,b);assert(projectionWork>100,'Distinct route chains cannot inherit another route cache');
const simple={segs:[[[34,132],[34,132.03],[34.03,132.03]]]};
for(let i=0;i<270;i++){const p=[34,132+i*.0001];assert.equal(JSON.stringify(cached.intervalPath(simple,p,[34.03,132.03])),JSON.stringify(locate.intervalPath(simple,p,[34.03,132.03])));}
projectionWork=0;cached.intervalPath(simple,[34,132],[34.03,132.03]);assert(projectionWork>0,'Old cache entries are evicted and recomputed accurately');
console.log('PASS: endpoint cache preserves road geometry, shares reverse endpoints, isolates routes, avoids repeat scans and evicts bounded entries');

// A changing length and the opposite direction reuse the same local KP
// orientation, while the path itself must still be traced for each request.
let markReads=0;
const sampled={segs:routes.sanyo.segs,marks:new Proxy(routes.sanyo.marks,{
  get(target,key){if(typeof key==='string'&&/^\d+$/.test(key))markReads++;return target[key];}
})};
const firstJam=cached.reportedJamPath(sampled,a,1,'up');
assert(firstJam&&markReads>=sampled.marks.length);
markReads=0;
for(const [km,direction] of [[2,'down'],[.4,'up'],[1.5,'down']]){
 const result=cached.reportedJamPath(sampled,[...a],km,direction);
 assert.equal(JSON.stringify(result),JSON.stringify(locate.reportedJamPath(routes.sanyo,a,km,direction)));
}
assert.equal(markReads,0,'Do not rescan the entire KP array for the same projected point');
sampled.marks=[];
assert.equal(cached.reportedJamPath(sampled,a,1,'up'),null,'A replaced KP source must not inherit an old direction');
