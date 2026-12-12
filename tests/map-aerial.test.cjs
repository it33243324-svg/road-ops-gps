const assert=require('node:assert/strict'),fs=require('node:fs'),create=require('./app-harness.cjs');
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
(async()=>{for(const width of [390,1280]){
 const app=await create('dist',{width});try{
  const w=app.window,d=w.document,map=app.map;
  if(w.KPMAPUiLayout.aerialBasemap!==true){assert(!d.querySelector('.map-aerial-toggle'),'Gallery-only build keeps usual map unchanged');w.eval(fs.readFileSync('dist/map-aerial.js','utf8'));}
  const btn=d.querySelector('.map-aerial-toggle');
  const tileLayers=()=>{const layers=[];map.eachLayer(layer=>{if(layer instanceof w.L.TileLayer)layers.push(layer);});return layers;};
  const [base]=tileLayers();assert.equal(tileLayers().length,1,'Ordinary map does not request photo tiles');
  const mark=w.eval('D.sanyo.marks.find(m=>m[0]===294)');
  w.eval('pickKp('+mark[1]+','+mark[2]+',294,null,"sanyo")');
  const center=[34.453579,132.4154699];map.setView(center,16,{animate:false});await wait(60);
  const coords=map.getCenter(),min=map.getMinZoom(),max=map.getMaxZoom(),picked=w.eval('pickedKp'),ruler=d.querySelector('#kpmapKpRuler');assert(picked&&picked[2]===294);
  let deselected=0;map.on('click',()=>deselected++);
  btn.dispatchEvent(new w.MouseEvent('click',{bubbles:true,cancelable:true}));
  const photo=tileLayers().find(l=>l!==base);assert(photo);assert(map.hasLayer(base),'Base remains visible through loading or unavailable tiles');
  assert.equal(photo.options.maxNativeZoom,18);assert.equal(map.getZoom(),16);assert(map.getCenter().equals(coords));assert.equal(map.getMinZoom(),min);assert.equal(map.getMaxZoom(),max);
  assert.equal(w.eval('pickedKp'),picked);assert.equal(d.querySelector('#kpmapKpRuler'),ruler);assert.equal(deselected,0);
  const pane=map.getPane('kpmapAerial'),tilePane=map.getPane('tilePane');assert.equal(pane.parentNode,tilePane.parentNode,'Photo uses the rotating tile parent');assert.equal(pane.style.zIndex,'210');assert.equal(pane.style.pointerEvents,'none');
  assert.equal(btn.getAttribute('aria-pressed'),'true');const credit=map.attributionControl.getContainer();assert(credit.textContent.includes('航空写真：国土地理院'));
  const tileRecord=Object.values(photo._tiles)[0],firstTile=tileRecord?.el;assert(firstTile?.src.includes('/seamlessphoto/16/'));
  photo.fire('tileerror',{tile:firstTile,coords:tileRecord.coords});photo.fire('load');assert.equal(d.querySelector('.map-aerial-status').textContent,'写真を取得できません');
  photo.fire('tileload',{tile:firstTile,coords:tileRecord.coords});assert(d.querySelector('.map-aerial-status').hidden);
  map.setZoom(12,{animate:false});assert(credit.textContent.includes('Landsat8'));
  map.setZoom(8,{animate:false});assert(!credit.textContent.includes('Landsat8'));assert(d.querySelector('.map-aerial-status').textContent.includes('ズーム9'));
  btn.click();assert.deepEqual(tileLayers(),[base]);assert.equal(btn.getAttribute('aria-pressed'),'false');assert.equal(map.getZoom(),8);assert.equal(deselected,0);assert.deepEqual(app.errors,[]);
  console.log('PASS aerial base switching, credit, fallback, no view or selection changes',width);
 }finally{app.close();}
}})().catch(error=>{console.error(error);process.exitCode=1;});
