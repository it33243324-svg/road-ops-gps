const assert=require('node:assert/strict'),fs=require('node:fs'),create=require('./app-harness.cjs');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const sources=JSON.parse(fs.readFileSync('assets/jct-maps/sources.json'));
 const icSources=JSON.parse(fs.readFileSync('assets/ic-maps/sources.json'));
 for(const [name,s]of Object.entries(sources)){
  assert.match(s.source,/^https:\/\/www\.w-nexco\.co\.jp\/search\/jct_map\/(chugoku|kansai)\/pdfs\/[a-z_]+\.pdf$/);
  for(const file of [s.image,s.thumb]){assert(fs.statSync('dist'+file).size>1000,name);assert.equal(fs.readFileSync('dist'+file).subarray(8,12).toString(),'WEBP');}
 }
 for(const s of Object.values(icSources))for(const file of [s.image,s.thumb])assert.equal(fs.readFileSync('dist'+file).subarray(8,12).toString(),'WEBP');
 for(const width of [390,1280]){
  const app=await create('dist',{width});try{
   const w=app.window,d=w.document,map=app.map;
   // jsdom has no native top-layer dialog implementation.
   w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
   w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));};
   assert.equal(d.querySelector('.kp-jct-map'),null,'JCT images are not mounted during startup');
   for(const [name,s]of Object.entries(sources)){
    const root=w.KPMAPFacilityDetails.content('sanyo',{name,type:'JCT',point:[34.5,132.5]});
    assert.equal(root.querySelector('.kp-jct-preview img').getAttribute('src'),s.thumb,name);
    assert.equal(root.querySelector('.kp-jct-source').href,s.source,name);
   }
   for(const item of [{name:'広島IC',type:'IC'},{name:'大竹JCT',type:'JCT'},{name:'勝央JCT',type:'JCT'}]){
    const fallback=w.KPMAPFacilityDetails.content('sanyo',{...item,point:[34.5,132.5]});
    assert(!fallback.querySelector('.kp-jct-map img'),'Do not substitute an unrelated diagram');
    assert.equal(fallback.querySelector('.kp-jct-preview').textContent,'周辺地図を見る');
    assert.equal(fallback.querySelector('.kp-jct-source').href,'https://www.openstreetmap.org/#map=17/34.5/132.5');
   }
   const f=w.eval('D.sanyo.facilities.find(f=>f.name==="広島JCT")');map.setView([f.lat,f.lng],16,{animate:false});await wait(120);
   const label=[...d.querySelectorAll('.fname')].find(x=>x.textContent===f.name);assert(label);label.click();await wait(20);
   const thumb=d.querySelector('.leaflet-popup .kp-jct-preview'),before=map.getCenter();assert(thumb);assert(d.querySelector('.kp-jct-dialog')?.open,'Selecting the JCT immediately opens its large diagram');
   assert.equal(thumb.closest('.leaflet-popup').style.display,'none','No second visible popup behind the diagram');
   let dialog=d.querySelector('.kp-jct-dialog');assert(dialog.open);assert.match(dialog.querySelector('.kp-jct-summary').textContent,/山陽道/);assert.match(dialog.querySelector('.kp-jct-summary').textContent,/KP/);assert.equal(dialog.querySelector('img').getAttribute('src'),sources['広島JCT'].image);assert.equal(dialog.querySelector('.kp-jct-source').href,sources['広島JCT'].source);
   const zoom=dialog.querySelector('[aria-pressed]'),level=map.getZoom(),query=d.querySelector('#facilitySearch');
   for(const key of ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','/','k']){const event=new w.KeyboardEvent('keydown',{key,bubbles:true,cancelable:true});zoom.dispatchEvent(event);assert.equal(event.defaultPrevented,false,'Map does not consume dialog key '+key);}
   assert.equal(map.getZoom(),level,'Map shortcuts are suspended inside the diagram');assert.notEqual(d.activeElement,query);
   zoom.click();assert.equal(zoom.getAttribute('aria-pressed'),'true');assert(dialog.querySelector('.kp-jct-scroll').classList.contains('is-enlarged'));
   dialog.querySelector('img').dispatchEvent(new w.Event('error'));assert(dialog.querySelector('.kp-jct-error'));assert.equal(dialog.querySelector('.kp-jct-source').href,sources['広島JCT'].source);
   dialog.querySelector('.kp-jct-toolbar button:last-child').click();assert.equal(d.querySelector('.kp-jct-dialog'),null);assert.equal(map.getCenter().lat,before.lat);assert.equal(map.getCenter().lng,before.lng);
   assert.equal(d.querySelector('.leaflet-popup'),null,'Closing the one large window removes its hidden popup bookkeeping');assert.equal(query.value,'','Closing clears the facility search selection');label.click();dialog=d.querySelector('.kp-jct-dialog');assert(dialog.open);assert.equal(dialog.querySelector('.kp-jct-error'),null);assert(!dialog.querySelector('img').hidden);assert.equal(dialog.querySelector('[aria-pressed]').getAttribute('aria-pressed'),'false');dialog.close();
   for(const name of Object.keys(icSources)){
    const facility=w.eval('Object.values(D).flatMap(road=>road.facilities)').find(x=>x.name===name),s=icSources[name];assert(facility);map.setView([facility.lat,facility.lng],16,{animate:false});await wait(120);
    const marker=[...d.querySelectorAll('.fname')].find(x=>x.textContent===name);assert(marker);marker.click();await wait(20);
    const preview=d.querySelector('.leaflet-popup .kp-jct-preview');assert.equal(preview.querySelector('img').getAttribute('src'),s.thumb);assert(d.querySelector('.leaflet-popup .kp-jct-source').textContent.includes(s.credit));
    assert.equal(preview.closest('.leaflet-popup').style.display,'none');const modal=d.querySelector('.kp-jct-dialog');assert(modal.open,'Selecting the IC immediately opens its large diagram');assert.equal(modal.querySelector('img').getAttribute('src'),s.image);assert.equal(modal.querySelector('.kp-jct-source').href,s.source.endsWith('.pdf')?s.source:s.page);assert(modal.querySelector('.kp-jct-source').textContent.includes(s.credit));modal.close();map.closePopup();
   }
   const target=w.eval('D.sanyo.facilities.find(f=>f.name==="広島IC")');
   map.setView([target.lat,target.lng],16,{animate:false});await wait(100);
   const center=map.getCenter(),beforeLayers=Object.keys(map._layers).length;
   const localRoot=w.KPMAPFacilityDetails.content('sanyo',target);
   const localPopup=w.L.popup({autoPan:false}).setLatLng([target.lat,target.lng]).setContent(localRoot).openOn(map);
   const fallbackDialog=d.querySelector('.kp-jct-dialog');assert(fallbackDialog.open);
   assert.match(fallbackDialog.querySelector('#kpJctTitle').textContent,/広島IC 周辺地図/);
   assert.equal(fallbackDialog.querySelector('.kp-jct-local-map').hidden,false);
   assert(fallbackDialog.querySelector('.kp-jct-local-map img').src.includes('tile.openstreetmap.jp'));
   assert(fallbackDialog.querySelector('.kp-jct-scroll>img').hidden);assert(map.getCenter().equals(center));
   assert.equal(Object.keys(map._layers).length,beforeLayers+1,'Only the facility popup touches the main map');
   fallbackDialog.close();assert(!map.hasLayer(localPopup));assert.equal(Object.keys(map._layers).length,beforeLayers);
   for(const name of ['宮島スマートIC','宮島SAスマートIC','宮島SASIC'])assert(w.KPMAPFacilityDetails.content('sanyo',{name,type:'SIC',point:[34.4,132.4]}).querySelector('.kp-jct-map'));
   assert.equal(w.KPMAPFacilityDetails.content('sanyo',{name:'宮島SA',type:'SA',point:[34.4,132.4]}).querySelector('.kp-jct-map'),null,'Plain SA labels do not inherit the smart-IC diagram');
   assert.deepEqual(app.errors,[]);console.log('PASS official JCT maps: exact matching, popup, enlargement, recovery and close',width);
  }finally{app.close();}
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
