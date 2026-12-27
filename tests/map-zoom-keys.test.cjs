const assert=require('node:assert/strict'),create=require('./app-harness.cjs');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const app=await create('dist');try{
 const w=app.window,d=w.document,map=app.map;
 const key=(k,target=d.body,extra={})=>{const e=new w.KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true,...extra});target.dispatchEvent(e);return e;};
 const mark=w.eval('D.sanyo.marks.find(m=>m[0]===300)');map.setView(mark.slice(1),13,{animate:false});w.eval('pickKp('+mark[1]+','+mark[2]+',300,null,"sanyo")');
 const selected=JSON.stringify(w.eval('pickedKp'));assert(key('ArrowUp').defaultPrevented);await wait(300);assert.equal(map.getZoom(),14);assert(key('ArrowDown').defaultPrevented);await wait(300);assert.equal(map.getZoom(),13);
 const range=d.querySelector('.kr-range');range.focus();key('ArrowUp',range);await wait(300);assert.equal(map.getZoom(),14);assert.equal(JSON.stringify(w.eval('pickedKp')),selected,'Ruler up/down zooms without changing KP');
 for(const selector of ['#q','#facilitySearch','#r']){const target=d.querySelector(selector),z=map.getZoom();target.focus();key('ArrowUp',target);assert.equal(map.getZoom(),z,'Editable controls retain their own arrow behavior');}
 assert(!key('ArrowDown',d.body,{isComposing:true}).defaultPrevented);assert(!key('ArrowDown',d.body,{ctrlKey:true}).defaultPrevented);
 d.body.classList.add('kp-pin-modal-open');assert(!key('ArrowUp').defaultPrevented);d.body.classList.remove('kp-pin-modal-open');
 const fullscreen=()=>d.body.classList.contains('kpmap-fullscreen-open');
 const news=d.querySelector('.kp-news-dialog');
 news.setAttribute('open','');
 assert(!key('f',news.querySelector('button')).defaultPrevented);assert(!fullscreen());
 news.removeAttribute('open');
 for(const opts of [{isComposing:true},{keyCode:229},{ctrlKey:true},{repeat:true}])assert(!key('F',d.body,opts).defaultPrevented);
 assert(!key('f',d.querySelector('#facilitySearch')).defaultPrevented);assert(!fullscreen());
 assert(key('F').defaultPrevented);assert(fullscreen());
 news.setAttribute('open','');key('Escape',news.querySelector('button'));assert(fullscreen());
 news.removeAttribute('open');key('Escape');assert(!fullscreen());
 // A tap normally lands on the glyph or caption. Those nodes are replaced
 // while the click bubbles, so test the children as well as the outer button.
 const fullButton=d.querySelector('[aria-keyshortcuts="F"]');
 const entry=d.getElementById('q'),kp=entry.value;
 let backgroundClicks=0;
 const countClick=()=>backgroundClicks++;
 map.on('click',countClick);
 for(const part of ['span','svg','path',null]){
   for(const expected of [true,false]){
     const target=part?fullButton.querySelector(part):fullButton;
     target.dispatchEvent(new w.MouseEvent('click',{bubbles:true,cancelable:true}));
     assert.equal(fullscreen(),expected);
     assert.equal(backgroundClicks,0,'Fullscreen control must not fire a background map click');
     assert.equal(entry.value,kp);
     assert.equal(JSON.stringify(w.eval('pickedKp')),selected,'Fullscreen preserves the selected KP');
   }
 }
 map.off('click',countClick);
 map.setZoom(map.getMaxZoom(),{animate:false});key('ArrowUp');assert.equal(map.getZoom(),map.getMaxZoom());
 const roads=w.eval('Object.values(roads._layers)');assert(roads.length>0);assert(!roads.some(l=>l.options.color==='#061219'),'No black normal-road casing');
 for(const road of ['hiroshima_iwakuni','chugoku','sanyo']){const m=w.eval('D.'+road+'.marks[5]');w.eval('pickKp('+m[1]+','+m[2]+','+m[0]+',null,"'+road+'")');assert(!w.eval('Object.values(sel._layers)').some(l=>l.options.color==='#061219'));}
 assert.deepEqual(app.errors,[]);console.log('PASS up/down map zoom, ruler focus, editable/IME/modifier/modal guards, zoom limit, selected KP preservation and no black road casing');
 }finally{app.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
