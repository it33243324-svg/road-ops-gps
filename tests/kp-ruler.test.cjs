const assert=require('node:assert/strict'),fs=require('node:fs');
const {nearestMark,layoutFacilities,visibleFacilities,edgeFacilities,selectionPosition,viewFor}=require('../kp-ruler.js'),create=require('./app-harness.cjs');
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
assert.equal(nearestMark([],1),null);assert.equal(nearestMark([[1,34,132]],NaN),null);
const gaps=[[0,34,132],[.1,34,132.01],[1.4,34,132.02],[1.5,34,132.03]];
assert.equal(nearestMark(gaps,.75),gaps[1],'Never invent a KP in a data gap');
assert.equal(nearestMark(gaps,-50),gaps[0]);assert.equal(nearestMark(gaps,99),gaps[3]);
for(const width of [320,390,1280]){
 const short={min:0,max:1.5};
 for(const kp of [0,.1,.5,1,1.5]){
  const v=viewFor(short,kp,width);
  assert(v.fitted&&v.span<1,'Short roads occupy the available width');
  assert(Math.abs((v.high-1.5)*v.pixels-16)<1e-7,'Largest KP stays on the left');
  assert(Math.abs(v.high*v.pixels-(width-16))<1e-7,'Zero KP stays on the right');
  assert(v.cursorX>=15.99&&v.cursorX<=width-15.99,'Both endpoints retain a visible handle');
  const selection=selectionPosition(v.cursorX,width);
  assert(selection.x-94>=7.99&&selection.x+94<=width-7.99,'The joined callout fits at either route endpoint');
  assert(Math.abs(selection.x+selection.offset-v.cursorX)<1e-7,'Clamping the callout never displaces the actual KP handle');
 }
 const v=viewFor({min:38.9,max:418.7},294,width);
 assert(!v.fitted);assert.equal(v.span,5);assert(Math.abs(v.cursorX-width/2)<1e-7);
}
(async()=>{
 for(const width of [320,1280]){
  const app=await create('dist',{width,height:844}),w=app.window,doc=w.document,map=app.map,D=w.eval('D');
  const panel=doc.getElementById('kpmapKpRuler'),range=panel.querySelector('.kr-range');
  for(const route of Object.values(D)){
   const rows=w.KPMAPNextFacilities.facilityProjections(route).map(x=>({kp:x.projection.kp,name:x.facility.name}));
   const layout=layoutFacilities(rows,width/(10));
   for(let i=1;i<layout.length;i++)for(let j=0;j<i;j++)if(layout[i].lane===layout[j].lane){
    const a=layout[i],b=layout[j],pixels=width/(10);
    assert(-a.kp*pixels+a.offset>=-b.kp*pixels+b.offset+b.width+3.99,'Facility names remain separated in the reversed axis');
   }
  }
  assert.equal(panel.querySelector('.kr-mode,.kr-reset'),null,'Selected KP remains the only basis; no reset control');
  const spanControl=panel.querySelector('.kr-span');
  const sizes=width<=700?[3,5]:[3,5,7];
  assert.deepEqual(Array.from(spanControl.options,o=>Number(o.value)),sizes.slice().reverse());
  assert.equal(panel.querySelector('.kr-controls').contains(doc.querySelector('.location-panel')),width<=700);
  assert.equal(spanControl.closest('.kr-plot'),panel.querySelector('.kr-plot'),'倍率 is inside the slider frame');assert.equal(spanControl.value,'5');assert(panel.querySelector('.kr-span-label').textContent.startsWith('スライダー倍率'));assert.equal(spanControl.getAttribute('aria-label'),'スライダー倍率');
  const selection=panel.querySelector('.kr-selection'),readout=panel.querySelector('.kr-readout');
  assert.equal(selection.querySelector('.kr-handle').parentElement,selection);
  assert.equal(readout.parentElement,selection);assert(selection.querySelector('.kr-neck'));
  for(const route of Object.values(D)){
   const rows=w.KPMAPNextFacilities.facilityProjections(route).filter(x=>['IC','SIC','JCT','PA','SA'].includes(x.facility.type)).map(x=>({name:x.facility.name,kp:x.projection.kp}));
   const bounds={min:route.marks[0][0],max:route.marks.at(-1)[0]};
   for(const kp of [bounds.min,bounds.max,...rows.map(f=>f.kp)]){
    const v=viewFor(bounds,kp,width),visible=visibleFacilities(layoutFacilities(rows,v.pixels),v.high,v.pixels,width);
    for(const a of visible){
     assert(a.x>=2.99&&a.x+a.width<=width-2.99,'Enlarged real facility names fit inside the viewport');
     for(const b of visible)if(a!==b&&a.lane===b.lane&&a.anchor<b.anchor)assert(a.x+a.width+6.99<=b.x,'Enlarged visible facility names never overlap');
    }
   }
  }
  const saijoFacilities=w.KPMAPNextFacilities.facilityProjections(D.sanyo).filter(x=>['IC','SIC','JCT','PA','SA'].includes(x.facility.type))
    .map(x=>({name:x.facility.name,type:x.facility.type,kp:x.projection.kp}));
  function edgesAt(center){
   const px=74,high=center+5,layout=layoutFacilities(saijoFacilities,px);
   return edgeFacilities(layout,visibleFacilities(layout,high,px,740),high,px,740).map(f=>f?.name??null);
  }
  assert.deepEqual(edgesAt(264.1),[null,'西条IC'],'The visible Shiwa label takes priority at the left edge');
  assert.deepEqual(edgesAt(258.3),['志和IC','高屋JCT'],'Both free corners show the closest facility outside the range');
  const reversedLayout=layoutFacilities([{name:'IC小',type:'IC',kp:3},{name:'IC大',type:'IC',kp:17}],40,true);
  assert.deepEqual(edgeFacilities(reversedLayout,[],15,40,400,true).map(f=>f.name),['IC小','IC大']);
  const state=()=>w.KPMAPKpRuler.getState();
  async function select(key,kp){const p=D[key].marks.find(m=>m[0]===kp);w.eval(`pickKp(${p[1]},${p[2]},${p[0]},null,${JSON.stringify(key)})`);await wait(350);}
  function pointer(type,x,y=10,target=range,id=1){const e=new w.MouseEvent(type,{bubbles:true,cancelable:true,clientX:x,clientY:y,button:0});Object.defineProperty(e,'pointerId',{value:id});target.dispatchEvent(e);}
  async function swipe(distance){pointer('pointerdown',width*.8);pointer('pointermove',width*.8+distance);await wait(30);pointer('pointerup',width*.8+distance);await wait(380);}
  assert.equal(panel.parentElement,map.getContainer(),'The slider is docked inside the expanded map');assert.equal(map.getContainer().nextElementSibling,doc.querySelector('section.traffic'),'Traffic remains below the complete map frame');
  assert.equal(state().mode,'selected');assert.equal(state().span,5);
  assert.equal(doc.querySelector('.kpmap-map-credit'),null,'Remove the credit row between map and slider');
  assert.equal(doc.querySelector('.kpmap-inline-credit').parentElement,map.getContainer(),'Keep the credit visible inside the map, including fullscreen');
  assert.equal(state().available,false);assert(range.disabled);assert.equal(panel.querySelector('output').textContent,'—');
  const axisHeight=panel.style.getPropertyValue('--kr-axis-shift');
  await select('chugoku',294);
  assert.equal(range.getAttribute('aria-valuetext'),'中国道 294.0 KP');
  await select('sanyo',294);
  assert.equal(range.getAttribute('aria-valuetext'),'山陽道 294.0 KP','Road metadata also changes at equal KP numbers');
  assert.equal(panel.style.getPropertyValue('--kr-axis-shift'),axisHeight,'The rail stays in place when labels appear');
  assert.equal(state().kp,294);assert.equal(state().baseKp,294);assert(!range.disabled);
  assert.equal(range.min,String(D.sanyo.marks[0][0]));assert.equal(range.max,String(D.sanyo.marks.at(-1)[0]));
  assert.equal(panel.style.getPropertyValue('--kr-road'),D.sanyo.color);
  assert([...panel.querySelectorAll('.kr-number')].some(n=>n.textContent==='294'));
  assert.equal(panel.querySelectorAll('.kr-half-number').length,0,'Half-KP marks keep their tick but omit the printed number');
  assert([...panel.querySelectorAll('.kr-number')].every(n=>!n.textContent.includes('.')));
  const x=n=>Number([...panel.querySelectorAll('.kr-number')].find(e=>e.textContent===String(n)).getAttribute('x'));
  assert(x(293)>x(294)&&x(294)>x(295),'Smaller KP numbers appear on the right');
  assert.equal(panel.querySelectorAll('.kr-facility-stem').length,0,'Do not draw lines below facility labels');
  assert.equal(panel.querySelectorAll('.kr-tick').length,4);
  const names=[...panel.querySelectorAll('.kr-facility-text')].map(n=>n.textContent);
  assert(names.some(n=>n.includes('JCT'))&&names.some(n=>n.includes('IC')));
  assert(panel.querySelector('.kr-facility-jct'),'JCT labels retain their purple identity');
  assert(panel.querySelector('.kr-facility-pa'),'A PA/SIC uses the service-area green identity');
  assert(panel.querySelectorAll('.kr-facility[data-type]').length===names.length,'Facility types survive projection/layout for consistent colour');
  assert(!names.some(n=>/TN|トンネル|橋/.test(n)));assert.equal(panel.querySelectorAll('.traffic-event-marker,.traffic-pin').length,0);
  const label=panel.querySelector('.kr-number'),zoom=map.getZoom();
  range.dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowLeft',bubbles:true,cancelable:true}));await wait(90);
  assert.equal(panel.dataset.navigation,'left');assert.equal(panel.querySelector('.kr-motion-status'),null,'No direction words are shown');assert.equal(panel.querySelectorAll('.kr-motion-stream svg').length,3);assert.equal(state().kp,294.1);assert.equal(state().baseKp,294.1);assert.equal(panel.querySelector('.kr-number'),label,'Reuse tick DOM within the same kilometre');
  assert.equal(doc.querySelector('#q').value,'294.1');
  const savedCenter=map.getCenter(),savedSelection=w.eval('pickedKp').slice(),savedHeader=doc.querySelector('#q').value;
  const changeSpan=value=>{spanControl.value=String(value);spanControl.dispatchEvent(new w.Event('change',{bubbles:true}));};
  for(const size of sizes){
   changeSpan(size);assert.equal(panel.dataset.navigation,undefined,'A range change clears movement feedback');assert.equal(state().span,size);assert.equal(state().requestedSpan,size);
   assert.equal(state().kp,294.1);assert.equal(doc.querySelector('#q').value,savedHeader);
   assert.deepEqual(Array.from(w.eval('pickedKp')),Array.from(savedSelection));
   assert(map.getCenter().equals(savedCenter),'Changing the scale leaves the map and selected KP in place');
   const v=viewFor({min:38.9,max:418.7},294.1,width,size);
   assert.equal(v.high,294.1+size);assert.equal(v.pixels,width/(size*2));
  }
  changeSpan(5);
  let pans=0,lastPanOptions=null;const panTo=map.panTo;map.panTo=function(...args){pans++;lastPanOptions=args[1];return panTo.apply(this,args);};
  range.dispatchEvent(new w.WheelEvent('wheel',{deltaX:35,bubbles:true,cancelable:true}));
  changeSpan(3);await wait(180);
  assert.equal(pans,0,'Changing the scale cancels the pending wheel preview before it pans the map');
  assert.equal(state().kp,294.1);changeSpan(5);
  pointer('pointerdown',width*.2);pointer('pointermove',width*.7);await wait(160);
  assert(pans>=1,'Follow the current KP during dragging');assert(state().kp>294.1);assert.equal(panel.dataset.navigation,'right','The flow follows the finger, rather than the reversed KP value');
  const firstFinger=state().kp;
  pointer('pointerdown',width*.25,10,range,2);pointer('pointermove',width*.45,10,range,2);
  assert.equal(state().kp,firstFinger,'A second touch cannot take over the active slide');
  pointer('pointercancel',width*.45,10,range,2);pointer('lostpointercapture',width*.45,10,range,2);
  assert(state().dragging,'Only the active pointer may cancel a slide');
  pointer('pointermove',width*.6);await wait(30);assert.equal(panel.dataset.navigation,'left','Reversing the gesture updates the direction immediately');
  pointer('pointermove',width*.7);await wait(30);assert.equal(panel.dataset.navigation,'right');
  pointer('pointerup',width*.7);await wait(1250);assert(pans>=1,'Live and release share continuous navigation to the latest KP');assert.equal(state().baseKp,state().kp);
  for(let i=0;i<3;i++)await swipe(width*.75);
  assert(state().kp>304,'Repeated swipes continue beyond the initial 10km');
  const selected=w.eval('pickedKp'),current=nearestMark(D.sanyo.marks,state().kp);
  assert.equal(selected[2],current[0]);assert.equal(doc.querySelector('#q').value,current[0].toFixed(1));
  await wait(1250);assert.equal(map.getZoom(),zoom);
  assert(map.latLngToContainerPoint(current.slice(1)).distanceTo(map.getSize().divideBy(2))<1.5,'The recorded KP is centered within the map pixel grid');
  assert(doc.querySelector('.kplabel.picked'));
  const before=state().kp,beforePans=pans;
  pointer('pointerdown',120,10);pointer('pointermove',121,50);pointer('pointerup',121,50);await wait(50);
  assert.equal(state().kp,before);assert.equal(pans,beforePans,'Vertical scrolling must not select a KP');assert.equal(panel.dataset.navigation,undefined,'Vertical scrolling shows no horizontal effect');
  const tapStart=state().kp;
  pointer('pointerdown',width*.625);pointer('pointerup',width*.625);await wait(380);
  assert.equal(state().kp,nearestMark(D.sanyo.marks,tapStart-(5)*.25)[0],'A right-side tap selects the corresponding smaller KP');
  const selectedBeforeGps=state().kp;
  app.gps(D.sanyo.marks.find(m=>m[0]===296).slice(1));await wait(350);
  w.dispatchEvent(new w.CustomEvent('kpmap-road-location',{detail:{routeKey:'sanyo',kp:296.1,roadDistance:0}}));await wait(80);
  assert.equal(state().kp,selectedBeforeGps,'GPS updates leave the selected-KP slider alone');
  app.gpsError({code:2});await wait(20);assert(state().available);assert(!range.disabled);
  // A new road pick can arrive while either a visual transition or a tap
  // awaiting commit is in flight. Neither can alter the new selection.
  const q=doc.getElementById('q');
  q.value='300';q.dispatchEvent(new w.Event('input',{bubbles:true}));
  await select('chugoku',344.8);
  assert.equal(state().kp,344.8,'The old visual transition cannot move the new road readout');
  pointer('pointerdown',width*.75);pointer('pointerup',width*.75);
  await select('sanyo',294);
  assert.equal(state().kp,294);assert.equal(state().baseKp,294);
  assert.equal(Number(q.value),294,'A pending tap cannot commit against another road');
  assert.equal(w.eval('pickedKp[2]'),294);
  await select('hiroshima_iwakuni',.5);
  assert.equal(state().roadKey,'hiroshima_iwakuni');assert.equal(state().kp,.5);
  assert.equal(state().fitted,true);assert(state().span<1);
  assert.equal(panel.style.getPropertyValue('--kr-axis-shift'),axisHeight,'Short routes use the same height');
  assert(!panel.querySelector('.kr-full-extent').hidden);
  for(const size of sizes){changeSpan(size);assert(state().fitted);assert(state().span<1);assert.equal(state().kp,.5);}
  changeSpan(5);
  for(const rect of panel.querySelectorAll('.kr-facility-bg')){
   if(rect.parentElement.style.visibility==='hidden')continue;
   const left=Number(rect.parentElement.getAttribute('transform').match(/translate\(([-.\d]+)/)[1]),right=left+Number(rect.getAttribute('width'));
   assert(left>=2.99&&right<=width-2.99,'Keep short-road endpoint facility names fully visible');
  }
  readout.getBoundingClientRect=()=>({left:width/2-94,right:width/2+94,top:135,bottom:187});
  pointer('pointerdown',width/2,150);pointer('pointermove',width*.6,150);await wait(30);
  assert(state().kp>.5);assert.equal(panel.dataset.navigation,'right','On a fitted road, the effect still follows a rightward handle drag');
  pointer('pointermove',width*.4,150);await wait(30);assert(state().kp<.5);assert.equal(panel.dataset.navigation,'left');
  pointer('pointercancel',width*.4,150);assert.equal(state().kp,.5);assert.equal(panel.dataset.navigation,undefined);
  readout.getBoundingClientRect=()=>({left:0,right:0,top:0,bottom:0});
  const track=panel.querySelector('.kr-track');
  assert(Math.abs(Number(track.getAttribute('x1'))-16)<.01);
  assert(Math.abs(Number(track.getAttribute('x2'))-(width-16))<.01,'The complete 1.5km road fills the slider');
  const fixedTick=panel.querySelector('.kr-number');
  pointer('pointerdown',width*.25);pointer('pointerup',width*.25);await wait(380);
  assert(state().kp<.5&&state().kp>0,'Short-road clicks map to the fitted road extent');
  assert.equal(panel.querySelector('.kr-number'),fixedTick,'The fitted short-road axis remains still while the handle moves');
  assert.equal(panel.style.getPropertyValue('--kr-road'),D.hiroshima_iwakuni.color);
  await swipe(-width*4);assert.equal(state().kp,D.hiroshima_iwakuni.marks[0][0]);
  await swipe(width*4);assert.equal(state().kp,D.hiroshima_iwakuni.marks.at(-1)[0]);
  await select('hiroshima_iwakuni',.5);
  // A tap on the wide callout must not act as a distant tick selection.
  readout.getBoundingClientRect=()=>({left:8,right:196,top:135,bottom:187});
  const chipStart=state().kp;
  pointer('pointerdown',20,150,readout);pointer('pointerup',20,150,readout);await wait(380);
  assert.equal(state().kp,chipStart,'Callout tap keeps the current KP');assert.equal(panel.dataset.navigation,undefined);
  pointer('pointerdown',20,150,readout);pointer('pointermove',40,150,readout);await wait(40);pointer('pointerup',40,150,readout);await wait(380);
  assert.equal(state().kp,nearestMark(D.hiroshima_iwakuni.marks,chipStart+20/((width-32)/1.5))[0],'Dragging the short-road callout uses its relative movement');
  readout.getBoundingClientRect=()=>({left:0,right:0,top:0,bottom:0});
  pointer('pointerdown',width*.75);pointer('pointerup',width*.75);
  app.hidden=true;doc.dispatchEvent(new w.Event('visibilitychange'));
  assert.equal(state().kp,w.eval('pickedKp[2]'),'Hiding during a transition keeps the ruler and actual selection consistent');assert.equal(panel.dataset.navigation,undefined);
  app.hidden=false;doc.dispatchEvent(new w.Event('visibilitychange'));
  await select('sanyo',294);
  changeSpan(3);app.width=width===320?1280:320;w.dispatchEvent(new w.Event('resize'));await wait(50);
  assert.equal(state().span,3,'An explicit range survives responsive layout changes');
  if(width===320){
   assert.deepEqual(Array.from(spanControl.options,o=>o.value),['7','5','3']);
   changeSpan(7);assert.equal(state().span,7);
   const matchMedia=w.matchMedia,nearest=doc.querySelector('.location-panel'),bounds=nearest.getBoundingClientRect;
   // 701px viewport with two 2px map borders is outside the mobile CSS rule.
   w.matchMedia=()=>({matches:false});app.width=697;w.dispatchEvent(new w.Event('resize'));await wait(60);
   assert.equal(nearest.parentElement,map.getContainer(),'The card follows viewport CSS, not the narrower map content box');
   assert.equal(spanControl.value,'7','A map border cannot drop a valid desktop scale');
   await select('hiroshima_iwakuni',1);
   assert(panel.classList.contains('kr-controls-left'),'The fitted readout leaves room for the desktop caption at 701px');
   await select('sanyo',294);
   w.matchMedia=query=>({matches:query.split(',').some(rule=>rule.includes('pointer:coarse')&&Number(rule.match(/max-width:(\d+)px/)?.[1])>=app.width)});
   app.width=956;w.dispatchEvent(new w.Event('resize'));await wait(60);
   assert(panel.querySelector('.kr-controls').contains(nearest));
   assert.deepEqual(Array.from(spanControl.options,o=>o.value),['5','3']);
   assert.equal(state().span,5,'Landscape phones fall back from the desktop-only 7km range');
   assert.equal(spanControl.value,'5');
   let reads=0;
   nearest.getBoundingClientRect=()=>{reads++;return {width:110,right:125};};
   for(let n=0;n<4;n++)w.KPMAPKpRuler.fitViewport();
   assert.equal(reads,0,'An embedded card cannot determine its own parent gutter');
   assert(!map.getContainer().classList.contains('kpmap-slider-beside'));
   nearest.getBoundingClientRect=bounds;w.matchMedia=matchMedia;
  }
  app.width=width;w.dispatchEvent(new w.Event('resize'));await wait(50);
  assert.equal(state().span,width===320?5:3,'A supported choice survives rotation');
  assert.equal(spanControl.value,String(state().span));
  assert.deepEqual(Array.from(spanControl.options,o=>Number(o.value)),sizes.slice().reverse());changeSpan(5);
  const startMark=nearestMark(D.sanyo.marks,294);map.setView(startMark.slice(1),12.6,{animate:false});const jumpZoom=map.getZoom();
  let tiles;map.eachLayer(layer=>{if(layer instanceof w.L.TileLayer)tiles=layer;});
  const requests=[],capture=event=>requests.push(event.coords);
  tiles.on('tileloadstart',capture);
  range.dispatchEvent(new w.KeyboardEvent('keydown',{key:'End',bubbles:true,cancelable:true}));await wait(400);
  assert.equal(state().kp,D.sanyo.marks.at(-1)[0]);assert.equal(map.getZoom(),jumpZoom);
  assert.equal(lastPanOptions.animate,false,'Long slider jumps skip the intermediate animated map path');
  const finalTiles=tiles._pxBoundsToTileRange(tiles._getTiledPixelBounds(map.getCenter()));
  assert(requests.length>0&&requests.every(c=>finalTiles.contains(c)),'A long slider jump requests only its destination tiles');
  tiles.off('tileloadstart',capture);
  const failedTile=Object.values(tiles._tiles).find(t=>finalTiles.contains(t.coords)),failedKey=tiles._tileCoordsToKey(failedTile.coords);
  tiles._tileReady(failedTile.coords,Error('simulated tile failure after slider jump'),failedTile.el);
  app.now+=1300;await wait(1300);
  assert.notEqual(tiles._tiles[failedKey].el,failedTile.el,'Published recovery module retries a failed tile after slider navigation');
  range.dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true,cancelable:true}));await wait(90);
  assert.equal(lastPanOptions.animate,true,'Small slider steps retain the smooth map movement');
  if(width===320){
   const plot=panel.querySelector('.kr-plot'),visualWidth=width*.72,left=8;
   plot.getBoundingClientRect=()=>({left,width:visualWidth});
   await select('sanyo',294);
   pointer('pointerdown',left+visualWidth*.6);pointer('pointerup',left+visualWidth*.6);await wait(420);
   assert.equal(state().kp,293,'A tap on a scaled plot lands on the visible label');
   pointer('pointerdown',left+visualWidth*.5);pointer('pointermove',left+visualWidth*.6);pointer('pointerup',left+visualWidth*.6);await wait(420);
   assert.equal(state().kp,294,'A scaled drag covers the same KP distance as the displayed track');
   await select('hiroshima_iwakuni',.8);
   const local=viewFor({key:'hiroshima_iwakuni',min:0,max:1.5},.8,width);
   const x=left+viewFor({key:'hiroshima_iwakuni',min:0,max:1.5},1.1,width).cursorX*visualWidth/width;
   assert.ok(x>left+local.cursorX*visualWidth/width);
   pointer('pointerdown',x);pointer('pointerup',x);await wait(420);
   assert.equal(state().kp,1.1,'The reverse fitted axis also uses the scaled width');
  }
  q.value='9999';q.dispatchEvent(new w.Event('input'));
  assert.equal(state().available,false);assert.equal(panel.querySelectorAll('.kr-facility-text').length,0);
  map.panTo=panTo;assert.deepEqual(app.errors,[]);app.close();
 }
 const css=fs.readFileSync('kp-ruler.css','utf8');
 assert(css.includes('prefers-reduced-motion'));assert(css.includes('touch-action:pan-y'));assert.equal(css.includes('kr-direction-flow'),true);

 console.log('PASS: reversed axis/gestures/keyboard; default ±5, phone ±5/3 and desktop ±7/5/3; handle-centered flow follows pointer reversal on normal and fitted roads; fitted 1.5km road; integer labels; no facility stems; shared credit/scale row; real data; selected-only basis; joined callout tap/drag; GPS independence; tick reuse; live slider navigation; header/map sync; endpoints.');
})().catch(error=>{console.error(error);process.exit(1);});
