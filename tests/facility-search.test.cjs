const assert=require('node:assert/strict'),api=require('../facility-search.js'),create=require('./app-harness.cjs');
const routes={a:{name:'山陽道',color:'#238bee',facilities:[{name:'宮島SA',type:'SA',lat:34.3,lng:132.3}]},b:{name:'中国道',facilities:[]}};
const catalogue={routes:{a:[{name:'宮島SA',type:'SA',point:[34.3001,132.3001],aliases:['宮島サービスエリア']},{name:'高速道路;第一トンネル',type:'tunnel',point:[34.31,132.31],aliases:['一号トンネル']},{name:'太田川橋',type:'bridge',point:[34.32,132.32]},{name:'太田川橋',type:'bridge',point:[34.3201,132.3201]},{name:'太田川橋',type:'bridge',point:[35,133]},{name:'不正位置橋',type:'bridge',point:[NaN,132]}],b:[{name:'太田川橋',type:'bridge',point:[34.32,132.32]}]}};
const index=api.buildIndex(routes,catalogue);
assert.equal(index.length,5,'Only nearby same-road duplicates merge, and invalid coordinates are excluded');
assert.equal(api.search(index,'宮島サービスエリア').items[0].name,'宮島SA');
assert.equal(api.search(index,'宮島ｓａ').items[0].name,'宮島SA');
assert.equal(api.search(index,'第一ＴＮ').items[0].name,'第一トンネル');
assert.equal(api.search(index,'一号TN').items[0].name,'第一トンネル');
assert.equal(api.search(index,'中国道 太田川').total,1);
assert.equal(api.search(index,'太田川').total,3);
assert.equal(api.search(index,'太田川',2).items.length,2);
for(const query of ['294','294.5','２９４．５ＫＰ','KP 294.5','294キロポスト']){
 assert.equal(api.search(index,query).total,0);assert(api.search(index,query).kpOnly);
}
assert.equal(api.search(index,'').total,0);assert.equal(api.search(index,'<script>').total,0);
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
(async()=>{
 for(const width of [1280,390]){
  const app=await create('dist',{width,height:900});
  try{
   const w=app.window,doc=w.document,map=app.map,input=doc.getElementById('facilitySearch'),list=doc.getElementById('facilitySearchResults');
   assert(input,'Search mounts in built application on phone and PC');
   const toolbar=doc.querySelector('.kpmap-toolbar>.top');
   assert.deepEqual([...toolbar.children].slice(0,4).map(e=>e.id),['r','q','go','gmap'],'KP entry and both actions stay adjacent');
   const pans=[],panTo=map.panTo;
   map.panTo=function(point,options){pans.push({point,options});return panTo.call(this,point,options);};

   const D=w.eval('D'),realIndex=api.buildIndex(D,w.KPMAP_TRAFFIC_LANDMARKS);
   assert(realIndex.length>600,'Full catalogue is available independently of current zoom/visible labels');
   for(const [key,road]of Object.entries(D))for(const facility of road.facilities)assert(api.search(realIndex,facility.name,100).items.some(x=>x.roadKey===key&&x.name===facility.name),'All existing facilities remain searchable');
   for(const type of ['TN','橋'])assert(realIndex.some(x=>x.type===type));
   function query(value){input.value=value;input.dispatchEvent(new w.Event('input',{bubbles:true}));}
   function key(value,extra={}){input.dispatchEvent(new w.KeyboardEvent('keydown',{key:value,bubbles:true,cancelable:true,...extra}));}
   // A normal KP remains a separate selection when a facility is inspected.
   const q=doc.getElementById('q');q.value='294';q.dispatchEvent(new w.Event('input'));doc.getElementById('go').click();await wait(30);
   const selected=JSON.stringify(w.eval('pickedKp')),roadValue=doc.getElementById('r').value,pinBefore=JSON.stringify(app.storageWrites);
   query('294KP');assert.equal(list.children.length,0);assert(doc.querySelector('.kp-facility-search-status').textContent.includes('KP入力欄'));
   query('TN');assert.equal(list.children.length,20);assert(doc.querySelector('.kp-facility-search-status').textContent.includes('文字を追加'));
   query('ない施設xyz');assert.equal(list.children.length,0);assert(doc.querySelector('.kp-facility-search-status').textContent.includes('該当する施設がありません'));
   query('<img src=x onerror=alert(1)>');assert.equal(list.children.length,0);assert.equal(list.querySelector('img'),null);
   map.setZoom(12,{animate:false});
   query('宮郷TN');assert.equal(list.children.length,1);assert.equal(list.firstChild.querySelector('strong').textContent,'宮郷トンネル');
   const before=map.getCenter();input.dispatchEvent(new w.CompositionEvent('compositionstart'));key('Enter',{isComposing:true});assert(map.getCenter().equals(before),'IME Enter cannot navigate');input.dispatchEvent(new w.CompositionEvent('compositionend'));
   key('ArrowDown');assert.equal(input.getAttribute('aria-activedescendant'),list.firstChild.id);key('Enter');await wait(30);
   assert.equal(input.getAttribute('aria-expanded'),'false');
   const target=api.search(realIndex,'宮郷TN').items[0];let searchPin;map.eachLayer(layer=>{if(layer.options.icon?.options.className==='kp-facility-search-pin')searchPin=layer;});assert(searchPin.getLatLng().equals(w.L.latLng(target.point)),'The search pin retains the recorded structure coordinate');
   const extent=w.KPMAPTunnelRanges.find(item=>item.name===target.name);
   if(extent)assert.equal(doc.querySelectorAll('.kp-tn-selection').length,1);
   assert.equal(map.getZoom(),12,'Search never alters the current zoom for TNs');
   assert.equal(pans.at(-1).options.animate,true);
   await wait(1050);
   assert(map.distance(map.getCenter(),target.point)<100,'The animated pan reaches the TN');
   assert.equal(map.getZoom(),12);
   assert(doc.querySelector('.kp-facility-detail').textContent.includes('宮郷TN'));assert.equal(doc.querySelectorAll('.kp-facility-search-pin').length,1);
   assert.equal(JSON.stringify(w.eval('pickedKp')),selected);assert.equal(Number(q.value),294);assert.equal(doc.getElementById('r').value,roadValue);assert.equal(JSON.stringify(app.storageWrites),pinBefore,'Searching must not edit saved PIN values');
   query('廿日市');key('Escape');assert.equal(input.getAttribute('aria-expanded'),'false');assert.equal(input.hasAttribute('aria-activedescendant'),false);
   query('廿日市IC');list.firstChild.click();assert.equal(doc.querySelectorAll('.kp-facility-search-pin').length,1,'A second result replaces the existing search marker');
   assert.equal(map.getZoom(),12,'IC search also preserves zoom');
   assert.equal(doc.querySelector('.kp-jct-dialog'),null,'Searching for an IC does not open its large dialog');
   assert(doc.querySelector('.kp-facility-search-popup .kp-facility-detail'),'The compact facility summary remains available');

   query('宮島');doc.body.dispatchEvent(new w.Event('pointerdown',{bubbles:true}));assert.equal(input.getAttribute('aria-expanded'),'false');
   doc.querySelector('.kp-facility-search-clear').click();assert.equal(input.value,'');assert.equal(doc.querySelector('.kp-facility-search-pin'),null);
   assert.deepEqual(app.errors,[]);
  }finally{app.close();}
 }
 console.log('PASS: name/alias/TN search, catalogue coverage/dedup, no KP search, bounded safe results, keyboard/IME, exact navigation and independent KP/PIN state on PC/phone');
})().catch(error=>{console.error(error);process.exitCode=1;});
