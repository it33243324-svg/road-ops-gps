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
   const q=d.querySelector('#q');q.value='279';q.dispatchEvent(new w.Event('input'));d.querySelector('#go').click();
   const original=w.eval('JSON.stringify(pickedKp)'),storage=app.storageWrites.length,
     plan=JSON.stringify(w.KPMAPPinPlan.getState()),ruler=w.KPMAPKpRuler.getState().baseKp;
   const center=[34.4514,132.54423];
   const markers=()=>[...d.querySelectorAll('.kp-ramp-kp-marker')];
   const list=d.querySelector('#facilitySearchResults'),input=d.querySelector('#facilitySearch');
   const openSearch=()=>{
    input.value='広島東IC';input.dispatchEvent(new w.Event('input',{bubbles:true}));
    const result=[...list.children].find(e=>e.querySelector('strong').textContent==='広島東IC');assert(result);result.click();
    assert(!d.querySelector('.kp-jct-dialog'));
    return d.querySelector('.kp-facility-search-popup');
   };
   const action=(root,label)=>{
    const groups=[...root.querySelectorAll('[data-ramp-series]')];
    assert.deepEqual(groups.map(g=>g.dataset.rampSeries),['A','A2','B1','B2']);
    for(const g of groups)assert.deepEqual([...g.querySelectorAll('button')].map(b=>b.textContent),records.filter(r=>r[0].startsWith(g.dataset.rampSeries+' ')).map(r=>r[0]));
    const buttons=[...root.querySelectorAll('[data-kp-ramp-action]')];
    assert.deepEqual(buttons.map(b=>b.dataset.kpRampAction),records.map(r=>r[0]));
    buttons.find(b=>b.dataset.kpRampAction===label).click();
   };
   const verify=([label,point,way,observed,angle,destination])=>{
    const detail=d.querySelector('.kp-ramp-kp-detail');assert(detail);
    assert.equal(detail.querySelector('strong').textContent,label);
    for(const item of [String(way),observed,angle,destination,'標識の位置（推定）'])assert(detail.textContent.includes(item),item);
    assert.doesNotMatch(detail.textContent,/454645944|A2 320|A1-P2|撮影地点|132\.543189/);
    if(label==='B2 500')assert.match(detail.textContent,/裏側からの同一支柱の照合.*独立した位置推定/);
    if(label==='A2 580')assert.match(detail.textContent,/壁継ぎ目側の板だけ/);
    if(label==='A2 720')assert.match(detail.textContent,/OpenStreetMap way 27944980.*板は27944980側/);
    if(label==='A2 740')assert.match(detail.textContent,/OpenStreetMap way 27944981/);
    if(label==='B1 520')assert.doesNotMatch(detail.textContent,/B2 520|27944971/);
    if(label!=='A 300')assert.doesNotMatch(detail.textContent,/上り|下り|入口|出口/);
    assert(!detail.querySelector('a'));
    const selected=markers().filter(m=>m.classList.contains('is-selected'));
    assert.equal(selected.length,1);
    let layer;map.eachLayer(l=>{if(l.getElement?.()===selected[0])layer=l;});
    assert(layer.getLatLng().equals(w.L.latLng(point),1e-10));
    assert.equal(selected[0].querySelector('.kp-ramp-kp-label').textContent,label);
   };
   for(const record of records){
    map.setView(center,15,{animate:false});assert.equal(markers().length,0);
    const popup=openSearch();assert.equal(map.getZoom(),15,'Facility search preserves zoom');
    action(popup,record[0]);assert.equal(map.getZoom(),17);
    assert(map.getCenter().equals(w.L.latLng(record[1]),1e-10));
    verify(record);
   }
   for(const zoom of [16,17]){
    map.closePopup();
    map.setView(center,zoom,{animate:false});assert.equal(markers().length,records.length);
    const placed=markers().map(m=>{
     const label=m.querySelector('.kp-ramp-kp-label');
     const record=records.find(r=>r[0]===label.textContent);
     const p=map.latLngToContainerPoint(record[1]);
     const x=p.x+parseFloat(m.style.getPropertyValue('--ramp-x')),y=p.y+parseFloat(m.style.getPropertyValue('--ramp-y'));
     return {x,y,label,record};
    });
    for(const [i,a] of placed.entries())for(const b of placed.slice(i+1))
     assert(Math.abs(a.x-b.x)>=74||Math.abs(a.y-b.y)>=32,'Labels must not overlap: '+a.record[0]+' / '+b.record[0]);
    for(const prefix of ['A2 ','B2 ']){
     const close=placed.filter(a=>a.record[0].startsWith(prefix)).filter(a=>a.record[0]!=='B2 380');
     for(let i=1;i<close.length;i++){
      const metres=map.distance(close[i-1].record[1],close[i].record[1]);
      assert(metres>16&&metres<24,'The fixture covers tightly spaced boards (~20 m)');
     }
    }
    for(const {label,record} of placed){
     label.click();verify(record);
     d.querySelector('.kp-ramp-kp-popup .leaflet-popup-close-button').click();
     assert(!d.querySelector('.kp-ramp-kp-detail'));
    }
   }
   const marker=markers().find(el=>el.textContent==='B2 520');
   marker.dispatchEvent(new w.KeyboardEvent('keypress',{key:'Enter',keyCode:13,charCode:13,bubbles:true}));
   verify(records.find(r=>r[0]==='B2 520'));map.fire('preclick');assert(!d.querySelector('.kp-ramp-kp-detail'));

   const f=w.eval('D.sanyo.facilities.find(x=>x.name==="広島東IC")');
   for(const record of records){
    map.setView([f.lat,f.lng],16,{animate:false});await wait(100);
    const ic=[...d.querySelectorAll('.fname')].find(x=>x.textContent==='広島東IC');assert(ic);ic.click();
    const dialog=d.querySelector('.kp-jct-dialog');assert(dialog?.open);
    assert.match(dialog.querySelector('img').src,/hiroshima_higashi\.webp/);
    action(dialog,record[0]);assert(!dialog.open);verify(record);
   }
   const other=w.KPMAPFacilityDetails.content('sanyo',{name:'広島IC',type:'IC',point:center},{includeDiagram:false});
   assert(!other.querySelector('[data-kp-ramp-action]'));
   assert.equal(q.value,'279');assert.equal(w.eval('JSON.stringify(pickedKp)'),original);
   assert.equal(w.KPMAPKpRuler.getState().baseKp,ruler);
   assert.equal(JSON.stringify(w.KPMAPPinPlan.getState()),plan);assert.equal(app.storageWrites.length,storage);
   assert.deepEqual(app.errors,[]);
   console.log('PASS: all 20 boards via search, official diagram and map; separate anchors and hit areas at zoom 16/17; keyboard and mainline/PIN isolation',width);
  }finally{app.close();}
 }
})().catch(error=>{console.error(error);process.exitCode=1;});
