const assert=require('node:assert/strict'),core=require('../traffic-sections.js'),locate=require('../traffic-location.js'),p=require('../traffic-presentation.js'),create=require('./app-harness.cjs');
assert.equal(core.speedLimit({category:'speed',detail:'５０キロ規制'}),50);
assert.equal(core.speedLimit({detail:'区間50'}),50);assert.equal(core.kind({category:'speed',detail:'80km/h'}),'speed');
assert.equal(core.kind({category:'rainCaution',reason:'雨',detail:'雨天注意'}),null,'Rain alone must not invent a speed limit');
assert.equal(core.speedLimit({title:'50KP付近',detail:'工事区間500m'}),null);
for(const detail of ['工事区間50m','区間１００ｍ','工事区間5km','規制区間100KP付近','区間1200m','区間1.5km']){
  assert.equal(core.kind({category:'underRegulation',detail}),null,detail+' must not create a yellow speed restriction');
}
assert.equal(core.speedLimit({detail:'区間５０',title:'五日市IC→広島IC'}),50);
assert.equal(core.speedLimit({detail:'速度規制：８０',title:'広島IC→西条IC'}),80);
assert.equal(core.speedLimit({categoryLabel:'速度規制',detail:'50km'}),50);
assert.equal(core.kind({category:'snowTires'}),'snow');
const mark=kp=>[34+kp*.009,132],marks=Array.from({length:301},(_,i)=>[i/10,...mark(i/10)]),route={marks,segs:[marks.map(x=>x.slice(1))]};
const event=(a,b,title,extra={})=>({road:'R',category:'jam',direction:'下り',title,mapPoint:mark((a+b)/2),mapPath:[mark(a),mark(b)],...extra});
const build=events=>core.build(events,{r:route},{R:'r'},locate,p.distanceKm);
const merged=build([event(3,6,'A→B'),event(6,9,'B→C')]);assert.equal(merged.length,1);assert.equal(merged[0].events.length,2);assert.equal(merged[0].rangeTitle,'A→C');
assert.equal(build([event(3,6,'A→B'),event(7,9,'D→C')]).length,2,'A physical gap stays separate');
assert.equal(build([event(3,6,'A→B'),event(6,9,'B→C',{direction:'上り'})]).length,2,'Opposite carriageways never merge');
assert.equal(build([event(3,6,'A→B',{category:'speed',detail:'50キロ規制'}),event(6,9,'B→C',{category:'speed',detail:'80キロ規制'})]).length,2,'Different speed limits stay separate');
assert.equal(build([event(3,6,'A→B',{category:'snowTires'}),event(6,9,'B→C',{category:'speed',detail:'50キロ規制'})]).length,2);
assert(p.mapRank({category:'jam'})<p.mapRank({category:'accident'}));assert(p.mapRank({category:'ramp',detail:'入口閉鎖'})<p.mapRank({category:'jam'}));
const clustered=p.screenGroups([{category:'accident',mapPoint:[0,0]},{category:'jam',mapPoint:[0,0]}],x=>({x:x[0],y:x[1]}),44);assert.equal(clustered[0][0].category,'jam');
const project=x=>({x:x[1],y:x[0]}),long=[[0,0],[0,1000]];
assert.equal(core.anchors([[0,0],[0,100]],project).length,0);assert.equal(core.anchors([[0,0],[0,200]],project).length,2);
assert.equal(core.anchors(long,project).length,5);const visible=core.anchors(long,project,{south:-1,north:1,west:450,east:550});assert.equal(visible.length,1);assert.equal(visible[0].point[1],520,'Long-range anchors are generated only for visible runs');
// The viewport may cross a block boundary, lie entirely between vertices or
// move back over the same interval. Only the visible anchor subset changes.
const chain=Array.from({length:193},(_,i)=>[Math.sin(i/12),i*65]);
let projected=0;
const lookup=core.anchorIndex(chain,p=>{projected++;return project(p);});
assert.deepEqual(lookup({south:10,north:11,west:0,east:13000}),[]);
assert.equal(projected,0,'Do not project an offscreen interval');
const allAnchors=core.anchors(chain,project);
for(const x of [0,64*65,128*65,192*65,260,2600,64*65]){
 const box={south:-1,north:1,west:x-12,east:x+12};
 const expected=allAnchors.filter(({point:p})=>p[1]>=box.west&&p[1]<=box.east);
 assert(expected.length);assert.deepEqual(lookup(box),expected);
}
assert.equal(projected,chain.length,'Panning only measures distance along the road once');
const magnified=core.anchorIndex(chain,p=>({x:p[1]*2,y:p[0]*2}));
assert(magnified().length>allAnchors.length,'A new zoom changes intermediate spacing');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 for(const width of [390,1280]){
  const app=await create('dist',{width,height:950});
  try{
   const w=app.window,doc=w.document,map=app.map,D=w.eval('D'),q=doc.getElementById('q');
   const pick=()=>{q.value='294';q.dispatchEvent(new w.Event('input',{bubbles:true}));};
   pick();assert(w.eval('pickedKp'));map.fire('click',{latlng:map.getCenter()});assert.equal(w.eval('pickedKp'),null);assert.equal(q.value,'');assert(doc.getElementById('go').disabled&&doc.getElementById('gmap').disabled);assert.equal(w.KPMAPKpRuler.getState().available,false);
   pick();const kp=doc.querySelector('.kplabel');kp.click();assert(w.eval('pickedKp'),'Clicking a KP does not immediately deselect it');
   map.fire('click',{originalEvent:{target:doc.querySelector('.map-tool')}});assert(w.eval('pickedKp'),'Control clicks are not blank-map clicks');
   const common={road:'山陽道',direction:'上り：神戸方面',detail:''};
   const events=[
    {...common,category:'jam',categoryLabel:'渋滞',title:'五日市IC→広島IC',reason:'事故'},
    {...common,category:'jam',categoryLabel:'渋滞',title:'広島IC→西条IC',reason:'交通集中'},
    {...common,category:'snowTires',categoryLabel:'冬用タイヤ規制',title:'五日市IC→西条IC',reason:'雪'},
    {...common,category:'speed',categoryLabel:'速度規制',title:'西条IC→本郷IC',reason:'霧',detail:'５０キロ規制'},
    {...common,category:'accident',categoryLabel:'事故',title:'本郷IC付近',reason:'事故'},
    {...common,category:'jam',categoryLabel:'渋滞',title:'本郷IC付近',reason:'事故',jamLengthKm:7},
    {...common,category:'ramp',categoryLabel:'IC・ランプ規制',title:'広島IC付近',reason:'工事',detail:'入口閉鎖'}
   ];
   app.feed={events,fetchedAt:new Date().toISOString()};await app.minute();await wait(60);
   const alerts=()=>Object.values(map._layers).filter(x=>x.options?.className==='kpmap-traffic-interval-alert');
   assert(alerts().some(x=>x.options.color==='#f57c00'));assert(alerts().some(x=>x.options.color==='#ffd21f'));
   assert(doc.querySelector('.traffic-event-marker .traffic-pin.jam'),'A clustered jam wins over the accident !');assert(doc.querySelector('.traffic-event-marker .traffic-pin.closure'),'IC closure uses the highest-priority closure symbol');
   assert(+map.getPane('trafficPriority0').style.zIndex>+map.getPane('trafficPriority1').style.zIndex);if(map.getPane('trafficPriority2'))assert(+map.getPane('trafficPriority1').style.zIndex>+map.getPane('trafficPriority2').style.zIndex);
   const hit=Object.values(map._layers).find(x=>x.options?.intervalHit&&x.options.trafficCategory==='jam');
   assert(hit.options.interactive&&!hit.options.bubblingMouseEvents);pick();const selection=JSON.stringify(w.eval('pickedKp'));
   const hiroshima=D.sanyo.facilities.find(f=>f.name==='広島IC');hit.fire('click',{latlng:w.L.latLng(hiroshima.lat,hiroshima.lng)});
   assert.equal(JSON.stringify(w.eval('pickedKp')),selection,'A coloured road click does not clear KP');
   const content=map._popup.getContent();for(const text of ['五日市IC','広島IC','西条IC','連続区間','事故','交通集中'])assert(content.includes(text),'Connected details include '+text);
   const stableAlerts=alerts();
   events[1].reason='確認用の変更';events[4].detail='別地点の更新';
   await app.minute();await wait(50);
   const refreshed=alerts();
   assert(refreshed.length===stableAlerts.length&&refreshed.every((layer,i)=>layer===stableAlerts[i]),'Text or unrelated changes preserve interval layers and draw order');
   assert(map._popup?.getContent().includes('確認用の変更'),'Reused geometry still refreshes the open popup');
   map.closePopup();hit.fire('click',{latlng:w.L.latLng(hiroshima.lat,hiroshima.lng)});
   assert(map._popup?.getContent().includes('確認用の変更'),'An existing hit target looks up the new report');
   map.setZoom(13,{animate:false});await wait(60);assert(map._popup?.isOpen(),'Section details survive zoom');
   map.fitBounds(hit.getBounds(),{animate:false,padding:[40,40],maxZoom:11});await wait(80);
   const all=Object.values(map._layers).filter(x=>['traffic-event-marker','traffic-interval-marker'].includes(x.options?.icon?.options?.className));
   for(const endpoint of [hit.getLatLngs()[0],hit.getLatLngs().at(-1)])assert(all.some(marker=>map.latLngToContainerPoint(marker.getLatLng()).distanceTo(map.latLngToContainerPoint(endpoint))<48),'Both displayed interval endpoints have an icon');
   map.setView([hiroshima.lat,hiroshima.lng],16,{animate:false});await wait(80);
   const ranges=[...doc.querySelectorAll('.traffic-interval-marker')];assert(ranges.length>0&&ranges.length<50,'Zoomed long intervals get visible intermediate icons without mounting the whole road');
   map.panBy([1,1],{animate:false});await wait(60);assert(ranges.some(node=>[...doc.querySelectorAll('.traffic-interval-marker')].includes(node)),'Small pans reuse interval marker nodes');
   app.feed={events:[],fetchedAt:new Date().toISOString()};await app.minute();await wait(60);assert.equal(doc.querySelectorAll('.traffic-interval-marker').length,0);assert.equal(doc.querySelectorAll('.kpmap-traffic-interval-hit').length,0);assert(!map._popup?.isOpen(),'Removed reports close section details');assert.deepEqual(app.errors,[]);
  }finally{app.close();}
 }
 console.log('PASS: speed/snow types, connected sections without cross-road/direction/gap merges, KP deselection, closure/jam priority, clickable complete ranges and viewport-scaled endpoints/intermediate marker reuse on phone/PC');
})().catch(e=>{console.error(e);process.exitCode=1;});
