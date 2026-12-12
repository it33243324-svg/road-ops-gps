const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),create=require('./app-harness.cjs');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const {buildTunnelRanges}=await import('../tunnel-ranges-build.mjs');
 const routes={sanyo:{segs:[[[0,0],[0,.01]],[[0,.01],[0,.02],[0,.03]]]}};
 const tunnel={name:'見本トンネル',type:'tunnel',point:[0,.015],variants:[{direction:'up',entry:[.0001,.005],exit:[.0001,.025],path:[[.0001,.005],[.0001,.025]]},{direction:'down',entry:[.0002,.025],exit:[.0002,.005],path:[[.0002,.025],[.0002,.005]]}]};
 const catalogue={routes:{sanyo:[tunnel,{name:'橋',type:'bridge',point:[0,.01],path:[[0,.005],[0,.02]]},{name:'点だけTN',type:'tunnel',point:[0,.01],inspectionReference:{lengthM:1000}}]}};
 const before=JSON.stringify({routes,catalogue}),built=buildTunnelRanges(routes,catalogue);
 assert.equal(built.ranges.length,1,'Both bores become one mainline range');assert.deepEqual(built.ranges[0].path,[[0,.005],[0,.01],[0,.02],[0,.025]],'Projected portals and existing mainline vertices, without offset bore paths');assert.equal(built.skipped.length,1,'Do not invent endpoints from point/length');assert.equal(JSON.stringify({routes,catalogue}),before,'Original roads, KP and catalogue are not mutated');
 const gap=buildTunnelRanges({sanyo:{segs:[[[0,0],[0,.01]],[[0,.015],[0,.03]]]}},{routes:{sanyo:[tunnel]}});assert.equal(gap.ranges.length,0,'Do not bridge a disconnected mainline gap');
 const scope={window:{}};vm.runInNewContext(fs.readFileSync('dist/tunnel-ranges-data.js','utf8'),scope);const ranges=JSON.parse(JSON.stringify(scope.window.KPMAPTunnelRanges));
 assert(ranges.length>100);assert.equal(ranges.filter(x=>x.name==='武田山トンネル').length,1);assert(ranges.every(x=>x.path.length>=2&&x.roadKey!=='hamada'));
 for(const width of [390,1280]){
  const app=await create('dist',{width});try{
   const w=app.window,d=w.document,map=app.map,selector=d.querySelector('#r');
   const tn=ranges.find(x=>x.name==='武田山トンネル');map.setView(tn.path[Math.floor(tn.path.length/2)],16,{animate:false});await wait(100);
   const pane=map.getPane('tunnelRangePane'),base=map.getPane('overlayPane');assert.equal(pane.previousElementSibling,base,'TN follows base roads in the same stacking context');assert.equal(pane.style.zIndex,base.style.zIndex||'400');assert.equal(pane.style.pointerEvents,'none');
   assert(pane.querySelectorAll('.kp-tn-fill').length>0);assert.equal(pane.querySelectorAll('.kp-tn-fill').length,pane.querySelectorAll('.kp-tn-hatch').length);assert(pane.querySelector('#kpTunnelHatch'));
   const svg=pane.querySelector('svg'),moving=pane.querySelector('#kpTunnelSelectedHatch');let paused=null;
   svg.pauseAnimations=()=>{paused=true;};svg.unpauseAnimations=()=>{paused=false;};
   assert.equal(moving.getAttribute('width'),'32','Wider spacing than the approved 21px preview');assert.equal(moving.getAttribute('height'),'32');
   assert.equal(moving.querySelector('path').getAttribute('stroke'),'#89949b');
   assert.equal(moving.querySelector('animateTransform').getAttribute('dur'),'3.2s');assert.equal(moving.querySelector('animateTransform').getAttribute('to'),'32 0','Loop by one whole tile without a jump');
   d.dispatchEvent(new w.Event('visibilitychange'));assert.equal(paused,true,'No moving hatching before selection');
   for(const p of pane.querySelectorAll('.kp-tn-hatch')){assert(p.style.stroke.includes('kpTunnelHatch'));assert(!p.classList.contains('leaflet-interactive'),'Hatching is painted independently from its widened input stroke');}
   const traffic=map.getPane('trafficIntervalPane');if(traffic&&traffic.parentNode===pane.parentNode)assert(pane.compareDocumentPosition(traffic)&4,'Traffic interval remains above TN');
   const nodes=[...pane.querySelectorAll('.kp-tn-fill')];map.fire('moveend');await wait(40);assert.deepEqual([...pane.querySelectorAll('.kp-tn-fill')],nodes,'Ordinary updates reuse existing strokes');
   const hitPane=map.getPane('tunnelRangeHitPane');assert.equal(hitPane.style.zIndex,'420');assert.equal(hitPane.querySelectorAll('.kp-tn-hit').length,pane.querySelectorAll('.kp-tn-hatch').length);for(const target of hitPane.querySelectorAll('.kp-tn-hit')){assert.equal(target.style.pointerEvents,'stroke');assert.equal(target.getAttribute('role'),'button');assert(Number(target.getAttribute('stroke-width'))>=(width<=700?36:28));}
   const canvas=map.getPane('omittedLabelDotPane').querySelector('canvas');assert.equal(canvas.style.pointerEvents,'none','Dots do not cover the entire TN at detailed zoom');
   const picked=w.eval('pickedKp'),hatch=[...hitPane.querySelectorAll('.kp-tn-hit')].find(p=>p.getAttribute('aria-label').startsWith('武田山TN'));
   assert(hatch);const clickPoint=map.latLngToContainerPoint(tn.path[Math.floor(tn.path.length/2)]);hatch.dispatchEvent(new w.MouseEvent('click',{bubbles:true,cancelable:true,clientX:clickPoint.x,clientY:clickPoint.y}));await wait(60);
   assert.equal(pane.querySelectorAll('.kp-tn-selection').length,1,'The whole TN is highlighted as one range');assert.equal(pane.querySelectorAll('.kp-tn-portal').length,2,'Both portals mark the full extent');assert(d.querySelector('.leaflet-popup .kp-facility-detail').textContent.includes('武田山TN'));assert.equal(d.querySelector('#facilitySearch').value,'武田山トンネル');assert.equal(w.eval('pickedKp'),picked,'Selecting a TN never replaces a KP selection');
   const selectedHatch=pane.querySelector('.kp-tn-selected-hatch');assert.equal(selectedHatch.getAttribute('stroke-width'),'24');assert(selectedHatch.style.stroke.includes('kpTunnelSelectedHatch'));assert.equal(pane.querySelector('.kp-tn-selected-fill').getAttribute('stroke'),'#e4e8ea');assert.equal(pane.querySelector('.kp-tn-selection').getAttribute('stroke-width'),'26');assert.equal(paused,false,'Selected visible range animates');
   const originalStaticWidth=Number(nodes[0].getAttribute('stroke-width'));assert(originalStaticWidth<24,'Only selected overlay is widened');
   map.fire('moveend');await wait(40);assert.equal(pane.querySelector('.kp-tn-selected-hatch'),selectedHatch,'Panning reuses the selected overlay');
   app.hidden=true;d.dispatchEvent(new w.Event('visibilitychange'));assert.equal(paused,true,'Hidden pages stop the native animation');app.hidden=false;d.dispatchEvent(new w.Event('visibilitychange'));assert.equal(paused,false);
   map.setView([36,138],16,{animate:false});await wait(80);assert.equal(paused,true,'Animation stops outside the rendered map viewport');map.setView(tn.path[Math.floor(tn.path.length/2)],16,{animate:false});await wait(80);assert.equal(paused,false);
   const selectedLayers=[];map.eachLayer(item=>{if(item.options.className==='kp-tn-selection')selectedLayers.push(item);});assert.deepEqual(JSON.parse(JSON.stringify(selectedLayers[0].getLatLngs().map(p=>[p.lat,p.lng]))),tn.path);
   map.closePopup();assert.equal(paused,true,'Deselection stops the animation');assert.equal(pane.querySelectorAll('.kp-tn-selection,.kp-tn-portal').length,0,'Closing the TN popup clears its range selection');hatch.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));assert.equal(pane.querySelectorAll('.kp-tn-selection').length,1,'Keyboard selection still works on the widened TN input path');map.closePopup();
   const detail=[...d.querySelectorAll('.detail-label')].find(p=>p.textContent.includes('武田山'));assert(detail,'Native TN label is available');detail.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));await wait(40);assert.equal(pane.querySelectorAll('.kp-tn-selection').length,1,'The native TN label selects the same full range');map.closePopup();
   const activeNode=pane.querySelector('.kp-tn-fill'),old=activeNode.getAttribute('stroke-width');selector.value='chugoku';w.eval('drawSelected(false)');map.fire('zoomend');await wait(80);assert(Number(activeNode.getAttribute('stroke-width'))<Number(old),'TN width follows route selection');
   map.setZoom(12,{animate:false});await wait(80);assert(pane.querySelector('.kp-tn-fill'),'TN remains a single mainline overlay when zoomed out');
   assert.deepEqual(app.errors,[]);console.log('PASS single-mainline TN hatching, traffic/plan priority, zoom widths and layer reuse',width);
  }finally{app.close();}
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
