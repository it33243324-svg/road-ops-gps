const assert=require('node:assert/strict'),create=require('./app-harness.cjs');
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
(async()=>{for(const width of [390,1280]){
 const app=await create('dist',{width,height:900});try{
  const w=app.window,d=w.document,map=app.map,m=map.getContainer(),api=w.KPMAPKpRuler,panel=d.getElementById('kpmapKpRuler'),range=panel.querySelector('.kr-range'),q=d.getElementById('q'),traffic=d.querySelector('section.traffic');
  assert.equal(api.getState().embedded,true);assert.equal(panel.parentElement,m);assert(m.classList.contains('kpmap-slider-inside'));
  let rulerHeight=216,scroll=0;const viewport=new w.EventTarget();Object.defineProperty(viewport,'height',{value:900});Object.defineProperty(w,'visualViewport',{value:viewport,configurable:true});Object.defineProperty(w,'innerHeight',{value:900,configurable:true});Object.defineProperty(w,'scrollY',{get:()=>scroll,configurable:true});
  m.getBoundingClientRect=()=>({left:0,top:100-scroll,height:m.clientHeight});panel.getBoundingClientRect=()=>({height:rulerHeight});d.getElementById('msg').getBoundingClientRect=()=>({height:24});Object.defineProperty(m,'clientHeight',{get:()=>parseFloat(m.style.getPropertyValue('--kpmap-overview-map-height'))||630,configurable:true});
  const nearest=m.querySelector('.location-panel');
  nearest.getBoundingClientRect=()=>({left:12,right:282,width:270});
  const zoom=map.getZoom(),center=map.getCenter();api.fitViewport();const embeddedHeight=parseFloat(m.style.getPropertyValue('--kpmap-overview-map-height'));assert(100+embeddedHeight+24<=884,'Map and embedded controls share one viewport budget');assert(embeddedHeight>=rulerHeight+160);assert.equal(m.style.getPropertyValue('--kpmap-slider-dock-height'),'216px');
  assert.equal(m.classList.contains('kpmap-slider-beside'),width===1280);
  if(width===1280){assert.equal(m.style.getPropertyValue('--kpmap-slider-dock-left'),'294px');nearest.getBoundingClientRect=()=>({left:12,right:432,width:420});api.fitViewport();assert.equal(m.style.getPropertyValue('--kpmap-slider-dock-left'),'444px','Ruler follows the changing width of the nearest KP card');}
  q.value='294';q.dispatchEvent(new w.Event('input'));await wait(80);assert.equal(api.getState().kp,294);
  let clicks=0;map.on('click',()=>clicks++);const selection=w.eval('pickedKp[2]');panel.querySelector('.kr-span').dispatchEvent(new w.MouseEvent('click',{bubbles:true}));assert.equal(clicks,0);assert.equal(w.eval('pickedKp[2]'),selection,'A slider control click does not deselect the chosen KP');
  range.dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowLeft',bubbles:true,cancelable:true}));await wait(100);assert.equal(api.getState().kp,294.1);assert.equal(map.getZoom(),zoom,'Slider keyboard movement does not also zoom the map');
  panel.querySelector('.kr-span').dispatchEvent(new w.WheelEvent('wheel',{deltaY:100,bubbles:true,cancelable:true}));await wait(150);assert.equal(map.getZoom(),zoom,'Wheel input on slider controls cannot leak into map zoom');
  const output=panel.querySelector('output'),chosen=api.getState().kp;
  api.setEmbedded(false);api.fitViewport();await wait(60);assert.equal(panel.nextElementSibling,traffic);assert.equal(api.getState().kp,chosen);assert(!m.classList.contains('kpmap-slider-inside'));assert(parseFloat(m.style.getPropertyValue('--kpmap-overview-map-height'))<embeddedHeight,'Returning outside restores the original shorter map budget');
  api.setEmbedded(true);api.fitViewport();await wait(60);assert.equal(panel.parentElement,m);assert.equal(panel.querySelector('output'),output,'Reverting and re-docking reuses the working slider');assert.equal(api.getState().kp,chosen);
  q.blur();range.blur();rulerHeight=380;api.fitViewport();const height=parseFloat(m.style.getPropertyValue('--kpmap-overview-map-height'));assert.equal(m.style.getPropertyValue('--kpmap-slider-dock-height'),'380px');assert.equal(height,embeddedHeight,'Additional PIN rows are inside the map, not deducted a second time');
  scroll=400;api.fitViewport();assert.equal(parseFloat(m.style.getPropertyValue('--kpmap-overview-map-height')),height,'Scrolling does not change the map height');
  m.classList.add('map-fullscreen');rulerHeight=260;d.dispatchEvent(new w.Event('fullscreenchange'));await wait(60);assert.equal(panel.parentElement,m);assert.equal(m.style.getPropertyValue('--kpmap-slider-dock-height'),'260px','Fullscreen still measures the dock for the nearest-KP window and credit');m.classList.remove('map-fullscreen');
  if(width===1280){
   // A wide map can leave only a narrow plot beside the nearest-KP card.
   const plot=panel.querySelector('.kr-plot'),caption=panel.querySelector('.kr-span-caption');
   const resizePlot=async size=>{Object.defineProperty(plot,'clientWidth',{value:size,configurable:true});w.dispatchEvent(new w.Event('resize'));await wait(70);};
   await resizePlot(370);
   assert.equal(w.getComputedStyle(caption).display,'none','Leave the center of a narrow dock free for the KP readout');
   assert.equal(panel.querySelector('.kr-span').getAttribute('aria-label'),'スライダー倍率');
   const mark=w.eval('D.hiroshima_iwakuni.marks.find(m=>m[0]===.8)');
   w.eval('pickKp('+[mark[1],mark[2],mark[0]].join(',')+',null,"hiroshima_iwakuni")');
   const controls=panel.querySelector('.kr-controls');
   assert.equal(w.getComputedStyle(controls).justifyContent,'space-between','The fitted-road label and scale occupy opposite ends');
   assert.equal(w.getComputedStyle(controls).flexDirection,'row-reverse','Scale moves to the free side of the readout');
   await resizePlot(740);
   assert.notEqual(w.getComputedStyle(caption).display,'none','Restore the caption when the dock has room');
   assert.notEqual(w.getComputedStyle(controls).justifyContent,'space-between');
  }
  assert.deepEqual(app.errors,[]);console.log('PASS embedded slider',width,': viewport budget, reversible placement, KP state/node reuse, wheel/click isolation, PIN space, scrolling and fullscreen offsets');
 }finally{app.close();}
}})().catch(error=>{console.error(error);process.exitCode=1;});
