const assert=require('node:assert/strict'),create=require('./app-harness.cjs');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{for(const width of [390,1280]){const app=await create('dist',{width});try{
 const w=app.window,d=w.document,map=app.map;
 // jsdom does not implement modal dialog methods; facility selection opens one.
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
 w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));};
 const key=(value,target=d.body,extra={})=>{const e=new w.KeyboardEvent('keydown',{key:value,bubbles:true,cancelable:true,...extra});target.dispatchEvent(e);return e;};
 key('/');assert.equal(d.activeElement.id,'facilitySearch');
 key('k',d.activeElement);assert.equal(d.activeElement.id,'facilitySearch','Typing does not switch fields');
 d.activeElement.blur();key('K');assert.equal(d.activeElement.id,'q');d.activeElement.blur();
 key('/',d.body,{isComposing:true});assert.notEqual(d.activeElement.id,'facilitySearch');
 for(const [road,kp,expected]of [['sanyo',300,299.9],['hiroshima_iwakuni',.5,.6]]){
  w.eval(`pickKp(D.${road}.marks.find(m=>m[0]===${kp})[1],D.${road}.marks.find(m=>m[0]===${kp})[2],${kp},null,'${road}')`);
  await wait(60);const e=key('ArrowRight');assert(e.defaultPrevented);assert.equal(w.eval('pickedKp[2]'),expected);key('ArrowLeft');assert.equal(w.eval('pickedKp[2]'),kp);
 }
 w.KPMAPKpRuler.setPlan({roadKey:'hiroshima_iwakuni',active:'a',points:[{key:'a',label:'始点',kp:0,color:'#f00'},{key:'b',label:'終点',kp:1.5,color:'#00f'}],segments:[{type:'parallel',from:0,to:1.5,color:'#0f0'}]});await wait(30);
 const dots=[...d.querySelectorAll('.kr-pin-sections circle')];assert.equal(dots.length,2);assert(Number(dots[0].getAttribute('cx'))<Number(dots[1].getAttribute('cx')),'Regulation pins follow increasing KP to the right on Hiroshima-Iwakuni');
 w.KPMAPKpRuler.setPlan(null);
 d.body.classList.add('kp-pin-modal-open');key('/');assert.notEqual(d.activeElement.id,'facilitySearch');d.body.classList.remove('kp-pin-modal-open');
 const route=w.eval('D.sanyo'),f=route.facilities.find(x=>x.type==='IC');map.setView([f.lat,f.lng],16,{animate:false});await wait(100);
 const label=[...d.querySelectorAll('#m .fname')].find(x=>x.textContent===f.name);assert(label);const selected=w.eval('pickedKp[2]');label.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));await wait(30);
 assert(d.querySelector('.leaflet-popup .kp-facility-detail')?.textContent.includes(f.name));assert.equal(w.eval('pickedKp[2]'),selected,'Opening facility preserves KP');assert.equal(d.getElementById('facilitySearch').value,f.name);map.fire('preclick');assert.equal(d.getElementById('facilitySearch').value,'','Empty-map deselection clears the mirrored facility name');
 map.closePopup();const tn=w.KPMAP_TRAFFIC_LANDMARKS.routes.sanyo.find(x=>x.type==='tunnel');map.setView(tn.point,16,{animate:false});await wait(120);
 const detail=d.querySelector('#m .detail-label');assert(detail);detail.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));await wait(30);assert(d.querySelector('.leaflet-popup .kp-facility-detail'));
 const search=d.getElementById('facilitySearch'),popup=d.querySelector('.kp-facility-detail');assert.equal(search.value,popup.dataset.facilityName);search.value='新しい検索';search.dispatchEvent(new w.Event('input',{bubbles:true}));map.closePopup();assert.equal(search.value,'新しい検索','Closing an old popup preserves a newly typed query');detail.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));await wait(30);assert.notEqual(search.value,'新しい検索');d.querySelector('.kp-facility-search-clear').click();assert.equal(search.value,'');assert.equal(d.querySelector('.kp-facility-detail'),null,'Clear closes the selected facility popup');
 assert.deepEqual(app.errors,[]);console.log('PASS facility popups and guarded shortcuts',width);
 }finally{app.close();}}})().catch(e=>{console.error(e);process.exitCode=1;});
