// Deterministic work counters, not a browser FPS measurement.
const create=require('./app-harness.cjs');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
module.exports=async function profile(){
  const a=await create('dist',{width:390,height:900}),w=a.window,doc=w.document,map=a.map;
  try{
    Object.defineProperty(w,'innerWidth',{configurable:true,value:390});
    const api=w.KPMAPPinPlan;api.open();const dialog=doc.getElementById('kpmapPinWindow');
    const input=(key,value)=>{const e=dialog.querySelector('[data-pin-value="'+key+'"]');e.value=String(value);e.dispatchEvent(new w.Event('input',{bubbles:true}));};
    for(const[key,value]of Object.entries({phone:294.2,stand:294.4,start:294.8,end:295.8}))input(key,value);
    await wait(80);api.close();map.setView([34.4375,132.4004],14,{animate:false});await wait(80);
    let intervals=0,projectionCalls=0,overlayWrites=0,rulerWrites=0;
    const interval=w.KPMAPTrafficLocation.intervalPath;w.KPMAPTrafficLocation.intervalPath=function(...args){intervals++;return interval(...args);};
    const project=map.latLngToContainerPoint;map.latLngToContainerPoint=function(...args){projectionCalls++;return project.apply(this,args);};
    const overlay=doc.querySelector('.kp-pin-map-overlay'),ruler=doc.getElementById('kpmapKpRuler');
    const observer=new w.MutationObserver(records=>{for(const r of records){if(overlay.contains(r.target))overlayWrites++;if(ruler.contains(r.target)&&!(r.attributeName==='transform'&&r.target.closest('.kp-regulation-sheen')))rulerWrites++;}});
    observer.observe(overlay,{attributes:true,childList:true,subtree:true});observer.observe(ruler,{attributes:true,childList:true,subtree:true});
    for(let i=0;i<12;i++){input('phone',i%2?294.2:294.3);await wait(20);}
    const phone={intervals,overlayWrites,rulerWrites};intervals=overlayWrites=rulerWrites=projectionCalls=0;
    api.open();await wait(50);overlayWrites=rulerWrites=0;
    for(let i=0;i<12;i++){dialog.querySelector('[data-pin-value="'+(i%2?'phone':'end')+'"]').focus();await wait(20);}
    const focus={intervals,overlayWrites,rulerWrites};api.close();await wait(80);overlayWrites=rulerWrites=projectionCalls=0;
    for(let i=0;i<12;i++){map.fire('move');await wait(20);}
    const unchangedView={projectionCalls,overlayWrites,rulerWrites};observer.disconnect();
    return {phone,focus,unchangedView};
  }finally{a.close();}
};
if(require.main===module)module.exports().then(result=>console.log(JSON.stringify(result))).catch(e=>{console.error(e);process.exitCode=1;});
