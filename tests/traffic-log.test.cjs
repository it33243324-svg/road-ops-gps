const assert=require('node:assert/strict'),fs=require('node:fs'),log=require('../traffic-log.js'),create=require('./app-harness.cjs');
const a={road:'山陽道',category:'jam',categoryLabel:'渋滞',title:'本郷IC付近',direction:'下り',reason:'事故',detail:'7km',jamLengthKm:7};
const state=log.create(),at='2026-12-10T13:00:00Z';assert.equal(state.record([a],at),1);assert.equal(state.entries()[0].action,'initial');assert.equal(state.record([a],at),0);
assert.equal(state.record([{...a,detail:'8km',jamLengthKm:8}],at),1);assert.equal(state.entries().at(-1).action,'change');assert.equal(state.entries().at(-1).previous.detail,'7km');
assert(state.failure(at));assert(!state.failure(at));assert.equal(state.entries().at(-1).action,'error');assert(!state.entries().some(x=>x.action==='clear'),'Failed retrieval is never a clearance');
state.record([],at);assert.deepEqual(state.entries().slice(-2).map(x=>x.action),['recovery','clear']);
for(let i=0;i<510;i++)state.record([{...a,detail:String(i)}],at);assert.equal(state.entries().length,500);assert.equal(log.create(state.save()).entries().length,500);
assert.deepEqual(log.create({version:1,entries:[null,{},'bad']}).entries(),[]);
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 for(const denied of [false,true]){
  let app=await create('dist',{width:390,height:950,storageDenied:denied});
  try{
   let w=app.window,doc=w.document,button=doc.getElementById('trafficLogToggle'),panel=doc.getElementById('trafficLogPanel');
   assert(button&&panel.hidden);assert.equal(button.closest('.traffic-head'),doc.querySelector('.traffic-head'));button.click();assert(!panel.hidden);assert.equal(button.getAttribute('aria-expanded'),'true');
   assert(doc.querySelectorAll('.traffic-log-row').length>0,'Opening shows initial traffic');
   if(denied)assert(panel.textContent.includes('保存できない'));
   app.feed={events:[a],fetchedAt:at};await app.minute();app.feed={events:[{...a,detail:'8km',jamLengthKm:8}],fetchedAt:at};await app.minute();assert(panel.querySelector('[data-action="change"]'));
   app.hidden=true;doc.dispatchEvent(new w.Event('visibilitychange'));app.feed={events:[{...a,detail:'9km',jamLengthKm:9}],fetchedAt:at};await app.minute();assert(w.KPMAPTrafficLog.getEntries().some(x=>x.event?.detail==='9km'),'An active background tab can collect without redrawing its map');
   const valid=app.feed,entries=()=>w.KPMAPTrafficLog.getEntries(),before=entries().length;
   for(const bad of [{events:[null],fetchedAt:at},{events:[],count:1,fetchedAt:at},{events:[],fetchedAt:'2026-12-10T12:59:00Z'}]){
     app.feed=bad;await app.minute();
     assert.equal(entries().length,before+1);assert.equal(entries().at(-1).action,'error','Background collection must never interpret incomplete or stale traffic as a clearance');
   }
   app.feed=valid;await app.minute();assert.equal(entries().at(-1).action,'recovery');
   app.hidden=false;doc.dispatchEvent(new w.Event('visibilitychange'));await wait(50);
   panel.querySelector('select').value='change';panel.querySelector('select').dispatchEvent(new w.Event('change'));assert([...panel.querySelectorAll('.traffic-log-row')].every(x=>x.dataset.action==='change'));
   const saved=denied?null:w.localStorage.getItem(log.storageKey);
   if(saved){
    const count=w.KPMAPTrafficLog.getEntries().length;app.close();app=await create('dist',{width:390,storageData:{[log.storageKey]:saved}});w=app.window;doc=w.document;assert(w.KPMAPTrafficLog.getEntries().length>=count,'Saved history survives browser recreation');
   }
   doc.getElementById('trafficLogToggle').click();panel=doc.getElementById('trafficLogPanel');panel.querySelector('.traffic-log-tools button').click();assert.equal(w.KPMAPTrafficLog.getEntries().length,0);assert.deepEqual(app.errors,[]);
   app.hidden=true;app.stallNetwork=true;const collecting=app.minute();
   assert(app.abortSignal&&!app.abortSignal.aborted);
   app.map.remove();assert(app.abortSignal.aborted,'Map removal stops background collection');await collecting;
   assert.equal(w.KPMAPTrafficLog.getEntries().length,0,'Teardown is not a failed refresh');
  }finally{app.close();}
 }
 const app=await create('dist');try{const version=JSON.parse(fs.readFileSync('dist/version.json'));const label=app.window.document.getElementById('kpmapVersion');assert(label?.closest('.kpmap-brand'));assert.equal(label.title,version.version);assert.equal(label.textContent,version.version);assert.match(label.textContent,/^Ver\.\d+\.\d-β$/);assert.equal(version.number,JSON.parse(fs.readFileSync('app-version.json')).number);assert.deepEqual(app.errors,[]);}finally{app.close();}
 console.log('PASS: bounded persistent initial/new/change/clear log, fetch failures/recovery, denied storage, background capture, filters/clear and decimal beta version beside logo');
})().catch(e=>{console.error(e);process.exitCode=1;});
