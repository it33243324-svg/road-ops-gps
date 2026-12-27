const assert=require('node:assert/strict'),create=require('./app-harness.cjs');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const a=await create('dist',{width:390,height:844}),w=a.window,m=a.map,D=w.eval('D');
 let projections=0;const original=m.latLngToLayerPoint;m.latLngToLayerPoint=function(...args){projections++;return original.apply(this,args)};
 let comparisons=0;
 for(const z of [9,10.1,12,14.4,16,18])for(const key of Object.keys(D)){
  const mark=D[key].marks[Math.floor(D[key].marks.length/2)];m.setView([mark[1],mark[2]],z,{animate:false});m.setBearing((z*13)%360);await wait(30);
  for(const source of D[key].segs){
   const shared=w.KPMAPRoadPolyline(source,{weight:14,interactive:false}).addTo(m),reference=w.L.polyline(source,{weight:14,interactive:false}).addTo(m);
   const rings=line=>Array.from(line._rings,r=>Array.from(r,p=>[p.x,p.y]));assert.deepEqual(rings(shared),rings(reference));
   assert.deepEqual(Array.from(shared._parts,r=>Array.from(r,p=>[p.x,p.y])),Array.from(reference._parts,r=>Array.from(r,p=>[p.x,p.y])),'Clipped and simplified canvas geometry must also remain exact');
   assert.equal(shared._rawPxBounds.min.x,reference._rawPxBounds.min.x);assert.equal(shared._rawPxBounds.max.y,reference._rawPxBounds.max.y);
   const before=projections;shared._project();assert.equal(projections,before,'An unchanged camera reuses projected coordinates');
   m.removeLayer(shared);m.removeLayer(reference);comparisons++;
  }
 }
 const path=[[34.4,132.4],[34.41,132.41],[34.42,132.42]],one=w.KPMAPRoadPolyline(path,{noClip:true,smoothFactor:100}).addTo(m),two=w.KPMAPRoadPolyline(path,{weight:14}).addTo(m),reference=w.L.polyline(path).addTo(m);
 one._update();two._project();assert.equal(two._rings[0].length,reference._rings[0].length,'One stroke cannot simplify another cached ring');
 one.setLatLngs([[34.5,132.5],[34.51,132.51]]);assert.notEqual(one._rings[0][0].x,two._rings[0][0].x,'Editing one stroke isolates its cache');
 one.addLatLng([34.52,132.52]);assert.equal(one._rings[0].length,3);
 // Compare the actual lazily projected mainlines with a fully projected
 // Leaflet reference. Include wide and narrow strokes, rotation, pans without
 // another _project, jumps and changes in screen size.
 const shape=line=>Array.from(line._parts,part=>Array.from(part,p=>[p.x,p.y]));
 const box=b=>[b.min.x,b.min.y,b.max.x,b.max.y];
 let skipped=0,drawn=0;
 function compareMainlines(){
  for(const line of w.eval('[...roads.getLayers(),...sel.getLayers()]')){
   const plain=w.L.polyline(line.getLatLngs(),line.options);
   plain._map=m;plain._renderer=line._renderer;
   plain._project();plain._clipPoints();plain._simplifyPoints();
   assert.deepEqual(box(line._rawPxBounds),box(plain._rawPxBounds));
   assert.deepEqual(box(line._pxBounds),box(plain._pxBounds));
   assert.equal(line.options.weight,line._kpmapBaseWeight+6+(m.getZoom()>=16?3:m.getZoom()>=14?1.5:0));
   assert.deepEqual(shape(line),shape(plain),'Identical visible geometry at '+m.getZoom());
   if(line._kpmapDeferred){skipped++;assert.equal(line._rings.length,0);}
   if(plain._parts.length)drawn++;
  }
 }
 for(const [i,route] of Object.values(D).entries()){
  const here=route.marks[Math.floor(route.marks.length/2)].slice(1);
  m.setBearing([0,37,90,213][i]);a.width=i%2?844:390;a.height=i%2?390:844;
  m.invalidateSize({animate:false});
  for(const z of [10,13.7,17]){
   m.setView(here,z,{animate:false});await wait(35);compareMainlines();
   m.panBy([170,-90],{animate:false});await wait(35);compareMainlines();
  }
 }
 assert(skipped>drawn&&drawn>0,'Most distant road strokes can skip vertex projection');
 const bounds=m.options.renderer._bounds,mid=bounds.getCenter();
 const at=x=>m.layerPointToLatLng([mid.x+x,mid.y]);
 const cross=w.KPMAPRoadPolyline([at(-5000),at(5000)],{kpmapCull:true,interactive:false}).addTo(m);
 assert(cross._parts.length,'Both endpoints outside can still cross the renderer');
 cross.setLatLngs([at(5000),at(5100)]);assert(cross._kpmapDeferred);
 const renderer=cross._renderer,oldBounds=renderer._bounds;
 const savedStyle=renderer._updateStyle;let repaints=0;
 try{
  renderer._updateStyle=function(...args){repaints++;return savedStyle.apply(this,args);};
  cross.setRoadWeight(14);assert.equal(cross.options.weight,14);
  assert.equal(repaints,0,'Deferred canvas strokes do not dirty an offscreen region');
  renderer._bounds=w.L.bounds(mid.add([4800,-100]),mid.add([4990,100]));
  cross._update();assert(cross._kpmapDeferred);
  cross.setRoadWeight(26);assert(!cross._kpmapDeferred,'A thicker casing reaching the edge triggers projection');
 }finally{renderer._updateStyle=savedStyle;renderer._bounds=oldBounds;}
 cross.setLatLngs([at(5000),at(5100)]);assert(cross._kpmapDeferred);
 try{
  renderer._bounds=w.L.bounds(mid.add([4900,-100]),mid.add([5200,100]));
  cross._update();assert(!cross._kpmapDeferred&&cross._parts.length,'Panning in must materialize the road without a zoom');
 }finally{renderer._bounds=oldBounds;m.removeLayer(cross);}
 console.log('PASS: '+skipped+' offscreen strokes deferred and '+drawn+' visible strokes matched Leaflet');
 // Moving before a scheduled frame makes Leaflet paint synchronously.
 // The queued paint must not run again, including after renderer teardown.
 const circle=w.L.circle(m.getCenter(),{radius:15}).addTo(m);
 const roadCanvas=circle._renderer;
 let clears=0;
 const clear=roadCanvas._clear;
 roadCanvas._clear=function(){clears++;return clear.call(this);};
 circle.setRadius(20);assert(roadCanvas._redrawRequest);
 m.fire('moveend');assert(clears>0);
 const painted=clears;
 await wait(40);assert.equal(clears,painted,'A synchronous redraw supersedes the queued one');
 circle.setRadius(25);await wait(40);assert(clears>painted,'Normal asynchronous updates still paint');
 circle.setRadius(30);m.setBearing(88);m.fire('moveend');m.remove();await wait(250);
 assert.deepEqual(a.errors,[]);a.close();console.log('PASS: '+comparisons+' exact road projection comparisons across zooms/bearings, shared reuse, clipping independence and geometry edits');
})().catch(e=>{console.error(e);process.exit(1)});
