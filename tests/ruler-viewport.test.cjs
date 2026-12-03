const assert=require('node:assert/strict'),create=require('./app-harness.cjs');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
let app;
(async()=>{
 for(const width of [390,1280]){
  app=await create('dist',{width,height:900});const w=app.window,doc=w.document,map=app.map,m=map.getContainer(),panel=doc.getElementById('kpmapKpRuler');
  let viewportHeight=900,layoutHeight=900,mapTop=width<700?150:100,rulerHeight=width<700?176:160,scroll=0;
  Object.defineProperty(w,'innerHeight',{configurable:true,get:()=>layoutHeight});Object.defineProperty(w,'scrollY',{configurable:true,get:()=>scroll});
  const viewport=new w.EventTarget();Object.defineProperty(viewport,'height',{get:()=>viewportHeight});Object.defineProperty(w,'visualViewport',{configurable:true,value:viewport});
  m.getBoundingClientRect=()=>({top:mapTop-scroll,height:m.clientHeight});panel.getBoundingClientRect=()=>({height:rulerHeight});
  Object.defineProperty(m,'clientHeight',{configurable:true,get:()=>parseFloat(m.style.getPropertyValue('--kpmap-overview-map-height'))||630});
  const height=()=>parseFloat(m.style.getPropertyValue('--kpmap-overview-map-height'));
  let invalidations=0;const invalidate=map.invalidateSize;map.invalidateSize=function(...args){if(args[0]?.pan===true&&args[0]?.animate===false)invalidations++;return invalidate.apply(this,args);};
  const resize=async()=>{layoutHeight=viewportHeight;w.dispatchEvent(new w.Event('resize'));await wait(70);};
  const zoom=map.getZoom(),center=map.getCenter();await resize();
  assert(mapTop+height()+2+rulerHeight<=viewportHeight-15,'The full ruler frame fits below the header and map');
  assert(height()>300);assert.equal(map.getZoom(),zoom);assert(map.latLngToContainerPoint(center).distanceTo(map.getSize().divideBy(2))<1.5);
  const firstHeight=height(),calls=invalidations;scroll=400;await resize();assert.equal(height(),firstHeight,'Scrolling cannot enlarge the map budget');assert.equal(invalidations,calls,'Unchanged layout does not invalidate Leaflet again');
  viewportHeight=840;w.dispatchEvent(new w.Event('resize'));await wait(70);
  assert(mapTop+height()+2+rulerHeight<=viewportHeight-15,'Browser chrome is included in the visible viewport budget');
  const chromeHeight=height();w.KPMAPKpRuler.fitViewport();assert.equal(height(),chromeHeight,'Explicit section viewing cannot expand below browser chrome');
  viewportHeight=900;await resize();
  rulerHeight+=167;await resize();assert(height()<firstHeight);assert(mapTop+height()+2+rulerHeight<=viewportHeight-15,'Visible PIN rows are included in the budget');
  const beforeKeyboard=height();doc.getElementById('q').focus();viewportHeight=500;w.dispatchEvent(new w.Event('resize'));await wait(70);assert.equal(height(),beforeKeyboard,'Editing never shrinks the map under the keyboard');
  viewportHeight=900;doc.getElementById('q').blur();await wait(260);
  m.classList.add('map-fullscreen');viewportHeight=720;await resize();assert.equal(height(),beforeKeyboard,'Fullscreen keeps its independent layout');
  m.classList.remove('map-fullscreen');map.fire('resize');await wait(70);assert(height()<beforeKeyboard);assert.equal(map.getZoom(),zoom);
  viewportHeight=240;await resize();assert.equal(height(),160,'Tiny windows keep a usable map instead of collapsing it');
  const endCalls=invalidations;map.remove();w.dispatchEvent(new w.Event('resize'));viewport.dispatchEvent(new w.Event('resize'));await wait(50);assert.equal(invalidations,endCalls,'Teardown removes fitting callbacks');
  assert.deepEqual(app.errors,[]);app.close();app=null;
  console.log('PASS ruler viewport',width,': visible-frame budget, PIN rows, scroll independence, edit/fullscreen guards, center/zoom preservation, coalescing and cleanup');
 }
})().catch(e=>{app?.close();console.error(e);process.exitCode=1;});
