const assert=require('node:assert/strict'),policy=require('../omitted-label-dots.js'),create=require('./app-harness.cjs');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
// Verify exact screen-distance separation, including negative world cells.
for(const z of [7,9,10,11,12,12.4,12.6,13.2]){
 const gap=policy.minimumGap(z),index=policy.spacingIndex(gap),accepted=[];
 for(let i=0;i<1800;i++){
  const p={x:(i*73)%901-450,y:(i*31)%701-350};
  const expected=accepted.every(q=>(p.x-q.x)**2+(p.y-q.y)**2>=gap*gap);
  assert.equal(index.accept(p),expected);if(expected)accepted.push(p);
 }
}
(async()=>{const a=await create('dist',{width:390,height:844}),w=a.window,m=a.map,D=w.eval('D');
 // Exercise actual fractional zoom values in the DOM test environment.
 w.L.Browser.any3d=true;
 const p=D.sanyo.marks.find(x=>x[0]===296),layers=()=>Object.values(m._layers).filter(x=>x.options?.kpmapDotKind);
 const projections=line=>m.project(line.getLatLng(),m.getZoom());
 for(const z of [10,9.9,9,10,11,12,12.4,12.6,12.7,13,13.2,13.3,14,14.9,15,15.1,14.9,15,17]){
  m.setView(p.slice(1),z,{animate:false});await wait(100);const state=w.KPMAPOmittedLabelDots.getState(),dots=layers();
  assert(Math.abs(state.zoom-z)<1e-8,'Exercise the requested fractional reference scale');
  assert.equal(state.hidden,z<15,'Hide dots strictly below zoom 15');
  assert.equal(state.thinned,false,'No wide-scale thinning pass is needed while those scales are hidden');
  if(z<15){assert.equal(dots.length,0,'Remove all small dots below zoom 15');assert.equal(state.candidates,0,'Skip route scans while small dots are hidden');continue;}
  if(z===15)assert(dots.length>0,'Restore omitted KP dots at zoom 15 after returning from a wider view');
  assert(dots.every(x=>x.getRadius()===2.5&&x.options.fillColor==='#ffffff'&&x.options.color==='#596b7b'&&x.options.interactive===(x.options.kpmapDotKind==='kp')));
  const shown=new Set(w.eval('[...kpMarkers.values()]').map(x=>{const p=x.getLatLng();return p.lat+':'+p.lng}));
  assert(dots.filter(x=>x.options.kpmapDotKind==='kp').every(x=>{const p=x.getLatLng();return !shown.has(p.lat+':'+p.lng)}),'No dot duplicates a displayed KP anchor');
  if(z<=13.2){assert(dots.length<state.candidates,'Wide views reduce the number of points');const points=dots.map(projections);for(let i=0;i<points.length;i++)for(let j=0;j<i;j++)assert(points[i].distanceTo(points[j])>=state.minimumGap-1e-7);}
  else assert.equal(dots.length,state.candidates,'Closer scales retain every omitted anchor');
  if(z>=14)assert.equal(state.detailCount,0);if(z>=17)assert.equal(state.kpCount,0);
 }
 m.setView(p.slice(1),15.1,{animate:false});await wait(100);const before=new Set(layers().map(x=>{const p=x.getLatLng();return p.lat+':'+p.lng}));
 m.panBy([20,0],{animate:false});await wait(100);const overlap=layers().filter(x=>before.has(x.getLatLng().lat+':'+x.getLatLng().lng));assert(overlap.length>0);m.setBearing(47);await wait(100);
 const after=new Set(layers().map(x=>{const p=x.getLatLng();return p.lat+':'+p.lng}));assert(overlap.every(x=>after.has(x.getLatLng().lat+':'+x.getLatLng().lng)),'Rotation keeps retained world anchors stable');
 // Exercise the SVG dot input path above the pass-through Canvas, including expanded hit areas in
 // dense views where Leaflet would otherwise pick a later neighbouring dot.
 let mapClicks=0;m.on('click',()=>mapClicks++);
 async function clickDot(dot,offset=0){
  const pos=dot.getLatLng(),point=m.latLngToContainerPoint(pos),canvas=m.getPane('omittedLabelDotPane').querySelector('canvas'),rect=m.getContainer().getBoundingClientRect();
  assert.equal(canvas.style.pointerEvents,'none','Transparent Canvas pixels must pass input to TNs underneath');
  const hit=m.getPane('omittedLabelDotPane').querySelector('.kp-omitted-dot-hit');assert(hit);assert.equal(hit.style.pointerEvents,'fill');assert.equal(hit.getAttribute('fill-rule'),'nonzero','Overlapping dot hit circles must not cancel into holes');
  hit.dispatchEvent(new w.MouseEvent('click',{bubbles:true,clientX:rect.left+point.x+offset,clientY:rect.top+point.y}));
  await wait(100);
  const picked=w.eval('pickedKp'),mark=dot.options.kpmapDotMark;
  assert.equal(picked[2],mark[0],'Choose the nearest dot, not a neighbour with an overlapping hit area');
  assert.equal(picked[0],pos.lat);assert.equal(picked[1],pos.lng);
  assert(!layers().some(x=>x.options.kpmapDotKind==='kp'&&x.getLatLng().equals(pos)),'The chosen dot is replaced by its KP label');
  const label=w.document.querySelector('.kplabel.picked');assert(label);
  assert.equal(label.closest('.leaflet-pane'),m.getPane('selectedKpPane'));
  assert.equal(w.document.querySelector('#gmap').disabled,false);
  assert(w.document.querySelector('.map-fullscreen-action span').textContent.includes(mark[0].toFixed(1)),'Fullscreen selection tracks successive dot clicks');
  assert.equal(mapClicks,0,'Dot selection does not bubble into an unrelated map click');
  return pos;
 }
 function visibleKpDots(){return layers().filter(x=>x.options.kpmapDotKind==='kp').filter(x=>{const point=m.latLngToContainerPoint(x.getLatLng());return point.x>20&&point.y>20&&point.x<a.width-20&&point.y<a.height*.7-20;});}
 m.setBearing(0);m.setView(p.slice(1),15,{animate:false});await wait(100);
 const first=visibleKpDots()[0];assert(first);const old=await clickDot(first,3);
 const second=visibleKpDots()[0];assert(second);await clickDot(second);
 assert(layers().some(x=>x.options.kpmapDotKind==='kp'&&x.getLatLng().equals(old)),'A previous hidden KP returns to its dot after selecting another');
 m.setView(p.slice(1),15.1,{animate:false});await wait(100);
 const dense=visibleKpDots();assert(dense.length>0,'Omitted KP dots remain selectable above zoom 15');await clickDot(dense[0],3);
 m.setBearing(47);await wait(100);assert(visibleKpDots().length);await clickDot(visibleKpDots()[0]);
 // A dot selection pauses GPS following without moving or zooming the map.
 w.document.querySelectorAll('.map-tool')[1].click();await wait(30);
 assert.equal(w.document.querySelectorAll('.map-tool')[1].getAttribute('aria-pressed'),'true');
 const zoom=m.getZoom(),center=m.getCenter();await clickDot(visibleKpDots()[0]);
 assert.equal(w.document.querySelectorAll('.map-tool')[1].getAttribute('aria-pressed'),'false');
 assert.equal(m.getZoom(),zoom);assert(m.getCenter().equals(center));
 assert.deepEqual(a.errors,[]);a.close();console.log('PASS: 5px white dots only at zoom 15 and above, fractional boundary, skipped hidden-scale scans, stable pan/rotation, label recovery and KP selection');
})().catch(e=>{console.error(e);process.exit(1)});
