const assert=require('node:assert/strict'),create=require('./app-harness.cjs');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const app=await create('dist');try{
 const w=app.window,d=w.document,map=app.map,D=w.eval('D'),start=D.sanyo.marks.find(m=>m[0]===300);map.setView(start.slice(1),14,{animate:false});w.eval('pickKp('+start[1]+','+start[2]+',300,null,"sanyo")');
 const origin=map.getCenter();let pans=[];const native=map.panTo;map.panTo=function(p,o){pans.push({p,o});return native.call(this,p,o);};
 const key=(type,repeat=false,target=d.body)=>target.dispatchEvent(new w.KeyboardEvent(type,{key:'ArrowRight',repeat,bubbles:true,cancelable:true}));
 key('keydown');for(let i=0;i<14;i++){await wait(35);key('keydown',true);}
 assert.equal(w.eval('pickedKp[2]'),298.5);assert(!map.getCenter().equals(origin),'Map follows while the key is still held');assert(pans.length<8,'Do not restart a map pan on every repeated key');assert(pans.some(p=>p.o.duration===.45));
 key('keyup');await wait(1200);assert.equal(pans.at(-1).o.duration,.95);let target=D.sanyo.marks.find(m=>m[0]===298.5);assert(map.latLngToContainerPoint(target.slice(1)).distanceTo(map.getSize().divideBy(2))<1.5);
 // Repeated, separate quick taps have repeat=false but must still coalesce.
 const before=pans.length;for(let i=0;i<8;i++){key('keydown');await wait(35);}assert(pans.length-before<6);await wait(1400);assert.equal(w.eval('pickedKp[2]'),297.7);target=D.sanyo.marks.find(m=>m[0]===297.7);assert(map.latLngToContainerPoint(target.slice(1)).distanceTo(map.getSize().divideBy(2))<1.5);
 // Native slider focus uses the same repeat/keyup behavior.
 const range=d.querySelector('.kr-range');for(let i=0;i<5;i++){key('keydown',i>0,range);await wait(35);}key('keyup',false,range);await wait(1200);assert.equal(w.eval('pickedKp[2]'),297.2);
 key('keydown');key('keydown',true);w.eval('q.value="";clearEnteredKp();msg.textContent=""');w.dispatchEvent(new w.CustomEvent('kpmap-kp-selected'));const stopped=pans.length;await wait(400);assert.equal(pans.length,stopped,'Deselection cancels the delayed key settle');
 const label=d.getElementById('kpmapVersion'),style=w.getComputedStyle(label);assert.equal(style.fontSize,'11px');assert.equal(style.alignSelf,'flex-end');
 assert.deepEqual(app.errors,[]);console.log('PASS held arrows, rapid taps, range-key repeat, live map progress, bounded pans, final settle, cancellation and lower-right 11px version');
 }finally{app.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
