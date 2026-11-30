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
 for(const z of [10,9.9,9,10,11,12,12.4,12.6,12.7,13,13.2,13.3,15,17]){
  m.setView(p.slice(1),z,{animate:false});await wait(100);const state=w.KPMAPOmittedLabelDots.getState(),dots=layers();
  assert(Math.abs(state.zoom-z)<1e-8,'Exercise the requested fractional reference scale');
  assert.equal(state.hidden,z<10,'Hide dots strictly below zoom 10');
  assert.equal(state.thinned,z>=10&&z<=13.2,'Thin visible dots through zoom 13.2');
  if(z<10){assert.equal(dots.length,0,'Remove both KP and TN/bridge dots when zooming out below 10');continue;}
  if(z===10)assert(dots.length>0,'Restore dots at zoom 10 after returning from a wider view');
  assert(dots.every(x=>x.getRadius()===2.5&&x.options.fillColor==='#ffffff'&&x.options.color==='#596b7b'&&!x.options.interactive));
  const shown=new Set(w.eval('[...kpMarkers.values()]').map(x=>{const p=x.getLatLng();return p.lat+':'+p.lng}));
  assert(dots.filter(x=>x.options.kpmapDotKind==='kp').every(x=>{const p=x.getLatLng();return !shown.has(p.lat+':'+p.lng)}),'No dot duplicates a displayed KP anchor');
  if(z<=13.2){assert(dots.length<state.candidates,'Wide views reduce the number of points');const points=dots.map(projections);for(let i=0;i<points.length;i++)for(let j=0;j<i;j++)assert(points[i].distanceTo(points[j])>=state.minimumGap-1e-7);}
  else assert.equal(dots.length,state.candidates,'Closer scales retain every omitted anchor');
  if(z>=14)assert.equal(state.detailCount,0);if(z>=17)assert.equal(state.kpCount,0);
 }
 m.setView(p.slice(1),12.4,{animate:false});await wait(100);const before=new Set(layers().map(x=>{const p=x.getLatLng();return p.lat+':'+p.lng}));
 m.panBy([20,0],{animate:false});await wait(100);const overlap=layers().filter(x=>before.has(x.getLatLng().lat+':'+x.getLatLng().lng));assert(overlap.length>0);m.setBearing(47);await wait(100);
 const after=new Set(layers().map(x=>{const p=x.getLatLng();return p.lat+':'+p.lng}));assert(overlap.every(x=>after.has(x.getLatLng().lat+':'+x.getLatLng().lng)),'Rotation keeps retained world anchors stable');
 m.setView(p.slice(1),15,{animate:false});await wait(100);const dot=layers().find(x=>x.options.kpmapDotKind==='kp');assert(dot);const pos=dot.getLatLng(),mark=D.sanyo.marks.find(x=>x[1]===pos.lat&&x[2]===pos.lng);if(mark){w.__dotMark=mark;w.eval('pickKp(window.__dotMark[1],window.__dotMark[2],window.__dotMark[0],null)');await wait(100);assert(!layers().some(x=>x.getLatLng().equals(pos)),'Selecting a hidden KP replaces its dot with the label');}
 assert.deepEqual(a.errors,[]);a.close();console.log('PASS: 5px white dots, inclusive scale threshold, exact wide-scale separation, no close-scale thinning, stable pan/rotation, label recovery and KP selection');
})().catch(e=>{console.error(e);process.exit(1)});
