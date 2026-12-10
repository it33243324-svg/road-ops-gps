const assert=require('node:assert/strict'),create=require('./app-harness.cjs');
(async()=>{const app=await create('dist');try{
 const w=app.window,map=app.map,D=w.eval('D'),mark=D.sanyo.marks.find(m=>m[0]===300);
 map.setView(mark.slice(1),16,{animate:false});w.eval('pickKp('+mark[1]+','+mark[2]+',300,null,"sanyo")');
 let options;const native=map.panTo;map.panTo=function(p,o){options=o;return native.call(this,p,o);};
 const original=w.L.PosAnimation.prototype._easeOut;
 w.KPMAPKpRuler.moveSelected(1);assert.equal(options.duration,.95);assert.equal(options.animate,true);assert.equal(w.eval('pickedKp[2]'),299.9,'Selection updates immediately');
 const pan=map._panAnim,curve=pan._easeOut;assert.notEqual(curve,original);
 assert(Math.abs(curve(.5)-.5)<1e-9);assert(curve(.1)<.02);assert(curve(.9)>.98);
 assert(curve(.6)-curve(.4)>curve(.2)-curve(0),'The middle moves faster than the start');
 w.cancelAnimationFrame(pan._animId);
 const from=map.project(map.getCenter()),target=map.project(D.sanyo.marks.find(m=>m[0]===299.9).slice(1));
 let last=-1;
 for(const t of [.1,.5,.9]){pan._startTime=+new w.Date()-t*950;pan._step();const moved=map.project(map.getCenter()).distanceTo(from)/target.distanceTo(from);assert(moved>=last);assert(Math.abs(moved-curve(t))<.08,'Real map frames follow the slow-fast-slow curve');last=moved;}
 w.KPMAPKpRuler.moveSelected(1);assert.equal(w.eval('pickedKp[2]'),299.8,'Repeated keys replace the destination without queuing');assert.notEqual(map._panAnim._easeOut,original);
 w.cancelAnimationFrame(map._panAnim._animId);map._panAnim._startTime=+new w.Date()-1100;map._panAnim._step();
 assert.equal(map._panAnim._easeOut,original,'Normal completion restores native easing');
 assert(map.latLngToContainerPoint(D.sanyo.marks.find(m=>m[0]===299.8).slice(1)).distanceTo(map.getSize().divideBy(2))<1.5);assert.equal(map.getZoom(),16);
 w.KPMAPKpRuler.moveSelected(-1);map.stop();assert.equal(map._panAnim._easeOut,original,'Interruption restores native easing');
 const far=D.sanyo.marks.find(m=>m[0]===400);w.eval('pickKp('+far[1]+','+far[2]+',400,null,"sanyo")');w.KPMAPKpRuler.moveSelected(1);assert.equal(options.animate,false,'Distant destinations retain tile-friendly immediate navigation');
 assert.deepEqual(app.errors,[]);console.log('PASS: 0.95s keyboard ease-in-out, native map frames, immediate KP, repeat replacement, completion/interruption cleanup, zoom and distant-jump guard');
 }finally{app.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
