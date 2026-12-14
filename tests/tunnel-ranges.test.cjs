const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),create=require('./app-harness.cjs');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const hatch=require('../tunnel-hatching.js');
 const segments=d=>[...d.matchAll(/M([\d.-]+) ([\d.-]+)L([\d.-]+) ([\d.-]+)L([\d.-]+) ([\d.-]+)/g)].map(m=>m.slice(1).map(Number));
 for(const angle of [0,Math.PI/4,Math.PI/2,Math.PI*3/4,Math.PI,Math.PI*1.7]){
   const dx=Math.cos(angle),dy=Math.sin(angle),road=hatch.prepare([[0,0],[dx*210,dy*210]]),paths=segments(hatch.path(road,18,21));
   const inner=paths.filter(p=>Math.hypot(p[4]-p[0],p[5]-p[1])>24);assert(inner.length>=8);
   for(const p of inner){const x=p[4]-p[0],y=p[5]-p[1],length=Math.hypot(x,y);assert(Math.abs(Math.abs((x*dx+y*dy)/length)-Math.SQRT1_2)<.002,'Every road direction has a true 45 degree crossing hatch');}
   for(const p of paths)for(let i=0;i<6;i+=2){const along=p[i]*dx+p[i+1]*dy,across=-p[i]*dy+p[i+1]*dx;assert(along>=-.02&&along<=210.02,'No stripes continue beyond either portal');assert(Math.abs(across)<=9.02);}
   const visible=d=>segments(d).filter(p=>Math.hypot(p[4]-p[0],p[5]-p[1])>.01).map(p=>p.join(',')).sort();assert.deepEqual(visible(hatch.path(road,18,21)),visible(hatch.path(road,18,21,21)),'One-pitch native animation loops without a jump');
 }
 const curve=hatch.prepare([[0,0],[60,0],[60,80],[150,80]]);for(const phase of [0,5.25,10.5,21])assert(!/NaN|Infinity/.test(hatch.path(curve,18,21,phase)));
 assert.equal(hatch.path(hatch.prepare([[0,0],[0,0]]),18,21),'');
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
   assert(pane.querySelectorAll('.kp-tn-fill').length>0);assert.equal(pane.querySelectorAll('.kp-tn-fill').length,pane.querySelectorAll('.kp-tn-hatch').length);const effects=[];
   w.SVGElement.prototype.animate=function(frames,options){const effect={target:this,frames,options,cancelled:false,cancel(){this.cancelled=true;}};effects.push(effect);return effect;};
   for(const p of pane.querySelectorAll('.kp-tn-hatch')){assert.equal(p.getAttribute('stroke-width'),'1');assert(!p.style.stroke.includes('url('),'Hatching follows road geometry rather than a map-fixed tile');assert(!p.classList.contains('leaflet-interactive'));assert(p.getAttribute('d').startsWith('M'));}
   assert.equal(effects.length,0,'No motion before selection');
   const traffic=map.getPane('trafficIntervalPane');if(traffic&&traffic.parentNode===pane.parentNode)assert(pane.compareDocumentPosition(traffic)&4,'Traffic interval remains above TN');
   const nodes=[...pane.querySelectorAll('.kp-tn-fill')];map.fire('moveend');await wait(40);assert.deepEqual([...pane.querySelectorAll('.kp-tn-fill')],nodes,'Ordinary updates reuse existing strokes');
   const hitPane=map.getPane('tunnelRangeHitPane');assert.equal(hitPane.style.zIndex,'420');assert.equal(hitPane.querySelectorAll('.kp-tn-hit').length,pane.querySelectorAll('.kp-tn-hatch').length);for(const target of hitPane.querySelectorAll('.kp-tn-hit')){assert.equal(target.style.pointerEvents,'stroke');assert.equal(target.getAttribute('role'),'button');assert(Number(target.getAttribute('stroke-width'))>=(width<=700?36:28));}
   const canvas=map.getPane('omittedLabelDotPane').querySelector('canvas');assert.equal(canvas.style.pointerEvents,'none','Dots do not cover the entire TN at detailed zoom');
   const picked=w.eval('pickedKp'),hatch=[...hitPane.querySelectorAll('.kp-tn-hit')].find(p=>p.getAttribute('aria-label').startsWith('武田山TN'));
   assert(hatch);const clickPoint=map.latLngToContainerPoint(tn.path[Math.floor(tn.path.length/2)]);hatch.dispatchEvent(new w.MouseEvent('click',{bubbles:true,cancelable:true,clientX:clickPoint.x,clientY:clickPoint.y}));await wait(60);
   assert.equal(pane.querySelectorAll('.kp-tn-selection').length,1,'The whole TN is highlighted as one range');assert.equal(pane.querySelectorAll('.kp-tn-portal').length,2,'Both portals mark the full extent');assert(d.querySelector('.leaflet-popup .kp-facility-detail').textContent.includes('武田山TN'));assert.equal(d.querySelector('#facilitySearch').value,'武田山トンネル');assert.equal(w.eval('pickedKp'),picked,'Selecting a TN never replaces a KP selection');
   const selectedHatch=pane.querySelector('.kp-tn-selected-hatch'),bodyWidth=Number(pane.querySelector('.kp-tn-selected-fill').getAttribute('stroke-width'));
   assert.equal(selectedHatch.getAttribute('stroke-width'),'1');assert.equal(selectedHatch.getAttribute('stroke'),'#9eb1c1');assert.equal(pane.querySelector('.kp-tn-selected-fill').getAttribute('stroke'),'#d9edf2');
   const road=w.KPMAPTunnelHatching.prepare(tn.path.map(p=>map.latLngToLayerPoint(p))),staticPath=selectedHatch.getAttribute('d');
   assert.equal(staticPath,w.KPMAPTunnelHatching.path(road,bodyWidth,8),'Selection retains the normal hatch position and spacing');
   assert.equal(bodyWidth,Number(nodes[0].getAttribute('stroke-width')),'Selection does not widen the fill');
   assert(!selectedHatch.querySelector('animate'));assert.equal(effects.length,3);
   const [halo,light,core]=effects;
   for(const effect of effects){assert.equal(effect.options.duration,1260);assert.equal(effect.options.iterations,Infinity);assert(!effect.frames.some(f=>'strokeDashoffset'in f));}
   assert.equal(halo.target,pane.querySelector('.kp-tn-selected-halo'));assert.equal(light.target,pane.querySelector('.kp-tn-selected-light'));assert.equal(core.target,pane.querySelector('.kp-tn-selected-fill'));
   const changes=light.frames.slice(1).flatMap((f,i)=>f.opacity!==light.frames[i].opacity?[{from:light.frames[i],to:f}]:[]);
   assert.equal(changes.length,2,'One brightening and one dimming transition per cycle');
   assert(changes[0].to.opacity>changes[0].from.opacity&&changes[1].to.opacity<changes[1].from.opacity);
   for(const {from,to} of changes)assert.equal(Math.round((to.offset-from.offset)*light.options.duration),240,'Keep each brightness transition at 240 ms');
   assert.equal(Math.round((changes[0].from.offset+1-changes[1].to.offset)*light.options.duration),300,'The dark hold spans the loop seam for 300 ms');
   assert.equal(Math.round((changes[1].from.offset-changes[0].to.offset)*light.options.duration),480,'The bright hold remains at 480 ms');
   assert.equal(light.frames[0].opacity,light.frames.at(-1).opacity,'No jump at the loop seam');
   map.fire('moveend');await wait(40);assert.equal(pane.querySelector('.kp-tn-selected-hatch'),selectedHatch);assert.equal(selectedHatch.getAttribute('d'),staticPath);assert.equal(effects.length,3,'Map refresh does not replay the pulses');
   app.hidden=true;d.dispatchEvent(new w.Event('visibilitychange'));assert(effects.every(e=>e.cancelled));app.hidden=false;d.dispatchEvent(new w.Event('visibilitychange'));assert.equal(effects.length,6,'A visible selected TN resumes looping');
   map.setZoom(15,{animate:false});await wait(80);assert.equal(pane.querySelector('.kp-tn-selected-hatch'),selectedHatch);assert.equal(Number(pane.querySelector('.kp-tn-selected-fill').getAttribute('stroke-width')),Number(pane.querySelector('.kp-tn-fill').getAttribute('stroke-width')));
   const selectedLayers=[];map.eachLayer(item=>{if(item.options.className==='kp-tn-selection')selectedLayers.push(item);});assert.deepEqual(JSON.parse(JSON.stringify(selectedLayers[0].getLatLngs().map(p=>[p.lat,p.lng]))),tn.path);
   map.closePopup();assert(effects.slice(3).every(e=>e.cancelled),'Deselecting stops the loop');assert.equal(pane.querySelectorAll('.kp-tn-selection,.kp-tn-portal').length,0,'Closing the TN popup clears its range selection');hatch.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));assert.equal(pane.querySelectorAll('.kp-tn-selection').length,1,'Keyboard selection still works on the widened TN input path');map.closePopup();
   const detail=[...d.querySelectorAll('.detail-label')].find(p=>p.textContent.includes('武田山'));assert(detail,'Native TN label is available');detail.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));await wait(40);assert.equal(pane.querySelectorAll('.kp-tn-selection').length,1,'The native TN label selects the same full range');map.closePopup();
   const activeNode=pane.querySelector('.kp-tn-fill'),old=activeNode.getAttribute('stroke-width');selector.value='chugoku';w.eval('drawSelected(false)');map.fire('zoomend');await wait(80);assert(Number(activeNode.getAttribute('stroke-width'))<Number(old),'TN width follows route selection');
   map.setZoom(12,{animate:false});await wait(80);assert(pane.querySelector('.kp-tn-fill'),'TN remains a single mainline overlay when zoomed out');
   assert.deepEqual(app.errors,[]);console.log('PASS single-mainline TN hatching, traffic/plan priority, zoom widths and layer reuse',width);
  }finally{app.close();}
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
