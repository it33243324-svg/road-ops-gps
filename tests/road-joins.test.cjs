const assert=require('node:assert/strict'),create=require('./app-harness.cjs');
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
(async()=>{
 const app=await create('dist',{width:390,height:844}),w=app.window,D=w.eval('D');
 const flatten=line=>Array.from(line.getLatLngs(),p=>[p.lat,p.lng]);
 const sameGeometry=(line,points)=>assert.deepEqual(flatten(line),Array.from(points,p=>Array.from(p)));
 const groupLines=name=>w.eval('Object.values('+name+'._layers)');
 const normal=groupLines('roads');let offset=0;
 for(const route of Object.values(D)){
  const count=route.segs.length,block=normal.slice(offset,offset+count*2);
  assert.equal(block.length,count*2);
  for(let i=0;i<count;i++){
   assert.equal(block[i].options.color,'#061219','All route casings must precede every colored segment');
   assert.equal(block[i+count].options.color,route.color);
   sameGeometry(block[i],route.segs[i]);sameGeometry(block[i+count],route.segs[i]);
  }
  offset+=count*2;
 }
 assert.equal(offset,normal.length,'Preserve route stacking and layer count');
 const route=D.chugoku,pa=route.facilities.find(f=>f.name==='筒賀PA'),key=p=>p.join(':');
 const inbound=route.segs.findIndex(s=>key(s.at(-1))===key([pa.lat,pa.lng]));
 const outbound=route.segs.findIndex(s=>key(s[0])===key([pa.lat,pa.lng]));
 assert(inbound>=0&&outbound>=0&&inbound!==outbound,'Reproduce the shared PA endpoint from the user screenshot');
 const selector=w.document.getElementById('r');selector.value='chugoku';selector.dispatchEvent(new w.Event('change'));
 await wait(60);
 const selected=groupLines('sel'),count=route.segs.length;
 assert.equal(selected.length,count*2);
 for(let i=0;i<count;i++){
  assert.equal(selected[i].options.color,'#fff','Selected casings must also precede fills');
  assert.equal(selected[i+count].options.color,route.color);
  sameGeometry(selected[i],route.segs[i]);sameGeometry(selected[i+count],route.segs[i]);
 }
 // A later casing may no longer paint across the preceding fill at 筒賀PA.
 assert(selected.indexOf(selected[outbound])<selected.indexOf(selected[inbound+count]));
 const before=selected.map(line=>line.options.color);
 app.map.setView([pa.lat,pa.lng],16,{animate:false});await wait(60);
 assert.deepEqual(groupLines('sel').map(line=>line.options.color),before,'Zoom styling preserves corrected stroke order');
 assert.deepEqual(app.errors,[]);app.close();
 console.log('PASS: road joins use casing-before-fill on all routes and selection, exact shared PA endpoint, unchanged geometry/layer count/stacking and zoom reuse');
})().catch(error=>{console.error(error);process.exit(1)});
