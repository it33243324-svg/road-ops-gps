const assert=require('node:assert/strict'),create=require('./app-harness.cjs');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const near=(a,b,message)=>assert(Math.abs(a-b)<1e-7,message||`${a} !== ${b}`);
let app;
(async()=>{
 app=await create('dist',{width:1280,height:900});const w=app.window,map=app.map,doc=w.document,container=map.getContainer();
 // jsdom has no GPU feature detection; enable the same fractional-zoom path
 // as current desktop browsers, with animations disabled for settled assertions.
 w.L.Browser.any3d=true;map.options.zoomAnimation=false;map._zoomAnimated=false;
 const origin=w.eval('D.sanyo.marks.find(p=>p[0]===294.8)').slice(1),mouse=[800,240],settle=map.options.wheelDebounceTime+60;
 const reset=zoom=>map.setView(origin,zoom,{animate:false});
 function wheel(deltaY,deltaMode=0,target=container,extra={}){
  const event=new w.WheelEvent('wheel',{deltaY,deltaMode,clientX:mouse[0],clientY:mouse[1],bubbles:true,cancelable:true,...extra});target.dispatchEvent(event);return event;
 }
 let zooms=0;map.on('zoomend',()=>zooms++);
 for(const mode of [0,1,2])for(const amount of [1,120,12000])for(const direction of [-1,1]){
  reset(13.2);const before=map.getZoom(),anchor=map.containerPointToLatLng(mouse),count=zooms;
  const event=wheel(direction*amount,mode);await wait(settle);
  near(map.getZoom(),before-direction,'Every wheel delta/mode is exactly one level');assert.equal(zooms-count,1);assert(event.defaultPrevented);
  assert(map.latLngToContainerPoint(anchor).distanceTo(w.L.point(mouse))<1.5,'The point under the pointer stays anchored');
 }
 reset(13.2);let before=map.getZoom(),count=zooms;
 for(let i=0;i<24;i++)wheel(-1200);await wait(settle);
 near(map.getZoom(),before+1,'A high-velocity input burst is one level, without a queued multi-level jump');assert.equal(zooms-count,1);
 await wait(150);near(map.getZoom(),before+1,'No wheel backlog runs later');
 for(let i=1;i<=3;i++){wheel(-1200);await wait(settle);near(map.getZoom(),before+1+i,'Separated rolls continue one level at a time');}
 wheel(1200);await wait(settle);near(map.getZoom(),before+3,'Reversing the wheel reverses one step');
 reset(13.2);before=map.getZoom();wheel(-120);wheel(120);await wait(settle);near(map.getZoom(),before,'Balanced opposite inputs cancel');
 wheel(0,0,container,{deltaX:1200});await wait(settle);near(map.getZoom(),before,'Horizontal-only scrolling does not zoom');
 wheel(-1200,0,doc.body);await wait(settle);near(map.getZoom(),before,'Scrolling outside the map is unchanged');
 w.KPMAPPinPlan.open();wheel(-1200,0,doc.querySelector('[data-pin-value="phone"]'));await wait(settle);near(map.getZoom(),before,'Scrolling a PIN input never zooms the map');w.KPMAPPinPlan.close();
 map.options.scrollWheelZoom='center';reset(13.2);const center=map.getCenter();wheel(-1200);await wait(settle);near(map.getZoom(),14.2);
 assert(map.latLngToContainerPoint(center).distanceTo(map.getSize().divideBy(2))<1.5,'Center-zoom mode remains supported');map.options.scrollWheelZoom=true;
 map.setBearing(37);reset(13.2);wheel(-1200);await wait(settle);near(map.getZoom(),14.2);near(map.getBearing(),37,'Wheel zoom preserves map rotation');map.setBearing(0);
 const oldMin=map.options.minZoom,oldMax=map.options.maxZoom;map.setMinZoom(10.2);map.setMaxZoom(17.2);
 reset(17.2);wheel(-12000);await wait(settle);near(map.getZoom(),17.2,'Do not exceed maximum zoom');
 reset(10.2);wheel(12000);await wait(settle);near(map.getZoom(),10.2,'Do not exceed minimum zoom');
 map.options.minZoom=oldMin;map.options.maxZoom=oldMax;
 reset(13.2);before=map.getZoom();wheel(-1200);map.scrollWheelZoom.disable();await wait(settle);near(map.getZoom(),before,'Disabling the handler cancels a pending step');
 wheel(-1200);await wait(settle);near(map.getZoom(),before);map.scrollWheelZoom.enable();wheel(-1200);await wait(settle);near(map.getZoom(),before+1);
 near(map.options.zoomSnap,.1,'Pinch/fractional zoom settings are untouched');reset(13.3);near(map.getZoom(),13.3);
 doc.querySelector('.leaflet-control-zoom-in').click();near(map.getZoom(),14.3,'The plus button still uses its ordinary one-level step');
 doc.querySelector('.leaflet-control-zoom-out').click();near(map.getZoom(),13.3);
 w.L.Browser.any3d=false;reset(13);wheel(-1200);await wait(settle);near(map.getZoom(),14,'The non-3D fallback also steps one level');
 wheel(-1200);map.remove();const removed=map.getZoom();await wait(settle);near(map.getZoom(),removed,'Unload cancels pending wheel work');
 assert.equal(map.scrollWheelZoom._performZoom,w.L.Map.ScrollWheelZoom.prototype._performZoom,'The per-map override is released on teardown');
 assert.deepEqual(app.errors,[]);app.close();app=null;
 console.log('PASS: one-level wheel steps across pixel/line/page modes and accelerated bursts; cursor/center anchoring, reversal, limits, rotation, controls, fractional zoom and pending-work cleanup');
})().catch(error=>{app?.close();console.error(error);process.exitCode=1;});
