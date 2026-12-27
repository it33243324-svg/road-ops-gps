// Count work in one settled smartphone viewport. Pass an optional baseline
// dist directory to check the exact same layer output across both builds.
const assert=require('node:assert/strict');
const create=require('./app-harness.cjs');
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function profile(dir){
  const app=await create(dir,{width:390,height:844}),{map,window:w}=app;
  try{
    const {L,document}=w,D=w.eval('D');
    const center=D.sanyo.marks.find(row=>row[0]===296).slice(1);
    map.setView(center,16,{animate:false});
    await wait(150);
    // Give the compositing canvas one known non-empty label in the harness.
    const root=map.getContainer(),label=root.querySelector('.kplabel');
    root.getBoundingClientRect=()=>({left:0,top:0,right:390,bottom:590,width:390,height:590});
    label.getBoundingClientRect=()=>({left:140,top:150,right:200,bottom:168,width:60,height:18});
    const stats={dotCandidates:0,roadVertices:0,rampProjections:0};
    const pad=L.LatLngBounds.prototype.pad;
    L.LatLngBounds.prototype.pad=function(margin){
      const box=pad.call(this,margin);
      if(margin===.2){
        const contains=box.contains;
        box.contains=function(p){if(Array.isArray(p))stats.dotCandidates++;return contains.call(this,p);};
      }
      return box;
    };
    const project=map.latLngToContainerPoint;
    map.latLngToContainerPoint=function(p){
      if(Array.isArray(p)&&p[0]>34.447&&p[0]<34.454&&p[1]>132.539&&p[1]<132.549)stats.rampProjections++;
      return project.call(this,p);
    };
    const groups=w.eval('[roads,sel]');
    for(const group of groups)group.eachLayer(line=>{
      if(!line.getLatLngs)return;
      const points=line.getLatLngs;
      line.getLatLngs=function(){
        const vertices=points.call(this);
        stats.roadVertices+=vertices.length;
        return vertices;
      };
    });
    const oldImages=app.images;
    map.fire('moveend');
    await new Promise(resolve=>w.requestAnimationFrame(()=>w.requestAnimationFrame(resolve)));
    assert(app.images>oldImages,'The foreground actually composited the visible road');
    const work={...stats};
    const getDots=()=>Object.values(map._layers).filter(m=>m.options?.kpmapDotKind==='kp')
      .map(m=>[m.options.kpmapDotSource,...m.options.kpmapDotMark].join(':')).sort();
    const dots=getDots();
    assert(dots.length>0,'The chosen road has omitted KP anchors at this zoom');
    const expected=[],box=map.getBounds().pad(.2),shown=new Set(w.eval('[...kpMarkers.values()]').map(m=>{
      const p=m.getLatLng();return p.lat+':'+p.lng;
    }));
    for(const [key,route] of Object.entries(D))for(const m of route.marks){
      if(box.contains([m[1],m[2]])&&!shown.has(m[1]+':'+m[2]))expected.push([key,...m].join(':'));
    }
    assert.deepEqual(dots,expected.sort(),'Dots must match the exhaustive scan, including their original KP anchors');
    let made=0,ways=0;
    const marker=L.marker,polyline=L.polyline;
    L.marker=(point,options)=>{
      if(options?.icon?.options?.className?.includes('kp-ramp-kp-marker'))made++;
      return marker(point,options);
    };
    L.polyline=(points,options)=>{
      if(options?.rampWay)ways++;
      return polyline(points,options);
    };
    const ramp=[34.4511,132.54415];
    const pins=()=>[...document.querySelectorAll('.kp-ramp-kp-marker')].map(node=>node.textContent).sort();
    map.setView(ramp,19,{animate:false});
    const first=pins(),created=made;
    if(w.KPMAPRampKP)assert(first.length>0&&first.length<205,'The first close-up should see only part of the IC');
    map.setView(center,16,{animate:false});assert.equal(pins().length,0);
    map.setView(ramp,19,{animate:false});
    assert.deepEqual(pins(),first,'Returning to the IC must restore every visible board');
    assert.equal(made,created,'Returning to the same viewport reuses the original markers');
    assert.deepEqual(app.errors,[]);
    return {work,created,ways,dots,first};
  }finally{app.close();}
}
(async()=>{
  const current=await profile('dist');
  if(process.argv[2]){
    const before=await profile(process.argv[2]);
    assert.deepEqual(current.dots,before.dots);assert.deepEqual(current.first,before.first);
    console.log('Before',before.work,'After',current.work);
  }
  assert(current.work.dotCandidates<100,'Avoid testing every road KP against the viewport');
  assert(current.work.roadVertices>0&&current.work.roadVertices<1000,'Skip distant road strokes before looking up their points');
  assert.equal(current.work.rampProjections,0,'Do not project distant ramp pins');
  if(current.first.length){
    assert.equal(current.created,current.first.length,'Create only the markers in the first IC viewport');
    assert.equal(current.ways,74,'Build both strokes for all 37 ramp ways once on arrival');
  }
  console.log('PASS: indexed KP dots, clipped road work, deferred ramp markers and reuse',current.work,current.created,current.ways);
})().catch(error=>{console.error(error);process.exitCode=1;});
