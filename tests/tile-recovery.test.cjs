const assert=require('node:assert/strict'),fs=require('node:fs');
const {JSDOM}=require('jsdom'),attach=require('../map-tile-recovery.js');
for(const width of [390,1280]){
 const dom=new JSDOM('<div id="m"></div>',{runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window;
 Object.defineProperties(w.HTMLElement.prototype,{clientWidth:{get:()=>width},clientHeight:{get:()=>700}});
 w.eval(fs.readFileSync(require.resolve('leaflet/dist/leaflet.js'),'utf8'));
 w.eval(fs.readFileSync('vendor/leaflet-rotate-0.3.0.js','utf8'));
 w.eval(fs.readFileSync('map-rotation-compat.js','utf8'));
 const L=w.L,map=L.map(w.document.querySelector('#m'),{zoomSnap:.1,rotate:true,zoomControl:false,attributionControl:false,fadeAnimation:false,zoomAnimation:false,rotateControl:false}).setView([34.43,132.4],12.6);
 const layer=L.tileLayer('https://tiles.invalid/{z}/{x}/{y}.png',{maxZoom:19,keepBuffer:4,updateWhenIdle:true}).addTo(map);
 let time=0,id=0,hidden=false;const jobs=new Map();
 Object.defineProperty(w.document,'hidden',{get:()=>hidden});
 const env={document:w.document,navigator:{onLine:true},Date:{now:()=>time},
  setTimeout(fn,delay){const n=++id;jobs.set(n,{fn,due:time+delay});return n;},clearTimeout(n){jobs.delete(n);},
  addEventListener:w.addEventListener.bind(w),removeEventListener:w.removeEventListener.bind(w)};
 function advance(ms){const end=time+ms;let safety=0;while(true){const next=[...jobs].sort((a,b)=>a[1].due-b[1].due)[0];if(!next||next[1].due>end)break;assert(++safety<100,'Recovery never spins in an immediate timer loop');time=next[1].due;jobs.delete(next[0]);next[1].fn();}time=end;}
 function ready(tile){layer._tileReady(tile.coords,null,tile.el);}
 function fail(tile){if(tile.el.classList.contains('leaflet-tile-loaded')){tile.el.classList.remove('leaflet-tile-loaded');layer.fire('tileloadstart',{tile:tile.el,coords:tile.coords});}layer._tileReady(tile.coords,Error('simulated transient image failure'),tile.el);}
 function entries(){return Object.values(layer._tiles);}
 function atCenter(){const c=map.project(map.getCenter(),layer._tileZoom).unscaleBy(layer.getTileSize()).floor();return layer._tiles[layer._tileCoordsToKey(Object.assign(c,{z:layer._tileZoom}))];}
 let tile=atCenter();for(const other of entries())if(other!==tile)ready(other);
const key=layer._tileCoordsToKey(tile.coords),successes=entries().filter(t=>t!==tile).map(t=>t.el);
 // Leaflet caches a failed image as loaded; a normal viewport update cannot retry it.
 fail(tile);layer._update();assert.equal(layer._tiles[key].el,tile.el,'Reproduce the gray cached hole before recovery');
 const dispose=attach(layer,env);
 // Mimic the real image error state during late initialization.
 layer.fire('tileerror',{tile:tile.el,coords:tile.coords});
 advance(1199);assert.equal(layer._tiles[key].el,tile.el);
 advance(1);assert.notEqual(layer._tiles[key].el,tile.el,'Only the failed tile is recreated after the retry delay');
 for(const image of successes)assert(entries().some(t=>t.el===image),'Successful map tiles stay cached and visible');
 assert.equal(layer._tiles[key].el.src,`https://tiles.invalid/${tile.coords.z}/${tile.coords.x}/${tile.coords.y}.png`,'Reuse the original URL and browser cache');
 ready(layer._tiles[key]);assert.equal(jobs.size,0,'Successful recovery leaves no idle timer');
 // A late event from the discarded image cannot mark its replacement failed.
 layer.fire('tileerror',{tile:tile.el,coords:tile.coords});assert.equal(jobs.size,0);
 tile=atCenter();fail(tile);advance(1200);const first=layer._tiles[key];fail(first);advance(3999);assert.equal(layer._tiles[key],first);advance(1);
 const second=layer._tiles[key];assert.notEqual(second,first);fail(second);advance(120000);assert.equal(layer._tiles[key],second,'Retries stop after two attempts');assert.equal(jobs.size,0);
 w.dispatchEvent(new w.Event('online'));advance(1200);assert.notEqual(layer._tiles[key],second,'Reconnection permits recovery after an outage');ready(layer._tiles[key]);assert.equal(jobs.size,0);
 // A stalled image is replaced only after the timeout, not during normal loading.
 map.setView([34.05,131.8],12.6,{animate:false});tile=atCenter();const stalledKey=layer._tileCoordsToKey(tile.coords);
 for(const t of entries())if(t!==tile&&!t.el.classList.contains('leaflet-tile-loaded'))ready(t);
 advance(14999);assert.equal(layer._tiles[stalledKey].el,tile.el);advance(1);assert.notEqual(layer._tiles[stalledKey].el,tile.el,'A request stuck without an error event can recover');ready(layer._tiles[stalledKey]);assert.equal(jobs.size,0);
 // Stop retrying tiles that leave the viewport, even when kept in Leaflet's buffer.
 tile=entries().sort((a,b)=>a.coords.x-b.coords.x)[0];fail(tile);map.panBy([width*.7,0],{animate:false});for(const t of entries())if(t.el!==tile.el&&!t.el.classList.contains('leaflet-tile-loaded'))ready(t);
 const offscreen=entries().find(t=>t.el===tile.el);assert(offscreen,'The failed tile remains in the normal keepBuffer cache');advance(2000);assert(entries().some(t=>t.el===tile.el),'Do not retry offscreen imagery');
 map.panBy([-width*.7,0],{animate:false});advance(0);assert(!entries().some(t=>t.el===tile.el),'Re-entering the viewport revives an eligible failed tile');for(const t of entries())if(!t.el.classList.contains('leaflet-tile-loaded'))ready(t);
 for(const bearing of [0,38,180]){
  map.setBearing(bearing);for(const t of entries())if(!t.el.classList.contains('leaflet-tile-loaded'))ready(t);
  tile=atCenter();const k=layer._tileCoordsToKey(tile.coords);fail(tile);
  map.fire('movestart');advance(3000);assert.equal(layer._tiles[k].el,tile.el,'No retries during pan/zoom');map.fire('moveend');advance(0);assert.notEqual(layer._tiles[k].el,tile.el,'Recovery resumes at the final view, including rotation');ready(layer._tiles[k]);
 }
 tile=atCenter();fail(tile);hidden=true;w.document.dispatchEvent(new w.Event('visibilitychange'));assert.equal(jobs.size,0);advance(20000);assert(entries().some(t=>t.el===tile.el));hidden=false;w.document.dispatchEvent(new w.Event('visibilitychange'));advance(1200);assert(!entries().some(t=>t.el===tile.el));for(const t of entries())if(!t.el.classList.contains('leaflet-tile-loaded'))ready(t);
 tile=atCenter();fail(tile);env.navigator.onLine=false;w.dispatchEvent(new w.Event('offline'));advance(20000);assert(entries().some(t=>t.el===tile.el));env.navigator.onLine=true;w.dispatchEvent(new w.Event('online'));advance(1200);assert(!entries().some(t=>t.el===tile.el));for(const t of entries())if(!t.el.classList.contains('leaflet-tile-loaded'))ready(t);
 tile=atCenter();fail(tile);dispose();assert.equal(jobs.size,0);advance(20000);assert(entries().some(t=>t.el===tile.el),'Disposal cancels pending recovery');
 map.remove();dom.window.close();
}
console.log('PASS: real Leaflet cached-hole reproduction; targeted tile retries; bounded backoff; stalled request recovery; cache reuse; viewport/rotation; pan, hidden and offline pauses; online recovery; teardown.');
