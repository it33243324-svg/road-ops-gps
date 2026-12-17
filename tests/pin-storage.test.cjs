const assert=require('node:assert/strict'),core=require('../pin-plan-core.js'),create=require('./app-harness.cjs');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const draftKey='kpmap.pin.draft.v1',slotsKey='kpmap.pin.slots.v1';
const values={phone:294.2,stand:294.4,start:294.8,end:295.8,distance:300,custom:false};
const snapshot={version:1,roadKey:'sanyo',values};
assert.deepEqual(core.savedPlan(snapshot,['sanyo']),snapshot);
for(const bad of [null,{...snapshot,version:2},{...snapshot,roadKey:'unknown'},{...snapshot,values:{...values,phone:'<script>'}},{...snapshot,values:{...values,end:Infinity}}])assert.equal(core.savedPlan(bad,['sanyo']),null);
let current;
function controls(app){
 const w=app.window,doc=w.document,dialog=doc.getElementById('kpmapPinWindow'),api=w.KPMAPPinPlan;
 Object.defineProperty(w,'innerWidth',{configurable:true,get:()=>app.width});
 const input=(key,value)=>{const el=dialog.querySelector('[data-pin-value="'+key+'"]');el.value=value===null?'':String(value);el.dispatchEvent(new w.Event('input',{bubbles:true}));};
 const fill=rows=>Object.entries(rows).filter(([key])=>key!=='custom').forEach(([key,value])=>input(key,value));
 const slot=n=>dialog.querySelector('[data-pin-slot="'+n+'"]').click();
 const storage=()=>Object.fromEntries(Array.from({length:w.localStorage.length},(_,i)=>{const key=w.localStorage.key(i);return[key,w.localStorage.getItem(key)];}));
 return{w,doc,dialog,api,input,fill,slot,storage};
}
(async()=>{
 for(const width of [390,1280]){
  current=await create('dist',{width,height:950});let c=controls(current);c.api.open();
  assert.equal(c.dialog.querySelector('.kp-pin-slots').parentElement,c.dialog.querySelector('.kp-pin-head'));
  assert.equal(c.api.getState().enabled,true);
  assert.equal(c.doc.querySelectorAll('.kp-pin-toggle,.kp-pin-display').length,0);
  assert(!c.dialog.querySelector('.kp-pin-save'));
  c.fill(values);
  assert.equal(c.dialog.querySelector('[data-pin-slot="1"]').dataset.saved,'true');
  const saved1=c.w.localStorage.getItem(slotsKey);
  assert.equal(JSON.parse(saved1).items[0].roadKey,'sanyo');
  assert(c.dialog.querySelector('.kp-pin-storage-status').textContent.includes('山陽道'));
  assert(c.dialog.querySelector('[data-pin-slot="1"]').title.includes('山陽道'));
  c.input('phone',294.3);assert.equal(JSON.parse(c.w.localStorage.getItem(slotsKey)).items[0].values.phone,294.3,'A changed field instantly overwrites only its active slot');
  assert.equal(JSON.parse(c.w.localStorage.getItem(draftKey)).plan.values.phone,294.3);
  const savedAfterEdit=c.w.localStorage.getItem(slotsKey);
  c.slot(2);assert.equal(c.w.localStorage.getItem(slotsKey),savedAfterEdit,'Selecting an empty slot alone does not save into it');assert.equal(c.api.getState().phone,294.3,'An empty slot leaves the current numbers intact');
  c.dialog.querySelector('[data-distance="custom"]').click();c.input('distance',250);
  c.fill({phone:295.8,stand:295.6,start:295.2,end:294.2});
  c.slot(3);const road=c.dialog.querySelector('.kp-pin-road-select');road.value='hiroshima_iwakuni';road.dispatchEvent(new c.w.Event('change',{bubbles:true}));
  c.fill({phone:0,stand:.2,start:.4,end:1.2});c.dialog.querySelector('[data-distance="200"]').click();
  assert.equal(JSON.parse(c.w.localStorage.getItem(slotsKey)).items.filter(Boolean).length,3);
  current.map.setView([34.8,134.6],14,{animate:false});
  const beforeLoad=c.w.localStorage.getItem(slotsKey);
  c.slot(1);assert.equal(c.w.localStorage.getItem(slotsKey),beforeLoad,'Reading a slot never alters saved contents');assert.equal(c.api.getState().roadKey,'sanyo');
  assert.equal(road.value,'sanyo');assert.equal(c.doc.getElementById('r').value,'sanyo');
  assert(c.dialog.querySelector('.kp-pin-storage-status').textContent.includes('山陽道'));
  assert(c.api.getState().points.every(p=>current.map.getBounds().contains(p.point)),'Loading a slot brings the saved road section into view');
 assert.equal(c.api.getState().phone,294.3);assert.equal(c.api.getState().finish,295.1);assert.equal(c.api.getState().total,1);
  c.slot(2);assert.equal(c.api.getState().distance,250);assert.equal(c.api.getState().directionText,'上り');assert.equal(c.api.getState().finish,294.95);assert(!c.dialog.querySelector('.kp-pin-custom').hidden);
  c.slot(3);assert.equal(c.api.getState().phone,0);assert.equal(c.api.getState().roadKey,'hiroshima_iwakuni');
  assert.equal(road.value,'hiroshima_iwakuni');assert.equal(c.doc.getElementById('r').value,'hiroshima_iwakuni');
  assert(c.dialog.querySelector('.kp-pin-storage-status').textContent.includes('広島岩国道路'));
 assert.equal(c.api.getState().finish,.6);
  c.input('stand',null);const beforeToggle=c.storage();
  c.api.close();const regularLaunch=c.doc.querySelector('.kp-pin-launch');regularLaunch.click();assert(c.dialog.open);assert.equal(c.api.getState().enabled,true);
  regularLaunch.click();await wait(30);assert(!c.dialog.open,'Pressing the launcher again closes the editor and disables its display');
  assert.equal(c.api.getState().enabled,false);assert(c.doc.querySelector('.kp-pin-map-overlay').hidden);
  assert.equal(c.doc.querySelectorAll('.kp-pin-section,.kr-pin-label').length,0);
  assert.equal(c.doc.querySelectorAll('.kp-pin-launch.is-enabled').length,0);
  assert.equal(c.doc.activeElement,regularLaunch);
  assert.equal(c.w.localStorage.getItem(slotsKey),beforeToggle[slotsKey]);
  c.w.document.dispatchEvent(new c.w.Event('visibilitychange'));current.map.fire('zoomend');assert(c.doc.querySelector('.kp-pin-map-overlay').hidden,'Zoom does not restore disabled PIN content');
  const persisted=c.storage();current.close();current=await create('dist',{width,height:950,storageData:persisted});c=controls(current);
  assert.equal(c.api.getState().phone,0);assert.equal(c.api.getState().stand,null);assert.equal(c.api.getState().distance,200);assert.equal(c.api.getState().finish,.6);
  assert.equal(c.api.getState().roadKey,'hiroshima_iwakuni');assert.equal(c.doc.getElementById('r').value,'hiroshima_iwakuni');
  assert.equal(c.api.getState().enabled,false);assert.equal(c.api.getState().selectedSlot,3);assert(!c.dialog.open,'Restoration does not reopen a modal');
  assert(c.doc.querySelector('.kp-pin-map-overlay').hidden);assert.equal(c.doc.querySelectorAll('.kr-pin-label').length,0);
  c.api.open();assert(c.dialog.querySelector('[data-pin-value="stand"]').parentElement.classList.contains('is-empty'));
  c.slot(3);assert.equal(c.api.getState().stand,null,'A field cleared before reload stays cleared in the slot');c.input('stand',.2);
  c.api.close();const fullscreenLaunch=c.doc.querySelector('.map-fullscreen-google').nextElementSibling.querySelector('.kp-pin-launch');fullscreenLaunch.click();await wait(40);assert(c.dialog.open);assert.equal(c.api.getState().enabled,true,'Fullscreen enables the shared editor and display');
  const sections=[...c.doc.querySelectorAll('.kp-pin-section')];assert.equal(sections.length,3);
  assert(sections.every(line=>line.getAttribute('stroke')===c.w.KPMAPPinPlanCore.sectionColors.hiroshima_iwakuni));
  assert.equal(c.doc.querySelectorAll('.kr-pin-label').length,5);
  assert(!c.doc.querySelector('.kp-pin-map-overlay').hidden);assert.equal(c.doc.querySelectorAll('.kp-pin-launch.is-enabled').length,2);
  fullscreenLaunch.click();assert(!c.dialog.open);assert.equal(c.api.getState().enabled,false);assert.equal(c.doc.activeElement,fullscreenLaunch);
  assert.equal(c.doc.querySelectorAll('.kp-pin-section,.kr-pin-label').length,0);
  c.api.open();const writes=current.storageWrites.length;
  c.dialog.querySelector('[data-pin-value="phone"]').focus();c.dialog.querySelector('[data-pin-value="end"]').focus();await wait(30);
  assert.equal(current.storageWrites.length,writes,'Focus and map rendering do not write to storage');
  assert.deepEqual(current.errors,[]);current.close();current=null;
  console.log('PASS regulation persistence',width,': one-piece renamed launchers, combined window/map/slider toggling, automatic restore, three snapshots, roads/custom taper/zero/blanks, hidden overlays/ruler and re-enable');
 }
 for(const options of [
  {storageData:{[draftKey]:'{broken',[slotsKey]:'null'}},
  {storageData:{[draftKey]:JSON.stringify({version:1,plan:{...snapshot,roadKey:'missing'}}),[slotsKey]:JSON.stringify({version:1,items:[{...snapshot,values:{...values,phone:'bad'}},snapshot,null]})}},
  {storageDenied:true}
 ]){
  current=await create('dist',{width:390,...options});const c=controls(current);c.api.open();assert.equal(c.api.getState().distance,300);assert.equal(c.api.getState().phone,null);
  c.fill(values);assert.equal(c.api.getState().finish,295.1);
  if(options.storageDenied)assert(c.dialog.querySelector('.kp-pin-storage-status').textContent.includes('保存できません'));
  else{c.slot(2);assert.equal(c.api.getState().start,294.8);}
  assert.deepEqual(current.errors,[]);current.close();current=null;
 }
 current=await create('dist',{width:390});const quota=controls(current);quota.api.open();
 quota.w.Storage.prototype.setItem=function(){throw new quota.w.DOMException('Full','QuotaExceededError');};
 quota.fill(values);assert.equal(quota.dialog.querySelector('[data-pin-slot="1"]').dataset.saved,'false');
 assert(quota.dialog.querySelector('.kp-pin-storage-status').textContent.includes('保存できません'));assert.equal(quota.api.getState().finish,295.1);assert.deepEqual(current.errors,[]);current.close();current=null;
 console.log('PASS: malformed/unsupported data and denied storage never block editing or falsely claim successful persistence');
})().catch(error=>{current?.close();console.error(error);process.exitCode=1;});
