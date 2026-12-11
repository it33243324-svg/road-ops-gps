const assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom'),attach=require('../map-tile-continuity.js'),recover=require('../map-tile-recovery.js');
for(const width of [390,1280]){
 const dom=new JSDOM('<div id="m"></div>',{runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window;
 Object.defineProperties(w.HTMLElement.prototype,{clientWidth:{get:()=>width},clientHeight:{get:()=>700}});
 w.eval(fs.readFileSync(require.resolve('leaflet/dist/leaflet.js'),'utf8'));w.eval(fs.readFileSync('vendor/leaflet-rotate-0.3.0.js','utf8'));w.eval(fs.readFileSync('map-rotation-compat.js','utf8'));
 const L=w.L;L.Browser.any3d=true;
 const map=L.map(w.document.querySelector('#m'),{zoomSnap:.1,rotate:true,zoomControl:false,attributionControl:false,fadeAnimation:false,zoomAnimation:false,rotateControl:false}).setView([34.43,132.4],12.6);
 const layer=L.tileLayer('https://tiles.invalid/{z}/{x}/{y}.png',{maxZoom:19,keepBuffer:4,updateWhenIdle:true}).addTo(map);
 let id=0,time=0,hidden=false;const frames=new Map(),jobs=new Map();Object.defineProperty(w.document,'hidden',{get:()=>hidden});
 const env={document:w.document,navigator:{onLine:true},Date:{now:()=>time},requestAnimationFrame(fn){const n=++id;frames.set(n,fn);return n;},cancelAnimationFrame(n){frames.delete(n);},setTimeout(fn,delay){const n=++id;jobs.set(n,{fn,due:time+delay});return n;},clearTimeout(n){jobs.delete(n);},addEventListener:w.addEventListener.bind(w),removeEventListener:w.removeEventListener.bind(w)};
 const flush=()=>{const pending=[...frames.values()];frames.clear();pending.forEach(fn=>fn());};
 function advance(ms){const end=time+ms;for(let n=0;n<100;n++){const next=[...jobs].sort((a,b)=>a[1].due-b[1].due)[0];if(!next||next[1].due>end){time=end;return;}time=next[1].due;jobs.delete(next[0]);next[1].fn();}throw Error('Timer loop');}
 const entries=()=>Object.values(layer._tiles),success=t=>{Object.defineProperty(t.el,'complete',{value:true,configurable:true});Object.defineProperty(t.el,'naturalWidth',{value:256,configurable:true});layer._tileReady(t.coords,null,t.el);},range=()=>layer._pxBoundsToTileRange(layer._getTiledPixelBounds(map.getCenter()));
 const readyCurrent=()=>{for(const t of entries())if(t.coords.z===layer._tileZoom&&!t.el.classList.contains('leaflet-tile-loaded'))success(t);};
 // A real nonanimated Leaflet reset discards even successfully displayed maps.
 readyCurrent();const originalTiles=entries().map(t=>t.el);map.setZoom(15,{animate:false});assert(!entries().some(t=>originalTiles.includes(t.el)),'Reproduce gray reset before the fix');
 map.setZoom(12.6,{animate:false});readyCurrent();const dispose=attach(layer,env),disposeRecovery=recover(layer,env),oldZoom=layer._tileZoom,old=entries().map(t=>t.el);
 for(const tile of entries())tile.el.style.opacity='.05';
 const requested=[];layer.on('tileloadstart',e=>requested.push({...e.coords}));
 map.setZoom(16,{animate:false});assert(entries().some(t=>t.coords.z===oldZoom&&old.includes(t.el)),'Keep geographically correct loaded overview during a multi-level reset');assert.equal(frames.size,1,'Final viewport refill is coalesced');flush();
 assert(requested.every(c=>c.z===layer._tileZoom&&range().contains(L.point(c.x,c.y))),'Request only visible destination tiles, with no speculative prefetch');
 assert(entries().filter(t=>t.coords.z===oldZoom).every(t=>t.el.style.opacity==='1'),'A fast zoom cannot freeze a successful fallback mid-fade');
 let current=entries().filter(t=>t.coords.z===layer._tileZoom),failed=current[0];for(const t of current.slice(1))success(t);
 layer._tileReady(failed.coords,Error('transient failure'),failed.el);assert(entries().some(t=>t.coords.z===oldZoom&&old.includes(t.el)),'A failed image is not treated as valid coverage that removes the fallback');
 const key=layer._tileCoordsToKey(failed.coords);advance(1200);assert.notEqual(layer._tiles[key].el,failed.el,'Existing bounded recovery still retries the failed tile');success(layer._tiles[key]);
 for(const z of [14,17,13,18,12.6,16,11,15]){
  map.setZoom(z,{animate:false});flush();readyCurrent();layer._pruneTiles();
  const fallback=entries().filter(t=>t.coords.z!==layer._tileZoom);assert(fallback.length<=(width<=600?32:64),'Bound the retained image memory');assert(new Set(fallback.map(t=>t.coords.z)).size<=2,'At most two fallback levels');
  for(const level of Object.values(layer._levels)){layer._setZoomTransform(level,map.getCenter(),map.getZoom());assert(!level.el.style.transform.includes('NaN'),'Retained levels use valid geographic transforms');}
 }
 const overview=entries().filter(t=>t.coords.z!==layer._tileZoom).map(t=>t.el);map.setView([35.3,134.3],15,{animate:false});flush();layer._pruneTiles();assert(!entries().some(t=>overview.includes(t.el)),'Do not stretch or retain unrelated imagery after a distant jump');
 map.setBearing(38);map.fire('rotateend');flush();readyCurrent();map.setZoom(12.6,{animate:false});flush();assert(entries().some(t=>t.el.classList.contains('leaflet-tile-loaded')),'Rotation and fractional zoom preserve available imagery');
 // Recover a missing coordinate even if no failed tile record was registered.
 readyCurrent();const tile=entries().find(t=>t.coords.z===layer._tileZoom&&range().contains(t.coords)),missing=layer._tileCoordsToKey(tile.coords);layer._removeTile(missing);assert(!layer._tiles[missing]);map.fire('moveend');map.fire('resize');map.fire('zoomend');assert.equal(frames.size,1);flush();assert(layer._tiles[missing],'Refill a hole after the final viewport update');
 hidden=true;w.document.dispatchEvent(new w.Event('visibilitychange'));assert.equal(frames.size,0);map.fire('moveend');assert.equal(frames.size,0);hidden=false;w.document.dispatchEvent(new w.Event('visibilitychange'));assert.equal(frames.size,1);flush();
 env.navigator.onLine=false;map.fire('moveend');const count=requested.length;flush();assert.equal(requested.length,count,'No extra refill request while offline');env.navigator.onLine=true;w.dispatchEvent(new w.Event('online'));flush();
 // URL changes/redraw and actual layer removal must release all cached imagery.
 const before=entries().map(t=>t.el);layer.setUrl('https://new.invalid/{z}/{x}/{y}.png');assert(!entries().some(t=>before.includes(t.el)),'Source changes invalidate old imagery normally');
 disposeRecovery();dispose();assert.equal(frames.size,0);map.removeLayer(layer);const handlers=map._events.viewprereset||[];assert(!handlers.some(x=>x.ctx===layer),'No callback leaked after restoring/removing a layer');
 map.addLayer(layer);w.testMap=map;w.eval('var map=window.testMap;');w.eval(fs.readFileSync('map-tile-continuity.js','utf8'));
 map.removeLayer(layer);assert(!(map._events.viewprereset||[]).some(x=>x.ctx===layer),'Browser auto-detach does not resubscribe a removed tile layer');map.addLayer(layer);map.fire('moveend');
 map.remove();dom.window.close();console.log('PASS cached overview/zoom retention, destination-only refill, failed tile recovery, bounded memory, rotation, source invalidation and teardown',width);
}
