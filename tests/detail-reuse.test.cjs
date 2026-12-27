const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
function render(source){
 let frames=[],created=0,reads=0,writes=0,shift=0,angle=0,zoom=15,shown=true;const layers=new Set(),handlers={},panes={};
 const items=Array.from({length:80},(_,i)=>({type:i%2?'tunnel':'bridge',name:'item'+i,point:[80+(i%8)*53,80+Math.floor(i/8)*60],path:[[80+(i%8)*53,70+Math.floor(i/8)*60],[80+(i%8)*53,90+Math.floor(i/8)*60]]}));
 const rects=Array.from({length:120},(_,i)=>({left:(i%12)*65,right:(i%12)*65+60,top:Math.floor(i/12)*55,bottom:Math.floor(i/12)*55+20,width:60,height:20}));
 const map={createPane:n=>panes[n]={style:{}},getPane:n=>n==='markerPane'?{parentElement:{appendChild(){}}}:panes[n],distance:()=>1000,getZoom:()=>zoom,getBounds:()=>({pad(){return this},contains:()=>shown}),getContainer:()=>({getBoundingClientRect:()=>({left:0,right:800,top:0,bottom:600}),querySelectorAll:()=>rects.map(r=>({getBoundingClientRect:()=>r}))}),latLngToContainerPoint:p=>({x:(p[1]-400)*Math.cos(angle)-(p[0]-300)*Math.sin(angle)+400+shift,y:(p[1]-400)*Math.sin(angle)+(p[0]-300)*Math.cos(angle)+300}),containerPointToLatLng:p=>[(p.x-400-shift)*-Math.sin(angle)+(p.y-300)*Math.cos(angle)+300,(p.x-400-shift)*Math.cos(angle)+(p.y-300)*Math.sin(angle)+400],on:(name,fn)=>handlers[name]=fn};
 // A marker movement between consecutive layout reads can trigger another
 // synchronous layout. Count these alternations within each draw pass only.
 let seenWrites=0,interleaved=0;
 function readBox(){if(writes!==seenWrites)interleaved++;seenWrites=writes;reads++;}
 const L={point:(x,y)=>({x,y}),layerGroup:()=>({addTo(){return this},clearLayers(){layers.clear()},removeLayer(m){layers.delete(m)}}),divIcon:o=>o,marker:(p,o)=>{created++;const m={p:[...p],rotation:Number(o.icon.html.match(/--detail-angle:([^d]+)deg/)[1])*Math.PI/180,vertical:o.icon.html.includes('detail-vertical'),title:o.icon.html.match(/title="([^"]+)/)[1],getElement:()=>({querySelector:()=>({style:{setProperty(name,value){m.rotation=parseFloat(value)*Math.PI/180;}},classList:{toggle(name,value){m.vertical=value;}},getBoundingClientRect:()=>{readBox();const p=map.latLngToContainerPoint(m.p),w=m.vertical?12:60,h=m.vertical?60:12,width=Math.abs(w*Math.cos(m.rotation))+Math.abs(h*Math.sin(m.rotation)),height=Math.abs(w*Math.sin(m.rotation))+Math.abs(h*Math.cos(m.rotation));return{left:p.x-width/2,right:p.x+width/2,top:p.y-height/2,bottom:p.y+height/2,width,height}}})}),addTo(){layers.add(this);return this},bindPopup(){return this},setLatLng(p){writes++;this.p=p;return this}};return m}};
 vm.runInNewContext(source,{map,L,D:{sanyo:{}},window:{KPMAP_TRAFFIC_LANDMARKS:{routes:{sanyo:items}}},MutationObserver:class{observe(){}},requestAnimationFrame:fn=>{frames.push(fn);return frames.length}});
 const snapshots=[];const snapshot=()=>[...layers].map(m=>[m.title,...m.p]).sort((a,b)=>a[0].localeCompare(b[0]));snapshots.push(snapshot());
 const redraw=()=>{seenWrites=writes;handlers['moveend zoomend rotate']();frames.splice(0).forEach(f=>f());snapshots.push(snapshot());};
 for(let i=0;i<20;i++){shift=i*3;angle=i*.17;redraw();}
 shown=false;redraw();assert.equal(layers.size,0);shown=true;redraw();assert.equal(layers.size,80);
 zoom=10;redraw();assert.equal(layers.size,0);zoom=15;redraw();assert.equal(layers.size,80);
 return{snapshots,created,reads,writes,interleaved};
}
const current=render(fs.readFileSync('map-details.js','utf8'));
if(process.argv[2]){const before=render(fs.readFileSync(process.argv[2],'utf8'));let maxDelta=0;assert.equal(current.snapshots.length,before.snapshots.length);for(let s=0;s<current.snapshots.length;s++){assert.equal(current.snapshots[s].length,before.snapshots[s].length);for(let i=0;i<current.snapshots[s].length;i++){const a=current.snapshots[s][i],b=before.snapshots[s][i];assert.equal(a[0],b[0]);maxDelta=Math.max(maxDelta,Math.abs(a[1]-b[1]),Math.abs(a[2]-b[2]));}}assert(maxDelta<1e-8,'Chosen labels remain equal within floating point tolerance; max delta '+maxDelta);console.log('Detail marker creations: '+before.created+' -> '+current.created+'; identical positions across dense redraw/cull/zoom scenarios');}
assert.equal(current.interleaved,0,'Measure all labels before moving markers');
assert(current.created<=240,'Visible markers are reused until removed from view or zoomed out');console.log('PASS: dense detail-label marker reuse and viewport removal/reappearance');
