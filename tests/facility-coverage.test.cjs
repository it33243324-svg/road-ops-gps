const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto');
const source=JSON.parse(fs.readFileSync('traffic-landmarks.json')),review=JSON.parse(fs.readFileSync('facility-additions-review.json')),routes=require('./read-route-data.cjs')(),search=require('../facility-search.js');
const hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
for(const[k,baseline]of Object.entries(review.baseline.routes))assert.equal(hash(source.routes[k].slice(0,baseline.count)),baseline.sha256,'Preserve every prior facility record: '+k);
for(const[k,r]of Object.entries(routes))assert.equal(hash({marks:r.marks,segs:r.segs,facilities:r.facilities}),review.routeBaselines[k],'KP, geometry and existing facility coordinates unchanged: '+k);
assert.equal(review.added.length,310);assert.equal(review.added.filter(a=>a.record.type==='tunnel').length,22);assert.equal(review.added.filter(a=>a.record.type==='bridge').length,288);assert.equal(review.failedTiles.length,0);
const context={window:{}};vm.runInNewContext(fs.readFileSync('dist/traffic-landmarks.js','utf8'),context);const built=JSON.parse(JSON.stringify(context.window.KPMAP_TRAFFIC_LANDMARKS));
assert.deepEqual(Object.keys(built.routes).sort(),['chugoku','hiroshima','hiroshima_iwakuni','sanyo']);
for(const a of review.added){const r=a.record;assert(['sanyo','chugoku','hiroshima','hiroshima_iwakuni'].includes(a.roadKey));assert(r.point.every(Number.isFinite));assert(r.inspectionReference.distanceToModelM<=60);assert.equal(r.inspectionReference.extentKnown,false);assert(!r.path&&!r.variants,'Point-only references must not invent extents or portals');const found=built.routes[a.roadKey].find(x=>x.name===r.name&&JSON.stringify(x.point)===JSON.stringify(r.point));assert(found,'Ship accepted reference '+r.name);}
const index=search.buildIndex(routes,built);for(const name of ['伴高架橋','奥畑川橋','広島太田川橋','高山TN','篠坂スマートIC','沼田PAスマートIC'])assert(search.search(index,name).total>0,'Search new or formal-name facility '+name);
assert.equal(source.routes.hiroshima.filter(r=>r.type==='bridge').length,20);
console.log('PASS 310 provenance-backed point additions, 22 TN/288 bridges, preserved prior catalogue/KP/roads, four-road runtime, no invented extents, new and smart-IC name search');
