const assert=require('node:assert/strict');
const createHarness=require('./app-harness.cjs');
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function testLocationControls(){
  const app=await createHarness('dist',{width:390,height:844}),w=app.window,doc=w.document,map=app.map;
  const base=[34.4557,132.7252],junction=[34.44916,132.412349];
  const recenter=doc.querySelector('.map-recenter'),follow=doc.querySelectorAll('.map-tool')[1];
  const pans=[],start=map.getCenter();
  map.panTo=point=>{pans.push(Array.from(point));return map;};
  try{
    map.fire('dragstart');app.gps(base);
    assert(start.equals(map.getCenter()),'Manual exploration before the first fix prevents an automatic jump');
    for(let i=0;i<3;i++){app.now+=10000;app.gps(base);}
    assert(doc.querySelector('.next-facility-item'));
    app.now+=60000;app.gps(base,270,1);
    assert.equal(w.KPMAPLocation.getLatest().heading,90,'Brief stops retain the confirmed vehicle heading');
    app.now+=1000;app.gps(base,270,1);
    assert.equal(w.KPMAPLocation.getLatest().heading,null,'Walking cannot extend a stale heading');
    assert.equal(doc.querySelector('.next-facility-item'),null);

    const oldFix=app.callback,oldError=app.gpsError,starts=app.watchStarts;
    app.gpsError({code:3});
    assert.equal(w.KPMAPLocation.getLatest(),null);
    assert.equal(doc.querySelector('.location-direction-arrow'),null,'Remove the stale marker on GPS failure');
    oldFix({timestamp:app.now-1000,coords:{latitude:base[0],longitude:base[1],accuracy:8}});
    assert.equal(w.KPMAPLocation.getLatest(),null,'An outage does not allow an older GPS sample to become current');
    const observer=new w.MutationObserver(()=>{});
    observer.observe(doc.querySelector('.next-facilities'),{childList:true,subtree:true});
    app.gpsError({code:3});app.gpsError({code:2});
    assert.equal(observer.takeRecords().length,0,'Repeated unavailable reports do not rewrite the panel');
    observer.disconnect();
    doc.dispatchEvent(new w.Event('visibilitychange'));
    assert.equal(app.watchStarts,starts,'A recent fix keeps a transient failure from looking like a stale watch');
    recenter.click();recenter.click();
    assert.equal(app.watchStarts,starts+1,'Retry once without interrupting the pending watch');
    assert.deepEqual(pans,[],'Recenter must wait for fresh GPS after a timeout');
    app.now+=1000;
    oldFix({timestamp:app.now,coords:{latitude:base[0],longitude:base[1],accuracy:8}});
    oldError({code:1});
    assert.equal(w.KPMAPLocation.getLatest(),null,'Discard queued fixes from a replaced watch');
    assert(app.watchActive,'A delayed permission error must not cancel a newer watch');
    app.gps(junction,250);
    assert.deepEqual(pans,[junction],'Recenter once at the reacquired position');
    map._animatingZoom=true;recenter.click();
    assert.equal(pans.length,1,'Leaflet would overwrite a pan while zooming');
    map._animatingZoom=false;map.fire('zoomend');
    assert.deepEqual(pans,[junction,junction],'The pending recenter runs when the zoom settles');

    const road=doc.querySelector('#r');
    for(let i=0;i<3;i++){app.now+=10000;app.gps(junction,250);}
    assert.deepEqual(app.summary(),['山陽道','293.1 KP','下り']);
    assert.match(doc.querySelector('.next-facilities').textContent,/五日市IC/);
    road.value='hiroshima';road.dispatchEvent(new w.Event('change'));
    assert.deepEqual(app.summary(),['広島道','17.5 KP','上り'],'Apply the road preference at the junction before the next fix');
    assert.match(doc.querySelector('.next-facilities').textContent,/広島西風新都IC/);
    doc.querySelector('.chip[data-k=sanyo]').click();
    assert.equal(app.summary()[0],'山陽道');
    app.gpsError({code:2});
    pans.length=0;follow.click();
    assert.deepEqual(pans,[],'Follow must not use a failed GPS fix');
    map.fire('dragstart');app.now+=1000;app.gps(base,90,1);
    assert.equal(w.KPMAPLocation.getLatest().heading,null,'Do not reuse the previous road heading after losing GPS');
    assert.deepEqual(pans,[],'Dragging before GPS recovers cancels pending follow and recenter');
    app.gpsError({code:3});follow.click();follow.click();
    app.now+=1000;app.gps(base);
    assert.deepEqual(pans,[],'Turning follow off while waiting cancels the pending recenter');
    app.now+=31000;recenter.click();
    assert.equal(w.KPMAPLocation.getLatest(),null,'Stale fixes are cleared while awaiting a replacement');
    const retries=app.watchStarts;
    doc.dispatchEvent(new w.Event('visibilitychange'));
    assert.equal(app.watchStarts,retries,'Do not replace a pending request on a quick resume');
    app.now+=31000;doc.dispatchEvent(new w.Event('visibilitychange'));
    assert.equal(app.watchStarts,retries+1);
    app.gps(base);
    assert.deepEqual(pans,[base],'A requested recenter survives resuming a suspended watch');
    map.remove();
    assert(!app.watchActive,'Removing the map stops GPS');
    assert.deepEqual(app.errors,[]);
  }finally{app.close();}
}
async function main(){
  await testLocationControls();
  const app=await createHarness('dist'),w=app.window,doc=w.document;
  const start=app.map.getCenter();
  app.map._animatingZoom=true;
  app.gps([34.4557,132.7252]);
  assert(start.equals(app.map.getCenter()),'A fast first fix waits for the initial map zoom');
  app.map._animatingZoom=false;app.map.fire('zoomend');
  assert(Math.abs(app.map.getCenter().lng-132.7252)<.001,'Center the first fix without a pan that can race startup resize');
  const initial=app.watchStarts,clears=app.watchClears;
  const panel=doc.querySelector('#locationPanel'),observer=new w.MutationObserver(()=>{});
  observer.observe(panel,{childList:true,attributes:true,subtree:true,characterData:true});
  const fixes=[],onRoad=e=>fixes.push(e.detail);
  w.addEventListener('kpmap-road-location',onRoad);
  for(let i=0;i<20;i++){app.now+=1000;app.gps([34.4557,132.7252]);}
  assert.equal(fixes.length,20,'Even unchanged positions must publish each road fix');
  assert.equal(w.KPMAPLocation.getLatest().timestamp,app.now);
  assert.equal(observer.takeRecords().length,0,'Do not rewrite the nearest KP panel for identical fixes');
  w.removeEventListener('kpmap-road-location',onRoad);observer.disconnect();
  app.now+=1000;app.gps([34.4557,132.7252],90,25,14);
  assert.match(doc.querySelector('#locationNote').textContent,/14m/,'Accuracy updates even if the KP is unchanged');
  for(const code of [2,3]){
    app.gpsError({code});assert(app.watchActive,'Temporary failure must not cancel GPS');
    assert.equal(app.watchClears,clears);
    app.now+=1000;app.gps([34.4557,132.7252]);
    assert(!doc.querySelector('#locationRoad').textContent.includes('許可'));
  }
  assert.equal(app.watchStarts,initial,'Recovery uses the existing watch');
  app.hidden=true;app.now+=31000;doc.dispatchEvent(new w.Event('visibilitychange'));
  assert.equal(app.watchStarts,initial);
  app.hidden=false;doc.dispatchEvent(new w.Event('visibilitychange'));
  assert.equal(app.watchStarts,initial+1,'Visible stale page restarts a silent watch');
  doc.dispatchEvent(new w.Event('visibilitychange'));
  assert.equal(app.watchStarts,initial+1,'The old fix must not restart a newly registered watch');
  app.gps([34.4557,132.7252]);
  app.gpsError({code:1});assert(!app.watchActive);
  const denied=app.watchStarts;app.now+=31000;doc.dispatchEvent(new w.Event('visibilitychange'));
  assert.equal(app.watchStarts,denied,'Denied permission must not trigger automatic prompt loops');
  doc.querySelector('.map-recenter').click();assert(app.watchActive);
  app.gps([34.4557,132.7252]);

  await app.minute();
  const marker=doc.querySelector('.traffic-event-marker'),date=doc.querySelector('#trafficUpdated').dateTime;
  app.expectedNetworkError=true;app.captureTimeout=true;app.stallNetwork=true;
  doc.querySelector('#trafficRefresh').click();await wait(20);
  assert(doc.querySelector('#trafficRefresh').disabled);assert(app.abortTimeout);
  app.abortTimeout();await wait(30);
  assert(app.abortSignal.aborted,'The request deadline aborts the actual fetch signal');
  assert(!doc.querySelector('#trafficRefresh').disabled,'Aborted requests must release the refresh button');
  assert.equal(doc.querySelector('.traffic-event-marker'),marker,'Timeout preserves existing traffic');
  assert.equal(doc.querySelector('#trafficUpdated').dateTime,date);
  assert(doc.querySelector('#trafficUpdated').classList.contains('is-stale'));
  app.stallNetwork=false;
  const goodFeed=app.feed;app.feed={};doc.querySelector('#trafficRefresh').click();await wait(30);
  assert.equal(doc.querySelector('.traffic-event-marker'),marker,'Malformed successful response must not clear the map');
  app.feed=goodFeed;doc.querySelector('#trafficRefresh').click();await wait(30);
  app.expectedNetworkError=false;
  assert(!doc.querySelector('#trafficUpdated').classList.contains('is-stale'));
  assert.deepEqual(app.errors,[]);app.close();
  console.log('PASS: GPS recovery, follow/recenter cancellation, heading expiry, road changes, stale callbacks, denied permission, traffic abort and retry');
}
main().catch(e=>{console.error(e);process.exit(1);});
