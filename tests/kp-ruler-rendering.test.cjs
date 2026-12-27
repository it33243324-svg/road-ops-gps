// Count actual changes to the ruler while replaying one drag frame at a time.
// Optional second directory compares the same gestures with a prior build.
const assert=require('node:assert/strict'),create=require('./app-harness.cjs');
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function replay(directory,width){
  const app=await create(directory,{width,height:844}),w=app.window,doc=w.document;
  try{
    const panel=doc.getElementById('kpmapKpRuler'),plot=panel.querySelector('.kr-plot');
    const range=plot.querySelector('.kr-range'),scale=plot.querySelector('.kr-scale');
    const point=w.eval('D.sanyo.marks.find(m=>m[0]===294)');
    w.eval('pickKp('+point[1]+','+point[2]+',294,null,"sanyo")');
    await wait(50);
    const queue=[],frames=[],work={width,frames:0,widthReads:0,mutations:0,rebuilds:0};
    // Advance painting synchronously, isolating ruler work from GPS and map pan timers.
    const nativeFrame=w.requestAnimationFrame;
    w.requestAnimationFrame=callback=>queue.push(callback);
    const pointer=(type,x)=>{
      const e=new w.MouseEvent(type,{bubbles:true,cancelable:true,clientX:x,clientY:10,button:0});
      Object.defineProperty(e,'pointerId',{value:1});range.dispatchEvent(e);
    };
    pointer('pointerdown',width/2);
    for(const el of [plot,app.map.getContainer()]){
      Object.defineProperty(el,'clientWidth',{configurable:true,get(){work.widthReads++;return width;}});
    }
    const observer=new w.MutationObserver(()=>{});
    observer.observe(panel,{subtree:true,childList:true,attributes:true});
    const visible=selector=>[...scale.querySelectorAll(selector)].filter(n=>n.style.visibility!=='hidden'&&n.getAttribute('visibility')!=='hidden');
    for(let i=1;i<=180;i++){
      // Two sweeps through 8 km, followed by repeated fine adjustments around 294.
      const dx=i<=120?width*.4*Math.sin(i*Math.PI/30):i%2?2:-2;
      pointer('pointermove',width/2+dx);
      for(const fn of queue.splice(0))fn(w.performance.now());
      work.frames++;
      const writes=observer.takeRecords();
      work.mutations+=writes.length;
      work.rebuilds+=writes.filter(r=>r.type==='childList'&&r.target===scale&&r.addedNodes.length).length;
      const state=w.KPMAPKpRuler.getState(),value=Number(panel.querySelector('output').textContent);
      assert.equal(value,state.kp);
      assert.equal(Number(range.value),value);
      assert.equal(range.getAttribute('aria-valuetext'),'山陽道 '+value.toFixed(1)+' KP');
      const ticks=visible('.kr-number').map(n=>{
        const offset=Number(n.parentNode.getAttribute('transform').match(/translate\(([-\d.]+)/)[1]);
        const x=Number(n.getAttribute('x'))+offset;
        const expectedX=(294+dx*10/width+5-Number(n.textContent))*width/10;
        assert(Math.abs(x-expectedX)<.001,'Buffered ticks follow continuous drag positions');
        return n.textContent;
      });
      assert(ticks.length>=8);
      const labels=visible('.kr-facility,.kr-facility-edge').map(n=>[n.textContent,n.getAttribute('transform')]);
      frames.push({value,ticks,labels});
    }
    observer.disconnect();
    const normalShift=panel.style.getPropertyValue('--kr-axis-shift');
    for(const el of [plot,app.map.getContainer()])delete el.clientWidth;
    const core=w.KPMAPPinPlanCore;
    const plan=core.calculate({phone:294.2,stand:294.4,start:294.8,end:295.8,distance:300},'sanyo');
    w.KPMAPKpRuler.setPlan({
      roadKey:'sanyo',roadColor:'#2385ff',active:'start',
      points:core.keys.map(key=>({key,kp:plan[key],label:core.names[key],color:'#345678'})),
      segments:core.sections(plan).map(s=>({...s,color:'#123456'}))
    });
    for(const dx of [-.4,-.25]){
      pointer('pointermove',width*(.5+dx));
      for(const fn of queue.splice(0))fn(w.performance.now());
    }
    const sections=scale.querySelector('.kr-pin-sections');
    assert.equal(sections.querySelectorAll('line').length,3);
    assert.equal(sections.querySelectorAll('circle').length,5);
    const pinsAboveLines=!sections.querySelector('circle ~ line');
    const pinShift=panel.style.getPropertyValue('--kr-axis-shift');
    w.requestAnimationFrame=nativeFrame;
    pointer('pointercancel',width/2);
    assert.equal(w.KPMAPKpRuler.getState().kp,294);
    assert.deepEqual(app.errors,[]);
    w.KPMAPKpRuler.setPlan(null);
    const restoredShift=panel.style.getPropertyValue('--kr-axis-shift');
    return {frames,work,pinsAboveLines,normalShift,pinShift,restoredShift};
  }finally{app.close();}
}
(async()=>{
  for(const width of [390,1280]){
    const current=await replay(process.argv[2]||'dist',width);
    assert.equal(current.normalShift,width===390?'0px':'44px','Only a compact dock can release the PIN band');
    assert.equal(current.pinShift,'44px','PIN labels still have room throughout a drag');
    assert.equal(current.restoredShift,current.normalShift,'Closing the plan restores the normal slider');
    assert(current.pinsAboveLines,'Reentering PIN sections stay under point markers');
    assert.equal(current.work.widthReads,0,'Steady drags must not synchronously measure plot/map width');
    assert(current.work.rebuilds<=12,'Crossing a kilometre boundary should not invalidate every frame');
    assert(current.work.mutations<current.work.frames*9,'Do not rewrite static road data and controls during dragging');
    if(process.argv[3]){
      const before=await replay(process.argv[3],width);
      for(const [i,frame] of current.frames.entries())assert.deepEqual(frame,before.frames[i],'Rendered KP, ticks and facilities at frame '+i);
      console.log('Baseline',JSON.stringify(before.work));
    }
    console.log('PASS: drag work',JSON.stringify(current.work));
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
