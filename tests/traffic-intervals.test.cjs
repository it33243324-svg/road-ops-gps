const assert=require('node:assert/strict'),fs=require('node:fs');
const locate=require('../traffic-location.js'),presentation=require('../traffic-presentation.js'),create=require('./app-harness.cjs');
const length=path=>path.slice(1).reduce((n,p,i)=>n+presentation.distanceKm(path[i],p),0);
// Bent road with 100m KP steps: geometry may run in either direction.
const marks=Array.from({length:31},(_,i)=>[i/10,34+Math.min(i,15)*.0009,132+Math.max(i-15,0)*.0011]);
const head=marks[15].slice(1),forward={marks,segs:[marks.map(m=>m.slice(1))]},reversed={marks,segs:[forward.segs[0].slice().reverse()]};
for(const route of [forward,reversed])for(const direction of ['up','down']){
 const result=locate.reportedJamPath(route,head,.8,direction);assert(result&&!result.truncated);assert(Math.abs(length(result.path)-.8)<.00001);
 assert.deepEqual(result.path[0],head);const tail=result.path.at(-1);
 if(direction==='down')assert(tail[0]<head[0]&&Math.abs(tail[1]-head[1])<1e-8,'Downbound congestion extends toward smaller KP');
 else assert(tail[1]>head[1]&&Math.abs(tail[0]-head[0])<1e-8,'Upbound congestion extends toward larger KP');
}
const clipped=locate.reportedJamPath(forward,head,8,'down');assert(clipped.truncated);assert.deepEqual(clipped.path.at(-1),marks[0].slice(1));
for(const [km,direction]of [[undefined,'down'],[0,'down'],[-1,'up'],[Infinity,'down'],[501,'up'],[1,null]])assert.equal(locate.reportedJamPath(forward,head,km,direction),null);
assert.equal(locate.reportedJamPath(forward,[35,133],1,'down'),null,'An off-road reference cannot produce a road interval');
for(const point of [null,[],[NaN,132],[34,Infinity],[91,132]])assert.equal(locate.reportedJamPath(forward,point,1,'down'),null);
const gap={marks,segs:[forward.segs[0].slice(0,8),forward.segs[0].slice(15)]};
const stopped=locate.reportedJamPath(gap,marks[19].slice(1),8,'down');assert(stopped?.truncated);assert.deepEqual(stopped.path.at(-1),marks[15].slice(1),'Do not jump over missing road geometry');

async function adaptedFixture(){
 const handler=require('../api/traffic.js'),original=global.fetch,fixture=JSON.parse(fs.readFileSync(__dirname+'/fixtures/jam-hongo-2026-12-10.json'));
 let status,body;try{global.fetch=async()=>({ok:true,json:async()=>fixture});await handler({method:'GET'},{setHeader(){},status(value){status=value;return this;},json(value){body=value;return this;}});}finally{global.fetch=original;}
 assert.equal(status,200);assert.equal(body.events[0].jamLengthKm,8,'The real upstream distance survives the API adapter');return body;
}
async function checkIntervalRefresh(){
 const app=await create('dist',{width:390,height:844}),{map,window:w}=app,doc=w.document;
 const waitFrame=()=>new Promise(resolve=>w.requestAnimationFrame(()=>w.requestAnimationFrame(resolve)));
 const marker=(kind='event')=>Object.values(map._layers).find(m=>m.options?.icon?.options?.className==='traffic-'+kind+'-marker');
 const size=kind=>marker(kind).options.icon.options.iconSize[0];
 const hit=()=>Object.values(map._layers).find(line=>line.options?.intervalHit);
 const stale=()=>doc.querySelector('#trafficUpdated').classList.contains('is-stale');
 const meta=()=>doc.querySelector('#trafficMeta').textContent;
 try{
   const snow={road:'山陽道',category:'snowTires',categoryLabel:'冬用タイヤ規制',title:'五日市IC→西条IC',direction:'上り：神戸方面',reason:'雪'};
   const fetchedAt=new Date(app.now).toISOString(),feed={events:[snow],fetchedAt,count:1};
   app.feed=feed;await app.minute();map.setView(marker().getLatLng(),13,{animate:false});await waitFrame();
   const phoneSize=size();assert.equal(phoneSize,size('interval'));
   app.width=844;app.height=390;map.invalidateSize({animate:false});await waitFrame();
   assert(size()>phoneSize);assert.equal(size(),size('interval'),'Primary and interval pins must rescale together on resize without a zoom');
   const pin=marker('interval');
   snow.categoryLabel='冬用タイヤ規制中';await app.minute();await waitFrame();
   assert.equal(marker('interval'),pin);
   assert(pin.getElement().title.includes(snow.categoryLabel));
   assert.equal(pin.getElement().querySelector('.traffic-pin').getAttribute('aria-label'),snow.categoryLabel);
   const line=hit(),original=marker();
   line.fire('click',{latlng:original.getLatLng()});
   assert(map._popup.getContent().includes('NEW'));
   app.expectedNetworkError=true;
   for(const bad of [
     {...feed,events:[null]}, {...feed,events:[{...snow,title:' '}]},
     {...feed,events:[]}, {...feed,count:0,events:[],fetchedAt:'invalid'},
     {...feed,count:0,events:[],fetchedAt:new Date(app.now-1000).toISOString()}
   ]){
     app.feed=bad;await app.minute();assert(stale());
     assert.equal(doc.getElementById('trafficUpdated').dateTime,fetchedAt);
     assert.equal(marker(),original);assert.equal(hit(),line,'Invalid or old snapshots never clear a live restriction');
     assert(map._popup.isOpen());
   }
   app.expectedNetworkError=false;app.feed=feed;app.offline=true;app.now+=600000;await app.minute();await waitFrame();
   assert(!map._popup.getContent().includes('NEW'),'An open interval popup expires badges even while offline');
   assert(stale()&&meta().includes('失敗'),'Badge expiry must not overwrite the stale warning');
   map.setZoom(16,{animate:false});await waitFrame();
   assert(stale()&&meta().includes('失敗'),'Zooming must not overwrite the stale warning');
   app.offline=false;await app.minute();assert(!stale()&&!meta().includes('失敗'));
   const speed={...snow,category:'speed',categoryLabel:'速度規制',detail:'５０キロ規制'};
   app.feed={events:[snow,speed],count:2,fetchedAt};await app.minute();
   assert(map._popup.isOpen()&&map._popup.getContent().includes('50キロ規制'),'New restrictions at the clicked location must appear without a second tap');
   const jam={...snow,category:'jam',categoryLabel:'渋滞',title:'294KP付近',jamLengthKm:8,detail:'8km'};
   app.feed={events:[jam],count:1,fetchedAt};await app.minute();
   const tail=hit().getLatLngs().at(-1);
   map.setView(tail,15,{animate:false});await waitFrame();
   hit().fire('click',{latlng:tail});assert(map._popup.getContent().includes('8km'));
   jam.jamLengthKm=2;jam.detail='2km';await app.minute();
   assert(hit().getLatLngs().at(-1).distanceTo(tail)>5000);
   assert(!map._popup?.isOpen(),'A shortened jam must not leave a popup several kilometres past its new end');
   hit().fire('click',{latlng:hit().getLatLngs()[0]});assert(map._popup.getContent().includes('2km'));
   app.feed={events:[],count:0,fetchedAt:new Date(app.now).toISOString()};await app.minute();await waitFrame();
   assert(!hit()&&!marker()&&!marker('interval')&&!map._popup?.isOpen(),'A valid empty feed still clears the map');
   assert.deepEqual(app.errors,[]);
 }finally{app.close();}
}
(async()=>{
 await checkIntervalRefresh();
 console.log('PASS: consistent traffic pin sizes and labels, malformed feed protection, stale warning and interval popup badge expiry');
 const feed=await adaptedFixture();
 for(const width of [390,1280]){
  const app=await create('dist',{width,height:950});
  try{
   const w=app.window,doc=w.document,map=app.map,D=w.eval('D'),byName={'山陽道':'sanyo','中国道':'chugoku','広島道':'hiroshima','広島岩国道路':'hiroshima_iwakuni'};
   const spatial=require('../map-spatial.js');
   for(const route of Object.values(D))for(const direction of ['up','down']){
    const start=route.marks[Math.floor(route.marks.length/2)].slice(1),result=locate.reportedJamPath(route,start,.3,direction);
    assert(result&&!result.truncated,'Every supported road can orient a short jam');assert(Math.abs(length(result.path)-.3)<.001);
    const first=spatial.nearestKp(route,result.path[0]).value,last=spatial.nearestKp(route,result.path.at(-1)).value;
    assert(direction==='down'?last<first:last>first,'Tail follows the upstream KP direction on every road');
   }
   const jam=JSON.parse(JSON.stringify(feed.events[0]));
   locate.resolveEvents([jam],D,w.KPMAP_TRAFFIC_LANDMARKS,byName);
   assert(jam.mapPoint);assert.equal(jam.mapPathSource,'reported-jam-length');assert.equal(jam.mapPathApproximate,true);assert.equal(jam.mapQuality,'estimated-interval');
   assert(Math.abs(length(jam.mapPath)-8)<.001,'The Hongo report now draws eight kilometres along the real road');
   assert(spatial.nearestKp(D.sanyo,jam.mapPath.at(-1)).value<spatial.nearestKp(D.sanyo,jam.mapPath[0]).value);
   const markerOnly=[{...feed.events[0],jamLengthKm:undefined},{...feed.events[0],direction:''},{...feed.events[0],title:'未登録のIC付近'},{...feed.events[0],category:'closed',jamLengthKm:8}];
   locate.resolveEvents(markerOnly,D,w.KPMAP_TRAFFIC_LANDMARKS,byName);for(const event of markerOnly)assert.equal(event.mapPath,undefined,'Unknown length/location/direction and point-only closures never fabricate a range');
   const closure={road:'山陽道',category:'closed',categoryLabel:'通行止',title:'本郷IC→河内IC',direction:'下り：山口方面',reason:'test-only closure',detail:''};
   app.feed={...feed,count:feed.events.length+1,events:[closure,...feed.events]};await app.minute();
   const alerts=[...doc.querySelectorAll('.kpmap-traffic-interval-alert')];assert.equal(alerts.length,2,'Both a reported-length jam and a named closure interval are painted');
   const pane=map.getPane('trafficIntervalPane');assert.equal(pane.style.pointerEvents,'none');assert.equal(pane.style.zIndex,w.getComputedStyle(map.getPane('overlayPane')).zIndex||'400','Keep normal-road priority');
   const colored=()=>Object.values(map._layers).filter(x=>x.options?.className==='kpmap-traffic-interval-alert');
   assert.deepEqual(colored().map(x=>x.options.trafficCategory),['jam','closed'],'Closure strokes retain overlap priority');
   assert.deepEqual(colored().map(x=>x.options.color),['#e83d45','#17191e'],'Jams fade to red and closures to black');
   const bases=Object.values(map._layers).filter(x=>x.options?.className==='kpmap-traffic-interval-road');
   assert.equal(bases.find(x=>x.options.trafficCategory==='jam').options.color,D.sanyo.color,'Jam alternates road colour and red');
   assert.equal(bases.find(x=>x.options.trafficCategory==='closed').options.color,D.sanyo.color,'Closure alternates road colour and black');
   const geometry=line=>line.getLatLngs().map(p=>[p.lat,p.lng]);
   const pixels=line=>{const points=line.getLatLngs().map(p=>map.project(p,map.getZoom()));return points.slice(1).reduce((n,p,i)=>n+p.distanceTo(points[i]),0);};
   w.L.Browser.any3d=true;map._zoomAnimated=false;map.options.zoomAnimation=false;
   map.setView(jam.mapPoint,14,{animate:false});assert(Math.abs(length(geometry(colored()[0]))-9.2)<.002,'Normal display extends the reported 8km by 15%');
   const stable=[...doc.querySelectorAll('.kpmap-traffic-interval-alert')];
   for(const zoom of [8,10,12.6,14,16,19]){
    map.setZoom(zoom,{animate:false});
    for(const line of colored())assert(pixels(line)>=70,'Alert spans remain noticeable at every tested zoom');
    assert(length(geometry(colored()[0]))>=9.19,'Zooming never shortens this jam below its padded report');
    assert.deepEqual([...doc.querySelectorAll('.kpmap-traffic-interval-alert')],stable,'Zoom changes reuse effects instead of restarting them');
   }
   assert(doc.querySelector('.traffic-pin.jam'));assert(doc.querySelector('.traffic-pin.closure'),'Existing traffic icons stay visible');
   for(const marker of Object.values(map._layers).filter(x=>x.getPopup?.()))if(marker.getPopup()?.getContent?.().includes?.('渋滞'))assert(marker.getPopup().getContent().includes('8km'),'Popup includes the reported length');
   const unchanged=colored().map(line=>line.getLatLngs());
   map.setZoom(16,{animate:false});const selectedWidth=colored()[0].options.weight;
   assert(colored().every((line,i)=>line.getLatLngs()===unchanged[i]),'Do not rewrite unchanged section coordinates when only zoom changes');
   const road=doc.getElementById('r');road.value='chugoku';road.dispatchEvent(new w.Event('change'));assert(colored()[0].options.weight<selectedWidth,'Road widths still follow selection and zoom');
   const same=[...doc.querySelectorAll('.kpmap-traffic-interval-alert')];await app.minute();assert.deepEqual([...doc.querySelectorAll('.kpmap-traffic-interval-alert')],same,'Unchanged traffic does not rebuild interval effects');
   map.setZoom(16,{animate:false});app.feed={...feed,events:[{...feed.events[0],jamLengthKm:3,detail:'3km'}]};await app.minute();assert.equal(colored().length,1);assert(Math.abs(length(geometry(colored()[0]))-3.45)<.002,'Length changes update the padded painted extent');
   app.feed.events[0].jamLengthKm=5;app.feed.events[0].detail='5km';await app.minute();
   assert(Math.abs(length(geometry(colored()[0]))-5.75)<.002,'A changed length invalidates the trace even when the section ID is unchanged');
   app.feed={...feed,events:[{...feed.events[0],category:'closed',jamLengthKm:undefined,detail:''}]};await app.minute();assert.equal(colored().length,1);assert(pixels(colored()[0])>=70,'A known point without range gets a visible local reference highlight');
   const beforeZoom=length(geometry(colored()[0]));
   map.setZoom(14,{animate:false});
   assert(length(geometry(colored()[0]))>beforeZoom*3.9,'Point highlights still expand to their minimum span after zooming out');
   const intervals=['本郷IC→河内IC','新見IC→徳地IC','広島北IC→広島JCT','廿日市IC→廿日市JCT'];
   app.feed={...feed,count:intervals.length,events:Object.keys(byName).map((road,i)=>({...closure,road,title:intervals[i]}))};
   await app.minute();
   for(const [road,key] of Object.entries(byName)){
     const layers=Object.values(map._layers).filter(x=>x.options?.trafficRoad===road);
     const line=type=>layers.find(x=>x.options.className==='kpmap-traffic-interval-'+type);
     assert.equal(line('road')?.options.color,D[key].color,road+' uses its own colour');
     assert.equal(line('alert')?.options.color,'#17191e',road+' closure flashes black');
   }
   app.feed={...feed,count:0,events:[]};await app.minute();assert.equal(doc.querySelectorAll('.kpmap-traffic-interval-alert').length,0,'Cleared traffic removes its colored road interval');assert.deepEqual(app.errors,[]);
  }finally{app.close();}
 }
 console.log('PASS: real Hongo 8km API-to-map regression, physical upstream inference, 15% display padding and minimum screen span across zooms 8–19, point reference highlights, gaps/limits, retained effects/icons, updates and clearing on phone/PC');
})().catch(e=>{console.error(e);process.exitCode=1;});
