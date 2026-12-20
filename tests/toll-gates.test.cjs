const assert=require('node:assert/strict'),create=require('./app-harness.cjs');
(async()=>{
 for(const width of [390,1280]){
  const app=await create('dist',{width}),{map}=app,d=app.window.document;
  try{
   const at=[34.45063,132.54191],markers=()=>[...d.querySelectorAll('.kp-toll')];
   map.setView(at,13,{animate:false});assert.equal(markers().length,0);
   map.setView(at,16,{animate:false});
   const grouped=markers().find(m=>m.title.includes('広島東IC'));
   assert(grouped);assert.equal(grouped.querySelector('b').textContent,'2');
   grouped.click();
   const detail=d.querySelector('.kp-toll-detail');
   assert.equal(detail.querySelectorAll('a').length,2);
   detail.querySelector('button').click();assert.equal(map.getZoom(),19);
   const pair=markers().filter(m=>m.title.includes('広島東IC'));
   assert.equal(pair.length,2);
   for(const m of pair){
    m.click();const link=d.querySelector('.kp-toll-detail a');
    assert.match(link.href,/node\/(297665080|301707539)$/);
    map.closePopup();
   }
   map.setView([34.4421809,132.7567344],17,{animate:false});
   assert(markers().some(m=>m.title.includes('西条IC')));
   map.setView(at,13,{animate:false});assert.equal(markers().length,0);
   assert.deepEqual(app.errors,[]);
   console.log('PASS toll markers, grouped and expanded, exact sources and zoom cleanup',width);
  }finally{app.close();}
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
