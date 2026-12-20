const assert=require('node:assert/strict'),create=require('./app-harness.cjs');
(async()=>{
 for(const width of [390,1280]){
  const app=await create('dist',{width}),{map}=app,d=app.window.document;
  try{
   const at=[34.45063,132.54191],markers=()=>[...d.querySelectorAll('.kp-toll')];
   map.setView(at,13,{animate:false});assert.equal(markers().length,0);
   const named=name=>markers().filter(m=>m.title.includes(name));
   map.setView(at,14,{animate:false});
   const compact=named('広島東IC')[0];
   assert(compact.title.includes('福田出口'));
   assert.equal(compact.querySelector('b').textContent,'2');
   compact.click();d.querySelector('.kp-toll-detail button').click();
   assert.equal(map.getZoom(),19);
   for(const zoom of [15,16,18,19,17]){
    map.setView(at,zoom,{animate:false});
    const group=named('広島東IC');
    assert.equal(group.length,1);
    assert(!group[0].querySelector('b'));
    group[0].click();
    const detail=d.querySelector('.kp-toll-detail');
    assert(!detail.querySelector('button'));
    assert.deepEqual([...detail.querySelectorAll('a')].map(a=>a.href.split('/').pop()).sort(),['297665080','301707539']);
    map.closePopup();
   }
   map.setView([34.0573,131.54005],18,{animate:false});
   assert.equal(named('防府西IC').length,2);
   map.setView([34.3657,132.3153],16,{animate:false});
   assert.equal(named('宮島スマートIC').length,2);
   map.setView([34.127,131.4035],15,{animate:false});
   assert.equal(named('小郡IC').length,2);
   assert(named('小郡IC').every(m=>!m.querySelector('b')));
   map.setView([34.4421809,132.7567344],17,{animate:false});
   assert(markers().some(m=>m.title.includes('西条IC')));
   map.setView(at,13,{animate:false});assert.equal(markers().length,0);
   assert.deepEqual(app.errors,[]);
   console.log('PASS toll markers, physical groups and separated plazas, exact sources and zoom cleanup',width);
  }finally{app.close();}
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
