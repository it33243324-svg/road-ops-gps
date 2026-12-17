const assert=require('node:assert/strict'),core=require('../pin-plan-core.js'),create=require('./app-harness.cjs');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
let running=null;
const down={phone:294.2,stand:294.4,start:294.8,end:295.8,distance:300};
for(const road of ['sanyo','chugoku','hiroshima','hiroshima_iwakuni']){
  const a=core.calculate(down,road);assert.equal(a.directionText,'下り');assert.equal(a.finish,295.1);assert.equal(a.total,1);
  const b=core.calculate({stand:295.6,start:295.2,end:294.2,distance:250},road);assert.equal(b.directionText,'上り');assert.equal(b.finish,294.95);assert.equal(b.total,1);assert.equal(b.error,'');
}
assert.equal(core.calculate({stand:295.6,start:295.2,end:'',distance:300},'sanyo').directionText,'上り');
assert.equal(core.calculate({start:295.2,distance:300},'sanyo').directionText,'上下線未判定');
assert.equal(core.calculate({start:295.2,distance:300},'sanyo').finish,null);
assert.equal(core.calculate({start:'',end:295.2,distance:300},'sanyo').total,null);
assert(core.calculate({...down,distance:1500},'sanyo').error.includes('越え'));
assert(core.calculate({...down,stand:295.5},'sanyo').error.includes('順序'));
assert(core.calculate({...down,end:294.8},'sanyo').error.includes('別のKP'));
assert(core.calculate({...down,distance:0},'sanyo').error.includes('1m'));
assert.equal(core.number(''),null);assert.equal(core.number(null),null);assert.equal(core.number(Infinity),null);
const route={marks:[[0,34,132],[.1,34.001,132.002],[1.4,34.01,132.02],[1.5,34.011,132.022]]};
assert.deepEqual(core.coordinate(route,0),[34,132]);assert.deepEqual(core.coordinate(route,.05),[34.0005,132.001]);assert.equal(core.coordinate(route,.75),null);assert.equal(core.coordinate(route,-1),null);assert.equal(core.coordinate(route,2),null);
for(const width of [320,390,440,700,736,1280]){
  const p=core.packLabels([1,2,3,4,5].map((x,i)=>({key:String(i),x:width/2+x})),width);
  for(const a of p.labels){assert(a.left>=0&&a.left+a.width<=width);for(const b of p.labels)if(a!==b&&a.lane===b.lane)assert(a.left+a.width<=b.left||b.left+b.width<=a.left);}
}
for(const width of [320,390,736,1280,1815]){
 const p=core.packLabels([...Array.from({length:5},(_,i)=>({key:String(i),x:width/2+i})),{key:'controls',x:width+1,width:168}],width);
 for(const a of p.labels){assert(a.left>=0&&a.left+a.width<=width);for(const b of p.labels)if(a!==b&&a.lane===b.lane)assert(a.left+a.width<=b.left||b.left+b.width<=a.left);}
 assert(p.labels.find(x=>x.key==='controls').width===168);
}
const group=[{key:'stand',x:10,width:58},{key:'phone',x:12,width:58},{key:'start',x:15,width:58},{key:'end',x:305,width:58}];
const atShift=dx=>core.movingLabels(group.map(p=>({...p,x:p.x+dx})));
const packedBefore=atShift(0),packedAfter=atShift(-16);
for(let i=0;i<packedBefore.length;i++){
 assert(Math.abs(packedAfter[i].left-packedBefore[i].left+16)<1e-8,'The whole group translates unchanged as points cross the ruler edge');
 if(i)assert(packedBefore[i].left>=packedBefore[i-1].left+packedBefore[i-1].width+7-1e-8);
}
(async()=>{
 for(const width of [390,1280]){
  const app=await create('dist',{width,height:950}),w=app.window,doc=w.document,map=app.map,D=w.eval('D');
  running=app;
  // jsdom lacks SVG geometry. Derive the path's metric from Leaflet's rendered vertices.
  const vertices=path=>[...(path.getAttribute('d')||'').matchAll(/[ML]\s*(-?[\d.]+)[ ,]+(-?[\d.]+)/g)].map(m=>[Number(m[1]),Number(m[2])]);
  const spans=path=>vertices(path).slice(1).map(([x,y],i)=>{const [a,b]=vertices(path)[i];return {a,b,dx:x-a,dy:y-b,len:Math.hypot(x-a,y-b)};});
  w.SVGElement.prototype.getTotalLength=function(){return spans(this).reduce((n,s)=>n+s.len,0);};
  w.SVGElement.prototype.getPointAtLength=function(d){
    const path=spans(this);for(const s of path){if(s.len>0&&d<=s.len)return {x:s.a+s.dx*d/s.len,y:s.b+s.dy*d/s.len};d-=s.len;}
    const [x,y]=vertices(this).at(-1)||[0,0];return {x,y};
  };
  Object.defineProperty(w,'innerWidth',{configurable:true,get:()=>app.width});
  const api=w.KPMAPPinPlan,dialog=doc.getElementById('kpmapPinWindow'),ruler=doc.getElementById('kpmapKpRuler');
  const pinRoad=dialog.querySelector('.kp-pin-road-select');
  assert.deepEqual(Array.from(pinRoad.options,o=>o.value),['sanyo','chugoku','hiroshima','hiroshima_iwakuni']);
  assert.equal(pinRoad.value,'sanyo');
  const $=s=>dialog.querySelector(s),input=(key,value)=>{const el=$('[data-pin-value="'+key+'"]');el.value=String(value);el.dispatchEvent(new w.Event('input',{bubbles:true}));};
  const fill=values=>Object.entries(values).forEach(([key,value])=>input(key,value));
  assert(api);assert.deepEqual(app.errors,[]);assert(!dialog.open);assert(doc.querySelector('#gmap').nextElementSibling.querySelector('.kp-pin-launch')); assert.equal(doc.querySelectorAll('.kp-pin-launch').length,2);
  for(const launch of doc.querySelectorAll('.kp-pin-launch')){
    assert.equal(launch.textContent,'規制');assert.equal(launch.parentElement.querySelectorAll('button').length,1,'Each outer launcher is one whole button');
    assert.equal(launch.getAttribute('aria-haspopup'),'dialog');assert.equal(launch.getAttribute('aria-controls'),dialog.id);
  }
  assert.equal(doc.querySelectorAll('.kp-pin-toggle,.kp-pin-display').length,0,'The separate display switch is retired');
  assert(!dialog.textContent.includes('PIN'),'User-facing title uses 規制');
  assert.equal(api.getState().distance,300);assert.equal(api.getState().points.length,0);assert.equal($('[data-pin-value="start"]').value,'');
  assert($('.kp-pin-view').disabled,'Viewing requires a valid regulation range');
  assert.equal($('.kp-pin-done'),null,'Only the upper × closes the PIN window');
  assert.deepEqual(Array.from(dialog.querySelectorAll('[data-pin-value]'),e=>e.dataset.pinValue),['phone','stand','start','finish','end','distance'],'Taper distance follows End');
  assert.deepEqual(Array.from(dialog.querySelectorAll('.kp-pin-phase>span'),e=>e.textContent),['立標区間','テーパー','平行部']);
  for(const key of ['phone','stand','start','end']){const el=$('[data-pin-value="'+key+'"]');assert(el.parentElement.classList.contains('is-empty'));assert.equal(el.placeholder,'未入力');}
  assert(!$('[data-pin-value="finish"]').parentElement.classList.contains('is-empty'),'Automatic fields are not marked as missing');
  doc.querySelector('#gmap').nextElementSibling.querySelector('.kp-pin-launch').click();assert(dialog.open);assert.equal(api.getState().modal,width<=700);assert.equal(dialog.getAttribute('aria-modal'),String(width<=700));
  doc.querySelector('.kp-pin-launch').click();assert(!dialog.open,'Pressing the launcher again closes the editor');assert.equal(api.getState().enabled,false,'The launcher closes and hides regulation content together');
  doc.querySelector('.kp-pin-launch').click();assert(dialog.open,'The next press opens the editor again');
  if(width<=700){assert(doc.querySelector('.kpmap-toolbar').closest('[inert]'));assert(doc.body.classList.contains('kp-pin-modal-open'));assert.equal(dialog.parentElement,doc.body,'Unsupported native dialogs still escape the clipped map');}
  else{assert(!doc.querySelector('[inert]'));assert.equal(dialog.parentElement,map.getContainer());map.panBy([12,0],{animate:false});assert(dialog.open,'Desktop browsing keeps PIN open');}
  fill(down);await wait(80);
  for(const key of ['phone','stand','start','end'])assert(!$('[data-pin-value="'+key+'"]').parentElement.classList.contains('is-empty'));
  assert.deepEqual(Array.from(dialog.querySelectorAll('.kp-pin-phase output'),e=>e.textContent),['0.4 km','300 m','0.7 km']);
  assert.equal(api.getState().finish,295.1);assert.equal($('.kp-pin-road-direction').textContent,'下り');assert.equal($('.kp-pin-total').textContent,'1km');assert($('[data-pin-value="finish"]').readOnly);
  const badges=[...ruler.querySelectorAll('.kr-pin-label')];
  assert.equal(new Set(badges.map(badge=>badge.style.top)).size,1,'Five compact badges fit in one row');
  assert(badges.every(badge=>badge.firstElementChild.classList.contains('kp-pin-visual')&&badge.lastElementChild.tagName==='SMALL'),'KP appears below the icon');
  assert.equal(doc.querySelectorAll('.kp-pin-map-anchor').length,5);assert.equal(doc.querySelectorAll('.kp-pin-map-label').length,5);assert.equal(ruler.querySelectorAll('.kr-pin-label').length,5);
  for(const label of Object.values(core.names)){
    for(const selector of ['.kp-pin-map-anchor','.kp-pin-map-label','.kr-pin-label']){
      const marker=[...doc.querySelectorAll(selector)].find(e=>e.getAttribute('aria-label').startsWith(label+' '));
      assert(marker);assert.equal(marker.dataset.pinName,label);assert(!marker.textContent.includes(label),'Name is reserved for hover or keyboard focus');
      if(selector!=='.kp-pin-map-label')assert(marker.querySelector('.traffic-icon-gloss .traffic-icon-sheen'));
    }
  }
  const leaders=[...ruler.querySelectorAll('.kr-pin-leaders path')].map(e=>e.getAttribute('d').match(/M([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)/).slice(1).map(Number));
  assert(leaders.some(([left,,right])=>Math.abs(left-right)>1),'Close KP values use slanted links to separated badges');
  const rail=96+parseFloat(ruler.style.getPropertyValue('--kr-axis-shift'));
  assert(leaders.every(([,top,,bottom])=>bottom===rail&&bottom-top<=43),'Leaders end on the dots and stay short');
  const mapLines=[...doc.querySelectorAll('.kp-pin-section')],rulerLines=[...ruler.querySelectorAll('.kr-pin-sections line')];
  assert.equal(mapLines.length,3);assert.equal(rulerLines.length,3);
  const mapSheen=doc.querySelector('.leaflet-pinPlan-pane .kp-regulation-sheen')||mapLines[0].parentNode.querySelector('.kp-regulation-sheen');
  const rulerSheen=ruler.querySelector('.kp-regulation-sheen');
  for(const [sheen,sources] of [[mapSheen,mapLines],[rulerSheen,rulerLines]]){
    assert(sheen,'The regulation range has one running sheen');
    assert.equal(sheen.getAttribute('pointer-events'),'none');
    assert.deepEqual([...sheen.querySelectorAll('mask use')].map(use=>use.getAttribute('href')),sources.map(node=>'#'+node.id));
    const stops=sheen.querySelectorAll('stop');
    assert.equal(stops[3].getAttribute('stop-color'),'rgb(255,255,255)');
    assert.equal(stops[1].getAttribute('stop-color'),mapSheen.querySelectorAll('stop')[1].getAttribute('stop-color'));
    assert.notEqual(stops[1].getAttribute('stop-color'),stops[3].getAttribute('stop-color'));
  }
  const beam=rulerSheen.querySelector('[mask] > g'),beforeSweep=beam.getAttribute('transform');
  await wait(55);
  assert.notEqual(beam.getAttribute('transform'),beforeSweep,'The light keeps moving');
  for(const line of [...mapLines,...rulerLines])assert.equal(line.getAttribute('stroke'),core.sectionColors.sanyo);
  assert(!doc.querySelector('.kp-pin-key').hidden);
  for(const key of core.keys){
    const mapIcon=doc.querySelector('.kp-pin-map-anchor[data-pin-point="'+key+'"] svg[data-pin-icon="'+key+'"]'),rulerIcon=ruler.querySelector('.kr-pin-label[data-pin-point="'+key+'"] svg[data-pin-icon="'+key+'"]');
    assert(mapIcon&&rulerIcon);assert.equal(mapIcon.getAttribute('aria-hidden'),'true');
    const color=mapIcon.querySelector('rect').getAttribute('fill');
    assert.equal(rulerIcon.closest('.kr-pin-label').style.getPropertyValue('--pin-color'),color);
    assert.equal(ruler.querySelector('.kr-pin-link[data-annotation="'+key+'"]').getAttribute('stroke'),color);
    assert.equal(ruler.querySelector('.kr-pin-sections circle[data-annotation="'+key+'"]').getAttribute('fill'),color);
    if(key==='stand'){assert.equal(mapIcon.querySelector('rect').getAttribute('fill'),'#18584d');assert.equal(mapIcon.innerHTML,rulerIcon.innerHTML);assert.equal(mapIcon.querySelector('path').getAttribute('fill'),'#f6fff6');}
    if(key==='start'||key==='finish')assert.equal(mapIcon.querySelector('rect').getAttribute('fill'),key==='start'?'#ffe370':'#b6222d');
  }
  assert(ruler.classList.contains('has-pin-plan'));assert(w.KPMAPKpRuler.getState().available,'PIN can supply a ruler reference before the first normal KP selection');
  assert.equal(w.eval('pickedKp'),null,'PIN input does not overwrite the ordinary KP selection');
  const entered=()=>Array.from(dialog.querySelectorAll('[data-pin-value]'),e=>e.value);
  const beforeToggle=entered();
  for(const launch of doc.querySelectorAll('.kp-pin-launch')){
    launch.click();assert(!dialog.open);assert(!doc.querySelector('[inert]'));assert.equal(api.getState().enabled,false);assert(doc.querySelector('.kp-pin-map-overlay').hidden);
    assert.equal(doc.querySelector('.kp-regulation-sheen'),null,'Hiding regulation also removes the animation');
    for(const other of doc.querySelectorAll('.kp-pin-launch')){assert.equal(other.getAttribute('aria-expanded'),'false');assert(other.getAttribute('aria-label').includes('開く'));}
    assert.deepEqual(entered(),beforeToggle,'Closing retains all entered and calculated values');assert.equal(ruler.querySelectorAll('.kr-pin-label').length,0,'The launcher hides the slider plan too');
    launch.click();assert(dialog.open);
    for(const other of doc.querySelectorAll('.kp-pin-launch')){assert.equal(other.getAttribute('aria-expanded'),'true');assert(other.getAttribute('aria-label').includes('閉じる'));}
    assert.deepEqual(entered(),beforeToggle,'Reopening retains all inputs');
  }
  const enter=element=>element.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));
  const order=['phone','stand','start','end'];
  for(let i=0;i<order.length-1;i++){
    const current=$('[data-pin-value="'+order[i]+'"]');current.focus();enter(current);
    assert.equal(doc.activeElement,$('[data-pin-value="'+order[i+1]+'"]'),'Enter skips automatic and distance controls');
  }
  enter(doc.activeElement);assert.equal(doc.activeElement,$('.kp-pin-view'),'The last field focuses View without activating it');assert(dialog.open);
  const composing=$('[data-pin-value="phone"]');composing.focus();composing.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter',isComposing:true,bubbles:true,cancelable:true}));assert.equal(doc.activeElement,composing);
  const automatic=$('[data-pin-value="finish"]');automatic.focus();enter(automatic);assert.equal(doc.activeElement,automatic);
  $('[data-distance="custom"]').click();const customDistance=$('[data-pin-value="distance"]');customDistance.focus();enter(customDistance);assert.equal(doc.activeElement,customDistance,'Enter does not navigate from taper-distance input');$('[data-distance="300"]').click();
  const view=$('.kp-pin-view');assert(!view.disabled);assert.equal(view.parentElement.lastElementChild,view);
  const fit=map.fitBounds;let fitCalls=0,fitOptions,expectedOverview,fitBounds;
  map.fitBounds=function(bounds,options){fitCalls++;fitOptions=options;fitBounds=bounds;const padding=w.L.point(options.paddingTopLeft).add(w.L.point(options.paddingBottomRight));expectedOverview=Math.max(this.getMinZoom(),Math.min(17,this.getBoundsZoom(bounds,false,padding))-1);return fit.call(this,bounds,options);};
  view.click();await wait(50);map.fitBounds=fit;
  assert.equal(fitCalls,1,'View fits once without an extra mobile close fit');assert(Math.abs(fitOptions.maxZoom-expectedOverview)<1e-7);assert(Math.abs(map.getZoom()-expectedOverview)<1e-7,'View leaves one full zoom level beyond the previous padded fit');assert.equal(fitOptions.animate,false);
  assert.equal(api.getState().open,width>700,'Desktop keeps its window; mobile closes the modal');
  assert(fitBounds.isValid()&&map.getBounds().contains(fitBounds),'Overview still fits the full hidden regulation geometry');
  const overviewZoom=map.getZoom();api.open();view.click();await wait(40);assert.equal(map.getZoom(),overviewZoom,'Repeated viewing keeps the same overview rather than zooming out again');
  assert.equal(api.getState().start,294.8);assert.equal(w.eval('pickedKp'),null);api.open();
  const paths=Array.from(doc.querySelectorAll('.kp-pin-section'));const marker=doc.querySelector('.kp-pin-map-label[data-pin-point="start"]');
  map.panBy([10,5],{animate:false});await wait(40);assert.equal(doc.querySelector('.kp-pin-map-label[data-pin-point="start"]'),marker);assert.deepEqual(Array.from(doc.querySelectorAll('.kp-pin-section')),paths,'Pan reuses section paths and point DOM');
  const mapOverlay=doc.querySelector('.kp-pin-map-overlay');
  map.fire('zoomstart');assert(mapOverlay.hidden);map.fire('zoomend');await wait(40);assert(!mapOverlay.hidden);
  function checkMapLeaders(){
    const pointList=api.getState().points;
    const visible=[...mapOverlay.querySelectorAll('line[visibility="visible"]')];
    assert(visible.length,'At least one projected regulation point is visible');
    for(const line of visible){
      const {segment}=pointList.find(p=>p.key===line.dataset.pinPoint);assert(segment);
      const project=p=>map.layerPointToContainerPoint(map.project(p).subtract(map.getPixelOrigin()));
      const tangent=project(segment[1]).subtract(project(segment[0]));
      const x1=Number(line.getAttribute('x1')),y1=Number(line.getAttribute('y1'));
      const dx=Number(line.getAttribute('x2'))-x1,dy=Number(line.getAttribute('y2'))-y1;
      assert(Math.hypot(dx,dy)<62,'The line stops at the icon instead of extending to the KP label');
      assert(Math.abs(dx*tangent.x+dy*tangent.y)<.001*Math.max(1,Math.hypot(tangent.x,tangent.y)),'Leader follows the local screen-space road normal');
      const icon=mapOverlay.querySelector('.kp-pin-map-anchor[data-pin-point="'+line.dataset.pinPoint+'"]');
      const [,x,y]=icon.style.transform.match(/translate3d\(([-.\d]+)px,([-.\d]+)px,0\)/);
      assert(Math.hypot(Number(x)-x1-dx,Number(y)-y1-dy)<.02,'The line ends in the icon');
      const key=line.dataset.pinPoint,dot=mapOverlay.querySelector('.kp-pin-map-dot[data-pin-point="'+key+'"]');
      const background=icon.querySelector('svg rect').getAttribute('fill');
      assert.equal(line.getAttribute('stroke'),background);assert.equal(dot.getAttribute('fill'),background);
      const label=mapOverlay.querySelector('.kp-pin-map-label[data-pin-point="'+key+'"]');
      assert.equal(label.style.getPropertyValue('--pin-color'),background,'The KP frame uses the same background color as its icon');
      assert.equal(Number(dot.getAttribute('cx')),x1);assert.equal(Number(dot.getAttribute('cy')),y1);
    }
  }
  checkMapLeaders();map.setBearing(37);await wait(40);checkMapLeaders();map.setBearing(0);await wait(40);
  const tracked=api.getState().points.find(p=>p.key==='start');
  const sourceDot=mapOverlay.querySelector('.kp-pin-map-dot[data-pin-point="start"]');
  const startLeader=mapOverlay.querySelector('.kp-pin-map-leader[data-pin-point="start"]');
  const relative=()=>['x','y'].map(k=>Number(startLeader.getAttribute(k+'2'))-Number(startLeader.getAttribute(k+'1')));
  const originalOffset=relative();let frames=0,lag=0,shifted=0;
  const watch=()=>{
    if(sourceDot.getAttribute('visibility')!=='visible'||startLeader.getAttribute('visibility')!=='visible')return;
    frames++;const projected=map.latLngToContainerPoint(tracked.point);
    if(Number(sourceDot.getAttribute('cx'))!==projected.x||Number(sourceDot.getAttribute('cy'))!==projected.y)lag++;
    if(relative().some((v,i)=>Math.abs(v-originalOffset[i])>.01))shifted++;
  };
  map.on('move',watch);map.panBy([28,9],{duration:.18,animate:true});await wait(270);map.off('move',watch);
  assert(frames>2,'Observe actual animated map frames');
  assert.equal(lag,0,'The dot is aligned in the same animation frame, without a second RAF');
  assert.equal(shifted,0,'The icon keeps its offset during the glide');

  const originalZoom=map.getZoom(),pointNodes=[...doc.querySelectorAll('.kp-pin-map-anchor,.kp-pin-map-label')];let previousScale=0;
  for(const zoom of [9,12.6,15,17]){map.setZoom(zoom,{animate:false});await wait(50);const scale=Number(mapOverlay.style.getPropertyValue('--pin-scale'));assert(scale>previousScale&&scale>=.58&&scale<=1.12,'Pins grow with map zoom within bounded sizes');previousScale=scale;assert.deepEqual([...doc.querySelectorAll('.kp-pin-map-anchor,.kp-pin-map-label')],pointNodes,'Zoom resizes existing point DOM');assert(marker.style.transform.includes('scale(var(--pin-scale))'));}
  map.setZoom(originalZoom,{animate:false});await wait(40);
  app.hidden=true;doc.dispatchEvent(new w.Event('visibilitychange'));const oldTransform=marker.style.transform;
  map.panBy([20,7],{animate:false});await wait(40);assert.equal(marker.style.transform,oldTransform,'Hidden pages pause PIN point rendering');
  app.hidden=false;doc.dispatchEvent(new w.Event('visibilitychange'));await wait(40);assert.notEqual(marker.style.transform,oldTransform,'PIN points catch up when the page returns');
  $('[data-distance="200"]').click();assert.equal(api.getState().finish,295);$('[data-distance="custom"]').click();input('distance',250);assert.equal(api.getState().finish,295.05);
  fill({phone:295.8,stand:295.6,start:295.2,end:294.2});await wait(40);assert.equal(api.getState().directionText,'上り');assert.equal(api.getState().finish,294.95);assert.equal(api.getState().total,1);assert.equal($('.kp-pin-error').textContent,'');
  input('distance',2000);assert($('.kp-pin-error').textContent.includes('越え'));assert.equal(doc.querySelectorAll('.kp-pin-section').length,0);assert.equal(ruler.querySelectorAll('.kr-pin-sections line').length,0);input('distance',250);
  input('start','');assert.equal($('[data-pin-value="finish"]').value,'');assert.equal($('.kp-pin-total').textContent,'—km');input('start',295.2);
  $('.kp-pin-close').click();await wait(50);assert(!dialog.open);assert(!doc.querySelector('[inert]'));assert(!doc.body.classList.contains('kp-pin-modal-open'));assert.equal(doc.querySelectorAll('.kp-pin-map-label').length,5,'Closing preserves pins');assert.equal(ruler.querySelectorAll('.kr-pin-label').length,5,'Closing preserves ruler display');
  const before=map.getCenter();ruler.querySelector('[data-pin-point="end"]').click();await wait(40);assert.equal(api.getState().active,'end');assert(map.latLngToContainerPoint(api.getState().points.find(p=>p.key==='end').point).distanceTo(map.getSize().divideBy(2))<1.5);assert.equal(w.eval('pickedKp'),null);
  api.open();
  const values=()=>Object.fromEntries(Array.from(dialog.querySelectorAll('[data-pin-value]'),e=>[e.dataset.pinValue,e.value]));
  const beforeRoadChange=values();
  const select=doc.getElementById('r');pinRoad.value='hiroshima_iwakuni';pinRoad.dispatchEvent(new w.Event('change',{bubbles:true}));assert.equal(select.value,'hiroshima_iwakuni','PIN road selection synchronizes the map road');assert(dialog.open,'Changing the road inside PIN keeps its window open');await wait(40);assert.equal(api.getState().roadKey,'hiroshima_iwakuni');assert.equal(api.getState().points.length,0);assert.equal(api.getState().distance,250);assert.deepEqual(values(),beforeRoadChange,'Changing roads preserves every numeric field, including calculated results');assert(!$('.kp-pin-custom').hidden);assert.equal($('[data-distance="custom"]').getAttribute('aria-pressed'),'true');assert($('.kp-pin-error').textContent.includes('未収録'),'Unrecorded KP is reported without clearing or clamping it');
  for(const roadKey of ['hiroshima','chugoku','hiroshima_iwakuni']){pinRoad.value=roadKey;pinRoad.dispatchEvent(new w.Event('change',{bubbles:true}));assert.deepEqual(values(),beforeRoadChange,'All road options retain the same values');}
  api.open();$('[data-distance="300"]').click();fill({phone:.1,stand:.2,start:.4,end:1.2});await wait(40);assert.equal(api.getState().finish,.7);assert.equal(api.getState().total,.8);assert.equal(ruler.querySelectorAll('.kr-pin-label').length,5);assert(w.KPMAPKpRuler.getState().fitted);
  const range=ruler.querySelector('.kr-range');api.close();range.dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowLeft',bubbles:true,cancelable:true}));await wait(50);assert(w.eval('pickedKp'),'The original slider still commits a normal recorded KP');
  input('phone',0);input('stand','');assert(!$('[data-pin-value="phone"]').parentElement.classList.contains('is-empty'),'Zero is a filled KP');assert($('[data-pin-value="stand"]').parentElement.classList.contains('is-empty'));const editedValues=values();
  select.value='sanyo';select.dispatchEvent(new w.Event('change',{bubbles:true}));await wait(40);assert.equal(pinRoad.value,'sanyo','The map road selector also synchronizes the PIN window');assert.deepEqual(values(),editedValues,'Changing the main map road also preserves edited inputs instead of restoring an old road snapshot');assert.equal(api.getState().phone,0);assert.equal(api.getState().stand,null);assert.equal(api.getState().start,.4);assert.equal(api.getState().distance,300);
  api.open();app.width=width===390?1280:390;w.dispatchEvent(new w.Event('resize'));assert.equal(api.getState().modal,app.width<=700);assert.equal(doc.body.classList.contains('kp-pin-modal-open'),app.width<=700);
  if(app.width<=700){const controls=[...dialog.querySelectorAll('button,input,select')].filter(e=>!e.disabled&&!e.closest('[hidden]'));controls.at(-1).focus();controls.at(-1).dispatchEvent(new w.KeyboardEvent('keydown',{key:'Tab',bubbles:true,cancelable:true}));assert.equal(doc.activeElement,controls[0]);}
  dialog.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));assert(!dialog.open);assert(!doc.querySelector('[inert]'));
  api.open();map.remove();await wait(20);assert(!doc.getElementById('kpmapPinWindow'));assert(!doc.querySelector('.kp-pin-backdrop'));assert(!doc.body.classList.contains('kp-pin-modal-open'));
  assert.deepEqual(app.errors,[]);app.close();console.log('PASS PIN',width,': actual map/ruler, both directions, custom taper, full labels, correct geometry, modal restoration, shared inputs across roads, selection independence and teardown');
 }
})().catch(e=>{running?.close();console.error(e);process.exitCode=1});
