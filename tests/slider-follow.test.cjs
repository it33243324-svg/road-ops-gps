const assert=require('node:assert/strict'),create=require('./app-harness.cjs');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{for(const width of [390,1280]){const app=await create('dist',{width});try{
 const w=app.window,d=w.document,map=app.map,range=d.querySelector('.kr-range');const marks=w.eval('D.sanyo.marks'),start=marks.find(m=>m[0]===300);
 map.setView(start.slice(1),14,{animate:false});w.eval('pickKp('+start[1]+','+start[2]+',300,null,"sanyo")');await wait(40);
 let pans=[];const native=map.panTo;map.panTo=function(p,o){pans.push({p,o});return native.call(this,p,o);};
 const pointer=(type,x,y=10)=>{const e=new w.MouseEvent(type,{bubbles:true,cancelable:true,button:0,clientX:x,clientY:y});Object.defineProperty(e,'pointerId',{value:1});range.dispatchEvent(e);};
 pointer('pointerdown',width*.5);pointer('pointermove',width*.54);await wait(180);
 assert(pans.length>=1,'Map starts following before release');assert.equal(pans[0].o.duration,.45);assert.equal(pans[0].o.animate,true);assert(w.eval('pickedKp[2]')>300);assert.equal(Number(d.getElementById('q').value),w.KPMAPKpRuler.getState().kp);
 const count=pans.length;pointer('pointermove',width*.56);await wait(130);assert.equal(pans.length,count,'An active glide is not restarted on each sample');await wait(350);assert(pans.length>count,'Finishing a live glide follows the newest coalesced target while still dragging');
 pointer('pointerup',width*.56);await wait(1250);const last=pans.at(-1);assert.equal(last.o.duration,.95);const target=marks.find(m=>m[0]===w.eval('pickedKp[2]'));assert(map.latLngToContainerPoint(target.slice(1)).distanceTo(map.getSize().divideBy(2))<1.5);assert.equal(map.getZoom(),14);
 const selected=w.eval('pickedKp[2]');pointer('pointerdown',width*.5);pointer('pointermove',width*.53);await wait(160);assert.notEqual(w.eval('pickedKp[2]'),selected);pointer('pointercancel',width*.53);await wait(1200);assert.equal(w.eval('pickedKp[2]'),selected,'Cancelled drag restores its starting selection');
 pointer('pointerdown',width*.5);pointer('pointermove',width*.5+1,60);await wait(180);pointer('pointerup',width*.5+1,60);assert.equal(w.eval('pickedKp[2]'),selected,'Vertical scrolling does not select KP');
 pointer('pointerdown',width*.5);pointer('pointermove',width*.54);await wait(160);w.eval('q.value="";clearEnteredKp();msg.textContent=""');w.dispatchEvent(new w.CustomEvent('kpmap-kp-selected'));const stopped=pans.length;await wait(700);assert.equal(pans.length,stopped,'Deselection clears queued pans');assert.equal(w.eval('pickedKp'),null);
 w.eval('pickKp('+start[1]+','+start[2]+',300,null,"sanyo")');await wait(30);range.dispatchEvent(new w.WheelEvent('wheel',{bubbles:true,cancelable:true,deltaX:40}));w.eval('q.value="";clearEnteredKp();msg.textContent=""');w.dispatchEvent(new w.CustomEvent('kpmap-kp-selected'));const wheelStopped=pans.length;await wait(350);assert.equal(pans.length,wheelStopped,'Deselection cancels both wheel sampling and its delayed settle');
 assert.deepEqual(app.errors,[]);console.log('PASS Google Slide live follow, coalescing, eased settle, cancel/vertical/deselection cleanup',width);
 }finally{app.close();}}})().catch(e=>{console.error(e);process.exitCode=1;});
