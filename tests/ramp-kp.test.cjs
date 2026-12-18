const assert=require('node:assert/strict'),fs=require('node:fs'),create=require('./app-harness.cjs');
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const point=[34.45176850938194,132.54321960117088];
(async()=>{
 if(process.argv.includes('--production')){
  const html=fs.readFileSync('dist/index.html','utf8');
  assert.doesNotMatch(html,/ramp-kp\.(js|css)|B2 520/);
  assert(!fs.existsSync('dist/ramp-kp.js'));assert(!fs.existsSync('dist/ramp-kp.css'));
  console.log('PASS: production build contains no pilot assets');
  return;
 }
 for(const width of [390,1280]){
  const app=await create('dist',{width}),w=app.window,d=w.document,map=app.map;
  try{
   w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
   w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));};
   const q=d.querySelector('#q');q.value='279';q.dispatchEvent(new w.Event('input'));d.querySelector('#go').click();
   const original=w.eval('JSON.stringify(pickedKp)'),storage=app.storageWrites.length,
     plan=JSON.stringify(w.KPMAPPinPlan.getState()),ruler=w.KPMAPKpRuler.getState().baseKp;
   map.setView(point,15,{animate:false});assert.equal(d.querySelector('.kp-ramp-kp-marker'),null);
   const input=d.querySelector('#facilitySearch'),list=d.querySelector('#facilitySearchResults');
   input.value='広島東IC';input.dispatchEvent(new w.Event('input',{bubbles:true}));
   const result=[...list.children].find(e=>e.querySelector('strong').textContent==='広島東IC');assert(result);result.click();
   assert.equal(map.getZoom(),15,'Ordinary facility search retains zoom');
   assert(!d.querySelector('.kp-jct-dialog'),'Only the map label opens the large IC diagram');
   const action=d.querySelector('.kp-facility-search-popup [data-kp-ramp-action]');assert(action);
   action.click();
   assert.equal(map.getZoom(),17);assert(map.getCenter().equals(w.L.latLng(point),1e-10));
   const marker=d.querySelector('.kp-ramp-kp-marker');assert(marker);
   assert.equal(d.querySelectorAll('.kp-ramp-kp-marker').length,1);
   assert.equal(marker.querySelector('.kp-ramp-kp-label').textContent,'B2 520');
   assert(marker.classList.contains('is-selected'));
   const detail=d.querySelector('.kp-ramp-kp-detail');assert(detail);
   assert.match(detail.textContent,/行先：広島東/);assert.match(detail.textContent,/標識の位置（推定）/);
   assert.match(detail.textContent,/149100478/);assert.match(detail.textContent,/2025年5月/);
   assert.match(detail.textContent,/3視点・最大交会角 49.09°/);
   assert.doesNotMatch(detail.textContent,/27480388|454645944|上り|下り|A1-P2|撮影地点|132\.543189/);
   assert(!detail.querySelector('a'));assert.equal(detail.querySelector('strong').textContent,'B2 520');
   let layer;map.eachLayer(l=>{if(l.getElement?.()===marker)layer=l;});
   assert(layer.getLatLng().equals(w.L.latLng(point),1e-10),'The anchor is the board estimate, not the camera position');
   d.querySelector('.kp-ramp-kp-popup .leaflet-popup-close-button').click();
   assert(!d.querySelector('.kp-ramp-kp-detail'));assert(!marker.classList.contains('is-selected'));
   marker.click();assert(d.querySelector('.kp-ramp-kp-detail'),'A normal map click reopens the details');
   map.fire('preclick');assert(!d.querySelector('.kp-ramp-kp-detail'),'An empty-map click closes the ramp selection');
   marker.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter',keyCode:13,bubbles:true}));
   // Leaflet handles Enter on keypress (and emits the marker click).
   marker.dispatchEvent(new w.KeyboardEvent('keypress',{key:'Enter',keyCode:13,charCode:13,bubbles:true}));
   assert(d.querySelector('.kp-ramp-kp-detail'),'Keyboard selection opens the same popup');
   map.setZoom(15,{animate:false});assert(!d.querySelector('.kp-ramp-kp-marker'));assert(!d.querySelector('.kp-ramp-kp-detail'));
   map.setZoom(17,{animate:false});assert(d.querySelector('.kp-ramp-kp-marker'));assert(!d.querySelector('.kp-ramp-kp-detail'));
   const f=w.eval('D.sanyo.facilities.find(x=>x.name==="広島東IC")');
   map.setView([f.lat,f.lng],16,{animate:false});await wait(100);
   const ic=[...d.querySelectorAll('.fname')].find(x=>x.textContent==='広島東IC');assert(ic);ic.click();
   const dialog=d.querySelector('.kp-jct-dialog');assert(dialog?.open);
   assert.match(dialog.querySelector('img').src,/hiroshima_higashi\.webp/);
   const diagramAction=dialog.querySelector('[data-kp-ramp-action]');assert(diagramAction);diagramAction.click();
   assert(!dialog.open);assert(d.querySelector('.kp-ramp-kp-detail'));
   const other=w.KPMAPFacilityDetails.content('sanyo',{name:'広島IC',type:'IC',point},{includeDiagram:false});
   assert(!other.querySelector('[data-kp-ramp-action]'));
   assert.equal(q.value,'279');assert.equal(w.eval('JSON.stringify(pickedKp)'),original);
   assert.equal(w.KPMAPKpRuler.getState().baseKp,ruler);
   assert.equal(JSON.stringify(w.KPMAPPinPlan.getState()),plan);assert.equal(app.storageWrites.length,storage);
   assert.deepEqual(app.errors,[]);
   console.log('PASS: Hiroshima East ramp board, search and official IC dialog, map/keyboard selection, zoom/close, separate mainline and regulation',width);
  }finally{app.close();}
 }
})().catch(error=>{console.error(error);process.exitCode=1;});
