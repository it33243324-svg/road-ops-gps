const assert=require('node:assert/strict'),fs=require('node:fs');
const {nearestMark,layoutFacilities,viewFor}=require('../kp-ruler.js'),create=require('./app-harness.cjs');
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
 }
 const v=viewFor({min:38.9,max:418.7},294,width);
 assert(!v.fitted);assert.equal(v.span,width<=700?5:7);assert(Math.abs(v.cursorX-width/2)<1e-7);
}
(async()=>{
 for(const width of [320,1280]){
  const app=await create('dist',{width,height:844}),w=app.window,doc=w.document,map=app.map,D=w.eval('D');
  const panel=doc.getElementById('kpmapKpRuler'),range=panel.querySelector('.kr-range'),mode=panel.querySelector('.kr-mode');
  for(const route of Object.values(D)){
   const rows=w.KPMAPNextFacilities.facilityProjections(route).map(x=>({kp:x.projection.kp,name:x.facility.name}));
   const layout=layoutFacilities(rows,width/(width===320?10:14));
   for(let i=1;i<layout.length;i++)for(let j=0;j<i;j++)if(layout[i].lane===layout[j].lane){
    const a=layout[i],b=layout[j],pixels=width/(width===320?10:14);
    assert(-a.kp*pixels+a.offset>=-b.kp*pixels+b.offset+b.width+3.99,'Facility names remain separated in the reversed axis');
   }
  }
  const state=()=>w.KPMAPKpRuler.getState();
  async function select(key,kp){const p=D[key].marks.find(m=>m[0]===kp);w.eval(`pickKp(${p[1]},${p[2]},${p[0]},null,${JSON.stringify(key)})`);await wait(350);}
  function pointer(type,x,y=10){const e=new w.MouseEvent(type,{bubbles:true,cancelable:true,clientX:x,clientY:y,button:0});Object.defineProperty(e,'pointerId',{value:1});range.dispatchEvent(e);}
  async function swipe(distance){pointer('pointerdown',width*.8);pointer('pointermove',width*.8+distance);await wait(30);pointer('pointerup',width*.8+distance);await wait(380);}
  assert.equal(panel.nextElementSibling,doc.querySelector('section.traffic'),'Insert directly before traffic information');
  assert.equal(state().mode,'selected');assert.equal(state().span,width===320?5:7);
  assert.equal(doc.querySelector('.kpmap-map-credit'),null,'Remove the credit row between map and slider');
  assert.equal(doc.querySelector('.kpmap-inline-credit').parentElement,map.getContainer(),'Keep the credit visible inside the map, including fullscreen');
  assert.equal(state().available,false);assert(range.disabled);assert.equal(panel.querySelector('output').textContent,'—');
  await select('sanyo',294);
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
  assert.equal(state().kp,294.1);assert.equal(state().baseKp,294);assert.equal(panel.querySelector('.kr-number'),label,'Reuse tick DOM within the same kilometre');
  assert.equal(doc.querySelector('#q').value,'294.1');
  let pans=0;const panTo=map.panTo;map.panTo=function(...args){pans++;return panTo.apply(this,args);};
  pointer('pointerdown',width*.2);pointer('pointermove',width*.7);await wait(40);
  assert.equal(pans,0,'Do not pan the map during dragging');assert(state().kp>294.1);
  pointer('pointerup',width*.7);await wait(380);assert.equal(pans,1,'One navigation per release');assert.equal(state().baseKp,294);
  for(let i=0;i<3;i++)await swipe(width*.75);
  assert(state().kp>304,'Repeated swipes continue beyond the initial 10km');
  const selected=w.eval('pickedKp'),current=nearestMark(D.sanyo.marks,state().kp);
  assert.equal(selected[2],current[0]);assert.equal(doc.querySelector('#q').value,current[0].toFixed(1));
  await wait(300);assert.equal(map.getZoom(),zoom);
  assert(map.latLngToContainerPoint(current.slice(1)).distanceTo(map.getSize().divideBy(2))<1.5,'The recorded KP is centered within the map pixel grid');
  assert(doc.querySelector('.kplabel.picked'));
  panel.querySelector('.kr-reset').click();await wait(380);assert.equal(state().kp,294);
  const before=state().kp,beforePans=pans;
  pointer('pointerdown',120,10);pointer('pointermove',121,50);pointer('pointerup',121,50);await wait(50);
  assert.equal(state().kp,before);assert.equal(pans,beforePans,'Vertical scrolling must not select a KP');
  pointer('pointerdown',width*.625);pointer('pointerup',width*.625);await wait(380);
  assert.equal(state().kp,nearestMark(D.sanyo.marks,294-(width===320?5:7)*.25)[0],'A right-side tap selects the corresponding smaller KP');
  mode.value='gps';mode.dispatchEvent(new w.Event('change'));await wait(20);
  assert.equal(state().available,false,'GPS mode never substitutes a selected KP');assert(range.disabled);
  app.gps(D.sanyo.marks.find(m=>m[0]===296).slice(1));await wait(350);
  assert.equal(state().mode,'gps');assert.equal(state().roadKey,'sanyo');assert.equal(state().kp,296);
  await swipe(width*.4);const explored=state().kp;
  w.dispatchEvent(new w.CustomEvent('kpmap-road-location',{detail:{routeKey:'sanyo',kp:296.1,roadDistance:0}}));await wait(80);
  assert.equal(state().kp,explored,'GPS updates do not undo exploration');assert.equal(state().baseKp,296.1);
  panel.querySelector('.kr-reset').click();await wait(380);assert.equal(state().kp,296.1);
  app.gpsError({code:2});await wait(20);assert.equal(state().available,false);assert(range.disabled);
  assert(panel.querySelector('.kr-empty').textContent.includes('取得できません'));
  await select('hiroshima_iwakuni',.5);mode.value='selected';mode.dispatchEvent(new w.Event('change'));await wait(350);
  assert.equal(state().roadKey,'hiroshima_iwakuni');assert.equal(state().kp,.5);
  assert.equal(state().fitted,true);assert(state().span<1);
  for(const rect of panel.querySelectorAll('.kr-facility-bg')){
   const left=Number(rect.getAttribute('x')),right=left+Number(rect.getAttribute('width'));
   assert(left>=2.99&&right<=width-2.99,'Keep short-road endpoint facility names fully visible');
  }
  const track=panel.querySelector('.kr-track');
  assert(Math.abs(Number(track.getAttribute('x1'))-16)<.01);
  assert(Math.abs(Number(track.getAttribute('x2'))-(width-16))<.01,'The complete 1.5km road fills the slider');
  const fixedTick=panel.querySelector('.kr-number');
  pointer('pointerdown',width*.25);pointer('pointerup',width*.25);await wait(380);
  assert(state().kp>1&&state().kp<1.5,'Short-road clicks map to the fitted road extent');
  assert.equal(panel.querySelector('.kr-number'),fixedTick,'The fitted short-road axis remains still while the handle moves');
  assert.equal(panel.style.getPropertyValue('--kr-road'),D.hiroshima_iwakuni.color);
  await swipe(-width*4);assert.equal(state().kp,D.hiroshima_iwakuni.marks.at(-1)[0]);
  await swipe(width*4);assert.equal(state().kp,D.hiroshima_iwakuni.marks[0][0]);
  pointer('pointerdown',width*.75);pointer('pointerup',width*.75);
  app.hidden=true;doc.dispatchEvent(new w.Event('visibilitychange'));
  assert.equal(state().kp,w.eval('pickedKp[2]'),'Hiding during a transition keeps the ruler and actual selection consistent');
  app.hidden=false;doc.dispatchEvent(new w.Event('visibilitychange'));
  const q=doc.querySelector('#q');q.value='9999';q.dispatchEvent(new w.Event('input'));
  assert.equal(state().available,false);assert.equal(panel.querySelectorAll('.kr-facility-text').length,0);
  map.panTo=panTo;assert.deepEqual(app.errors,[]);app.close();
 }
 const css=fs.readFileSync('kp-ruler.css','utf8');
 assert(css.includes('prefers-reduced-motion'));assert(css.includes('touch-action:pan-y'));assert(!css.includes('infinite'));
 assert(css.includes('height:58px'));assert(css.includes('left:50%'));
 console.log('PASS: reversed axis/gestures/keyboard; phone ±5 and PC ±7; fitted 1.5km road; integer labels; no facility stems; shared credit/scale row; real data; GPS/error states; tick reuse; release-only navigation; header/map sync; endpoints.');
})().catch(error=>{console.error(error);process.exit(1);});
