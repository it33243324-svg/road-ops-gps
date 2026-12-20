const assert=require('node:assert/strict'),fs=require('node:fs'),create=require('./app-harness.cjs');
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const records=[
 ['A 300',[34.45090210977018,132.5445726250845],27480388,'2026年5月','2視点・交会角 79.69°','接続：E2上り入口'],
 ['A2 560',[34.4509522307,132.5444379773],27944980,'2026年5月','3視点・最大交会角 78.43°','行先：福山・岡山・広島空港方面'],
 ['A2 580',[34.4509426621,132.5446585063],27944980,'2026年5月','3視点・最大交会角 89.44°','行先：福山・岡山・広島空港方面'],
 ['A2 600',[34.4509209269,132.5448767546],27944980,'2026年5月','3視点・最大交会角 80.84°','行先：福山・岡山・広島空港方面'],
 ['A2 620',[34.4508882295,132.5450922369],27944980,'2026年5月','2視点・交会角 65.22°','行先：福山・岡山・広島空港方面'],
 ['A2 640',[34.4508456696,132.5453037246],27944980,'2026年5月','2視点・交会角 31.43°','行先：福山・岡山・広島空港方面'],
 ['A2 660',[34.4507870501,132.5455179448],27944980,'2026年5月','3視点・最大交会角 84.05°','行先：福山・岡山・広島空港方面'],
 ['A2 680',[34.4507190159,132.5457222917],27944980,'2026年5月','3視点・最大交会角 77.38°','行先：福山・岡山・広島空港方面'],
 ['A2 700',[34.4506400037,132.5459209128],27944980,'2026年5月','3視点・最大交会角 73.16°','行先：福山・岡山・広島空港方面'],
 ['A2 720',[34.4505498224,132.5461132066],27944980,'2026年5月','3視点・最大交会角 71.03°','行先：福山・岡山・広島空港方面'],
 ['A2 740',[34.450470079,132.5462894429],27944981,'2026年5月','3視点・最大交会角 83.96°','行先：福山・岡山・広島空港方面'],
 ['B1 520',[34.4519614879,132.5421761856],149100478,'2025年5月','2視点・交会角 48.95°','行先：広島東'],
 ['B2 380',[34.45157038606686,132.5447116814169],149100478,'2025年5月','2視点・交会角 43.71°','行先：広島東'],
 ['B2 480',[34.45177475970786,132.54365131806495],149100478,'2025年5月','2視点・交会角 40.20°','行先：広島東'],
 ['B2 500',[34.45176487244098,132.5434342987233],149100478,'2025年5月','3視点・最大交会角 67.20°','行先：広島東'],
 ['B2 520',[34.45176850938194,132.54321960117088],149100478,'2025年5月','3視点・最大交会角 49.09°','行先：広島東'],
 ['B2 540',[34.4517837603,132.5430035155],149100478,'2025年5月','2視点・交会角 58.09°','行先：広島東'],
 ['B2 560',[34.451808047,132.5428116943],149100478,'2025年5月','2視点・交会角 60.54°','行先：広島東'],
 ['B2 580',[34.4518492583,132.5426015139],149100478,'2025年5月','3視点・最大交会角 88.81°','行先：広島東'],
 ['B2 600',[34.4518992772,132.542389254],149100478,'2025年5月','2視点・交会角 83.62°','行先：広島東']
];
const incoming=require('./fixtures/hiroshima-east-ramp-31.json');
assert.equal(incoming.length,31);
const seriesOf=label=>label.slice(0,label.lastIndexOf(' '));
const order=['A','A1','A2','B1','B2','C1','C2','1号','2号','3号','4号'];
records.push(...incoming.map(x=>[x.label,[x.estimate.lat,x.estimate.lon],Number(x.way_id),'保存画像で照合',
  x.view_count+'視点・'+(x.view_count>2?'最大':'')+'交会角 '+x.crossing_angle_deg.toFixed(2)+'°','行先：'+x.direction]));
const next=require('./fixtures/hiroshima-east-ramp-63.json');
const loop=require('./fixtures/hiroshima-east-a2-loop.json');
assert.equal(loop.length,12);
assert.equal(loop.filter(x=>x.label_status==='interpolated').length,6);
const additional=[...next,...loop];
const nextByLabel=new Map(additional.map(x=>[x.label,x]));
assert.equal(next.length,63);
assert.deepEqual(Object.fromEntries(['read','number_inferred','interpolated'].map(status=>
 [status,next.filter(x=>x.label_status===status).length])),{read:47,number_inferred:3,interpolated:13});
const directions=Object.fromEntries(incoming.filter(x=>/^[1-4]号$/.test(seriesOf(x.label))).map(x=>[seriesOf(x.label),x.direction]));
const byLabel=new Map([...incoming,...next].map(x=>[x.label,x]));
for(const x of next.filter(x=>x.label_status==='interpolated')){
 const a=byLabel.get(x.from_label),b=byLabel.get(x.to_label);
 assert(a&&b);
 assert.equal(a.way_id,x.way_id);assert.equal(b.way_id,x.way_id);
 assert.equal(seriesOf(a.label),seriesOf(x.label));assert.equal(seriesOf(b.label),seriesOf(x.label));
 assert.equal(a.label_status,'read');assert.equal(b.label_status,'read');
 assert.equal(x.view_count,0);
}
directions.A2='福山・岡山・広島空港方面';
for(const row of loop.filter(x=>x.label_status==='interpolated')){
 for(const endpoint of [row.from_label,row.to_label]){
  assert(loop.some(x=>x.label===endpoint&&x.label_status==='read')||records.some(r=>r[0]===endpoint));
 }
}
records.push(...additional.map(x=>[x.label,[x.estimate.lat,x.estimate.lon],Number(x.way_id),
 x.label_status==='read'?'保存画像で板面を判読':x.label_status==='number_inferred'?'保存写真で板位置を照合（番号未判読）':'道路上補間（参考点）',
 x.view_count?x.view_count+'視点':'補間の根拠：'+x.from_label+'〜'+x.to_label,'行先：'+directions[seriesOf(x.label)]]));
records.sort((a,b)=>order.indexOf(seriesOf(a[0]))-order.indexOf(seriesOf(b[0]))||
 Number(a[0].split(' ').at(-1))-Number(b[0].split(' ').at(-1)));
assert.equal(new Set(records.map(r=>r[0])).size,126);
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
   map.setView([34.4511,132.54415],17,{animate:false});
   const g=d.querySelector('#gmap');assert(g.disabled);
   d.querySelector('.kp-ramp-kp-marker').click();assert(!g.disabled);
   d.querySelector('.kp-ramp-kp-popup .leaflet-popup-close-button').click();assert(g.disabled);
   const q=d.querySelector('#q');q.value='279';q.dispatchEvent(new w.Event('input'));d.querySelector('#go').click();
   const original=w.eval('JSON.stringify(pickedKp)'),storage=app.storageWrites.length,
     plan=JSON.stringify(w.KPMAPPinPlan.getState()),ruler=w.KPMAPKpRuler.getState().baseKp;
   const center=[34.4511,132.54415];
   const markers=()=>[...d.querySelectorAll('.kp-ramp-kp-marker')];
   const list=d.querySelector('#facilitySearchResults'),input=d.querySelector('#facilitySearch');
   const openSearch=()=>{
    input.value='広島東IC';input.dispatchEvent(new w.Event('input',{bubbles:true}));
    const result=[...list.children].find(e=>e.querySelector('strong').textContent==='広島東IC');assert(result);result.click();
    assert(!d.querySelector('.kp-jct-dialog'));
    assert(d.querySelector('.kp-facility-search-popup .kp-jct-preview'));
    return d.querySelector('.kp-facility-search-popup');
   };
   const action=(root,series)=>{
    const buttons=[...root.querySelectorAll('[data-kp-ramp-action]')];
    assert.deepEqual(buttons.map(b=>b.dataset.kpRampAction),[...order,'']);
    assert.deepEqual(buttons.map(b=>b.textContent),[...order,'全体']);
    buttons.find(b=>b.dataset.kpRampAction===series).click();
    assert(map.getZoom()>=16);
    const picked=markers().filter(m=>m.classList.contains('kp-ramp-active'));
    assert.equal(picked.length,records.filter(r=>seriesOf(r[0])===series).length,series);
    map.eachLayer(l=>{
      if(l.options?.rampWay&&!l.options.rampEdge)
        assert.equal(l.options.weight,l.options.rampSeries===series?9:6);
    });
   };
   const verify=([label,point,way,observed,angle,destination])=>{
    const detail=d.querySelector('.kp-ramp-kp-detail');assert(detail);
    assert.equal(detail.querySelector('strong').textContent,label);
    const row=nextByLabel.get(label),interpolated=row?.label_status==='interpolated';
    if(interpolated){
     assert.match(detail.textContent,/標識の実在と板位置は写真未確認/);
     assert.doesNotMatch(detail.textContent,/標識の位置（推定）|保存画像で|保存写真で|視点/);
    }
    if(row?.label_status==='number_inferred')assert.match(detail.textContent,/番号は推定/);
    for(const item of [String(way),observed,angle,destination,...(interpolated?[]:['標識の位置（推定）'])])assert(detail.textContent.includes(item),item);
    assert.doesNotMatch(detail.textContent,/454645944|A1-P2|撮影地点|132\.543189/);
    assert.equal(detail.textContent.includes('約14m'),['A2 340','A2 360','A2 380','A2 420','A2 440'].includes(label));
    if(label==='B2 500')assert.match(detail.textContent,/裏側からの同一支柱の照合.*独立した位置推定/);
    if(label==='A2 580')assert.match(detail.textContent,/壁継ぎ目側の板だけ/);
    if(label==='A2 720')assert.match(detail.textContent,/OpenStreetMap way 27944980.*板は27944980側/);
    if(label==='A2 740')assert.match(detail.textContent,/OpenStreetMap way 27944981/);
    if(label==='B1 520')assert.doesNotMatch(detail.textContent,/B2 520|27944971/);
    if(label!=='A 300')assert.doesNotMatch(detail.textContent,/上り|下り|入口|出口/);
    assert(!detail.querySelector('a,img'));
    assert(!detail.querySelector('button'));
    const google=d.querySelector('#gmap');
    assert(!google.disabled);
    assert(d.querySelector('.map-fullscreen-action span').textContent.includes(label));
    assert(google);
    const previous=w.open,opened=[];
    w.open=(...args)=>opened.push(args);
    try{google.click();d.querySelector('.map-fullscreen-google').click();}finally{w.open=previous;}
    assert.equal(opened.length,2);assert.equal(opened[0][0],opened[1][0]);
    const url=new URL(opened[0][0]);
    assert.equal(url.origin,'https://www.google.com');
    assert.equal(url.searchParams.get('query'),point.join(','));
    assert.deepEqual([...url.searchParams.keys()],['api','query']);
    assert.equal(google.title.includes('道路上補間'),interpolated);
    assert.equal(detail.textContent.includes('数字と板位置は確認済み。接頭辞は推定。'),label==='B2 460');
    const selected=markers().filter(m=>m.classList.contains('is-selected'));
    assert.equal(selected.length,1);
    let layer;map.eachLayer(l=>{if(l.getElement?.()===selected[0])layer=l;});
    assert(layer.getLatLng().equals(w.L.latLng(point),1e-10));
    const tag=selected[0].querySelector('.kp-ramp-kp-label');
    assert.equal(tag.textContent,label);
    assert.equal(tag.hasAttribute('data-prefix-estimated'),label==='B2 460');
    const status=row&&row.label_status!=='read'?row.label_status:undefined;
    assert.equal(tag.dataset.kpStatus,status);
    if(status)assert(selected[0].classList.contains('kp-ramp-kp-'+status));
   };
   for(const series of [...order,'']){
    map.setView(center,15,{animate:false});assert.equal(markers().length,0);
    const popup=openSearch();assert.equal(map.getZoom(),15,'Facility search preserves zoom');
    action(popup,series);
   }
   for(const labels of [['B1 520','B2 600'],['A 300','A2 320'],['A1 620','A2 740','1号 600'],['C2 180','C1 400']]){
    const mid=w.L.latLngBounds(labels.map(label=>records.find(r=>r[0]===label)[1])).getCenter();
    for(const level of [17,18,19]){
     if(labels[0]==='C2 180'&&level===19&&width===390){
      map.setView(records.find(r=>r[0]==='C2 180')[1],level,{animate:false});
      assert(markers().some(m=>m.textContent==='C2 180'&&!m.classList.contains('kp-ramp-kp-pin-only')));
      assert(!markers().some(m=>m.textContent==='C1 400'));
      continue;
     }
     map.setView(mid,level,{animate:false});
     const visible=markers().filter(m=>!m.classList.contains('kp-ramp-kp-pin-only')).map(m=>m.textContent);
     for(const label of labels)assert(visible.includes(label),[label,level,width,visible].join(' / '));
    }
   }
   action(openSearch(),'B1');
   map.setView([34.45193,132.54228],19,{animate:false});
   for(const label of ['B1 520','B2 600'])assert(markers().some(m=>m.textContent===label&&!m.classList.contains('kp-ramp-kp-pin-only')));
   action(openSearch(),'');
   const directlySelected=new Set(),selectedByLabel=new Set();
   for(const [zoom,at] of [[16,center],[17,[34.4511,132.54255]],[17,[34.45096,132.5460]],[18,[34.45195,132.54165]],[18,[34.4512,132.5432]],[18,[34.4513,132.54465]],[18,[34.4506,132.5459]],[18,[34.4502,132.5473]],[18,[34.44938,132.54175]],[18,[34.4500,132.54325]],[18,[34.4503,132.54465]],[19,[34.4502,132.5426]],[19,[34.45062,132.5434]],[19,[34.45164,132.54408]],[19,[34.4512,132.54472]]]){
    map.closePopup();
    map.setView(at,zoom,{animate:false});
    const {x:width,y:height}=map.getSize();
    const expected=records.filter(r=>{const p=map.latLngToContainerPoint(r[1]);return p.x>=0&&p.y>=0&&p.x<=width&&p.y<=height;});
    assert.equal(markers().length,expected.length);
    const placed=markers().map(m=>{
     const label=m.querySelector('.kp-ramp-kp-label');
     const record=records.find(r=>r[0]===label.textContent);
     const p=map.latLngToContainerPoint(record[1]);
     const x=p.x+parseFloat(m.style.getPropertyValue('--ramp-x')),y=p.y+parseFloat(m.style.getPropertyValue('--ramp-y'));
     return {x,y,label,record,marker:m,pinOnly:m.classList.contains('kp-ramp-kp-pin-only')};
    });
    const shown=placed.filter(p=>!p.pinOnly);
    assert(shown.length<=(zoom<17?5:zoom<18?10:16));
    for(const {record} of shown)assert(Number(record[0].split(' ')[1])%100===0||record[0].startsWith('C2 ')||['B1 520','A2 320','A2 740','A1 620'].includes(record[0]));
    const roads=[];
    map.eachLayer(l=>{if(l.options?.rampWay&&!l.options.rampEdge)roads.push(l);});
    assert.equal(roads.length,33);
    assert.equal(new Set(roads.map(l=>l.options.rampWay)).size,30);
    assert.equal(new Set(roads.map(l=>l.options.color)).size,12);
    assert(roads.every(l=>!l.options.interactive));
    for(const m of placed)assert(roads.some(l=>l.options.rampSeries===m.record[0].split(' ')[0]&&l.options.color===m.marker.style.getPropertyValue('--ramp-color')));
    for(const [i,a] of shown.entries())for(const b of shown.slice(i+1))
     assert(Math.abs(a.x-b.x)>=74||Math.abs(a.y-b.y)>=32,'Labels must not overlap: '+a.record[0]+' / '+b.record[0]);
    for(const {x,y,record} of shown)assert(x>=37&&x<=width-37&&y>=16&&y<=height-16,record[0]+' stays within the map');
    for(const {label,record,marker,pinOnly} of placed){
     if(!pinOnly&&!selectedByLabel.has(record[0])){label.click();selectedByLabel.add(record[0]);}
     else if(!directlySelected.has(record[0]))marker.click();
     else continue;
     verify(record);directlySelected.add(record[0]);
     d.querySelector('.kp-ramp-kp-popup .leaflet-popup-close-button').click();
     assert(!d.querySelector('.kp-ramp-kp-detail'));
     assert.equal(w.KPMAPRampKP.selected,null);
     assert.equal(d.querySelector('#gmap').disabled,false);
    }
   }
   assert.deepEqual([...directlySelected].sort(),records.map(r=>r[0]).sort());
   assert(selectedByLabel.size>0&&selectedByLabel.size<records.length);
   map.setView(center,15,{animate:false});
   map.eachLayer(l=>assert(!l.options?.rampWay));
   map.setView(center,16,{animate:false});
   const marker=markers().find(el=>el.textContent==='B2 520');
   marker.dispatchEvent(new w.KeyboardEvent('keypress',{key:'Enter',keyCode:13,charCode:13,bubbles:true}));
   verify(records.find(r=>r[0]==='B2 520'));map.fire('preclick');assert(!d.querySelector('.kp-ramp-kp-detail'));

   const f=w.eval('D.sanyo.facilities.find(x=>x.name==="広島東IC")');
   for(const series of [...order,'']){
    map.setView([f.lat,f.lng],16,{animate:false});await wait(100);
    const ic=[...d.querySelectorAll('.fname')].find(x=>x.textContent==='広島東IC');assert(ic);ic.click();
    assert(!d.querySelector('.kp-jct-dialog'));
    const preview=d.querySelector('.leaflet-popup .kp-jct-preview');
    assert.equal(preview.textContent,'詳細図を見る');
    assert(preview.closest('section').nextElementSibling.classList.contains('kp-ramp-kp-actions'));
    preview.click();
    const dialog=d.querySelector('.kp-jct-dialog');assert(dialog?.open);
    assert.match(dialog.querySelector('img').src,/hiroshima_higashi\.webp/);
    action(dialog,series);assert(!dialog.open);
   }
   const other=w.KPMAPFacilityDetails.content('sanyo',{name:'広島IC',type:'IC',point:center},{includeDiagram:false});
   assert(!other.querySelector('[data-kp-ramp-action]'));
   assert.equal(q.value,'279');assert.equal(w.eval('JSON.stringify(pickedKp)'),original);
   assert.equal(w.KPMAPKpRuler.getState().baseKp,ruler);
   assert.equal(JSON.stringify(w.KPMAPPinPlan.getState()),plan);assert.equal(app.storageWrites.length,storage);
   assert.deepEqual(app.errors,[]);
   console.log('PASS: 11 routes via search and official diagram, 126 pins via map; separate anchors and hit areas at zoom 16–19; keyboard and mainline/PIN isolation',width);
  }finally{app.close();}
 }
})().catch(error=>{console.error(error);process.exitCode=1;});
