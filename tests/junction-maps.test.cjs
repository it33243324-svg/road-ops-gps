const assert=require('node:assert/strict'),fs=require('node:fs'),create=require('./app-harness.cjs');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const sources=JSON.parse(fs.readFileSync('assets/jct-maps/sources.json'));
 for(const [name,s]of Object.entries(sources)){
  assert.match(s.source,/^https:\/\/www\.w-nexco\.co\.jp\/search\/jct_map\/(chugoku|kansai)\/pdfs\/[a-z_]+\.pdf$/);
  for(const file of [s.image,s.thumb]){assert(fs.statSync('dist'+file).size>1000,name);assert.equal(fs.readFileSync('dist'+file).subarray(8,12).toString(),'WEBP');}
 }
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
    assert.equal(w.KPMAPFacilityDetails.content('sanyo',{...item,point:[34.5,132.5]}).querySelector('.kp-jct-map'),null,'No substitute image for unmatched junctions/IC');
   }
   const f=w.eval('D.sanyo.facilities.find(f=>f.name==="広島JCT")');map.setView([f.lat,f.lng],16,{animate:false});await wait(120);
   const label=[...d.querySelectorAll('.fname')].find(x=>x.textContent===f.name);assert(label);label.click();await wait(20);
   const thumb=d.querySelector('.leaflet-popup .kp-jct-preview'),before=map.getCenter();assert(thumb);thumb.click();
   let dialog=d.querySelector('.kp-jct-dialog');assert(dialog.open);assert.equal(dialog.querySelector('img').getAttribute('src'),sources['広島JCT'].image);assert.equal(dialog.querySelector('.kp-jct-source').href,sources['広島JCT'].source);
   const zoom=dialog.querySelector('[aria-pressed]'),level=map.getZoom(),query=d.querySelector('#facilitySearch');
   for(const key of ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','/','k']){const event=new w.KeyboardEvent('keydown',{key,bubbles:true,cancelable:true});zoom.dispatchEvent(event);assert.equal(event.defaultPrevented,false,'Map does not consume dialog key '+key);}
   assert.equal(map.getZoom(),level,'Map shortcuts are suspended inside the diagram');assert.notEqual(d.activeElement,query);
   zoom.click();assert.equal(zoom.getAttribute('aria-pressed'),'true');assert(dialog.querySelector('.kp-jct-scroll').classList.contains('is-enlarged'));
   dialog.querySelector('img').dispatchEvent(new w.Event('error'));assert(dialog.querySelector('.kp-jct-error'));assert.equal(dialog.querySelector('.kp-jct-source').href,sources['広島JCT'].source);
   dialog.querySelector('.kp-jct-toolbar button:last-child').click();assert.equal(d.querySelector('.kp-jct-dialog'),null);assert.equal(map.getCenter().lat,before.lat);assert.equal(map.getCenter().lng,before.lng);
   thumb.click();dialog=d.querySelector('.kp-jct-dialog');assert(dialog.open);assert.equal(dialog.querySelector('.kp-jct-error'),null);assert(!dialog.querySelector('img').hidden);assert.equal(dialog.querySelector('[aria-pressed]').getAttribute('aria-pressed'),'false');dialog.close();
   assert.deepEqual(app.errors,[]);console.log('PASS official JCT maps: exact matching, popup, enlargement, recovery and close',width);
  }finally{app.close();}
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
