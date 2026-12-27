const assert=require('node:assert/strict');
const createHarness=require('./app-harness.cjs');
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function main(){
  const app=await createHarness('dist'),doc=app.window.document;
  const marker=Object.values(app.map._layers).find(m=>m.options?.icon?.options?.className==='traffic-event-marker');
  const point=marker.getLatLng();app.gps([point.lat,point.lng],90,0);
  app.map.setZoom(12);await wait(80);
  const card=doc.querySelector('.traffic-card[data-event]');assert(card);
  card.click();await wait(300);
  assert.equal(app.map.getZoom(),14,'A nearby list entry must navigate to its real map point');
  assert(app.map._popup?.isOpen(),'Zoom regrouping must keep the requested traffic details open');
  app.map.setZoom(15);await wait(150);
  assert(app.map._popup?.isOpen(),'An already-open popup must survive marker regrouping');
  app.feed=JSON.parse(JSON.stringify(app.feed));
  const report=app.feed.events.find(event=>event.road==='山陽道');
  report.mapX=Number(report.mapX||0)+1;
  await app.minute();
  const unchangedCard=doc.querySelector('.traffic-card[data-event]');
  assert.equal(unchangedCard,card,'Unchanged list HTML keeps the same card node');
  app.map.closePopup();unchangedCard.click();await wait(100);
  assert(app.map._popup?.isOpen(),'A reused card must target the refreshed event/marker objects');
  assert.deepEqual(app.errors,[]);app.close();
  console.log('PASS: traffic-card navigation, popup preservation across zoom regrouping and current event references on reused cards');
}

async function clusterSelection(){
  const app=await createHarness('dist',{width:390,height:844,offline:true});
  try{
    const {map,window:w}=app,doc=w.document;
    const count=()=>doc.getElementById('trafficCount').textContent;
    const cards=()=>Array.from(doc.querySelectorAll('.traffic-card[data-event]'));
    const location=w.eval('D').sanyo.marks.find(m=>m[0]===294).slice(1);
    app.gps(location);
    assert.equal(count(),'未取得','An initial fetch failure is not zero traffic');
    assert(!doc.getElementById('trafficMeta').textContent.includes('前回'));
    assert(!doc.getElementById('trafficList').textContent.includes('交通情報はありません'));
    const incident={road:'山陽道',category:'accident',categoryLabel:'事故',direction:'上り',detail:''};
    const events=[{...incident,title:'294KP付近'},{...incident,title:'295KP付近'}];
    app.offline=false;app.feed={events,count:2,fetchedAt:new Date(app.now).toISOString()};
    await app.minute();
    map.setView(location,10,{animate:false});await wait(80);
    assert.equal(doc.querySelectorAll('.traffic-event-marker').length,1);
    const target=cards().find(card=>card.textContent.includes('295KP'));
    assert(target);target.click();await wait(300);
    assert.equal(doc.querySelectorAll('.traffic-event-marker').length,2);
    assert(map._popup?.isOpen()&&map._popup.getContent().includes('295KP'),'Zooming a cluster must keep the tapped report, even when it was not first');
    events[1].detail='更新後';events.reverse();await app.minute();
    assert(map._popup?.isOpen()&&map._popup.getContent().includes('更新後'),'A changed report must update the open popup even if reordered');
    events[1].detail='別の事故';await app.minute();
    assert(map._popup?.isOpen()&&map._popup.getContent().includes('295KP'),'Unrelated changes must not close the selected report');
    app.gpsError({code:2});
    assert.equal(count(),'現在地待ち');assert.equal(cards().length,0,'GPS failure must clear distances from the old fix');
    app.now+=1000;app.gps(location);assert.equal(cards().length,2,'Distance cards recover on the next GPS fix');
    events.shift();app.feed.count=1;await app.minute();
    assert(!map._popup?.isOpen(),'Removing the selected report must close its details');
    assert.equal(cards().length,1);assert.deepEqual(app.errors,[]);
  }finally{app.close();}
  console.log('PASS: first-fetch failure, selected cluster member through zoom and refreshed reports, GPS loss and recovery');
}
main().then(clusterSelection).catch(e=>{console.error(e);process.exit(1);});
