const assert=require('node:assert/strict'),fs=require('node:fs');
const {JSDOM}=require('jsdom');
const source=fs.readFileSync('startup-animation.js','utf8');
const bootstrap=fs.readFileSync('startup-cover.js','utf8'),coverCss=fs.readFileSync('startup-cover.css','utf8');
function create(options={}){
 const dom=new JSDOM('<!doctype html><html><head><style>'+coverCss+'body{background:#fff}.kpmap-brand{display:flex;width:233px;height:46px}.kpmap-brand span{font:950 42px/1.1 system-ui,sans-serif;letter-spacing:-1.3px;color:transparent;background-image:linear-gradient(110deg,#f38a25 20%,#e43c68 40%,#ffc47c 50%,#f38a25 60%);background-size:250% 100%;background-position:100% 0}</style></head><body><header class="kpmap-brand-header"><div class="kpmap-brand"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M11 5 5 43M37 5l6 38M24 5v6m0 6v6m0 6v6m0 6v2"/></svg><span>KPMAP</span></div></header><button id="mapAction">現在地</button></body></html>',{runScripts:'outside-only',pretendToBeVisual:true});
 const w=dom.window,d=w.document,timers=new Map(),motionListeners=new Set();let id=0,hidden=!!options.hidden;
 Object.defineProperty(w,'innerWidth',{value:options.width||390});
 Object.defineProperty(w,'innerHeight',{value:options.height||844});
 Object.defineProperty(d,'hidden',{get:()=>hidden});
 const motion={matches:!!options.reduced,addEventListener(type,fn){motionListeners.add(fn);},removeEventListener(type,fn){motionListeners.delete(fn);}};
 w.matchMedia=()=>motion;
 w.setTimeout=(fn,ms)=>{timers.set(++id,{fn,ms});return id;};w.clearTimeout=id=>timers.delete(id);
 const brand=d.querySelector('.kpmap-brand');
 const clonedGradient={animationName:'kpmap-brand-shine',currentTime:0,pause(){this.paused=true;}};
 if(options.gradient)w.HTMLElement.prototype.getAnimations=function(){return [{animationName:'kpmap-startup-word',currentTime:0},this.closest('.kpmap-startup')?clonedGradient:{animationName:'kpmap-brand-shine',currentTime:731,playState:'paused'}];};
 brand.getBoundingClientRect=()=>({left:28,top:5,width:options.zero?0:233,height:46});
 if(options.measured){
  brand.querySelector('span').getBoundingClientRect=()=>({left:84,top:4.9,width:177,height:46.2});
  const starts=[0,32,65,110,145],widths=[32,33,45,35,32];
  d.createRange=()=>{let index=0;return {setStart(node,offset){index=offset;},setEnd(){},getBoundingClientRect(){return {left:84+starts[index],top:11,width:widths[index],height:38};},detach(){}};};
 }
 if(!options.noBootstrap){
  w.eval(bootstrap);
  const handoff=w.KPMAPStartupCover.handoff;
  w.KPMAPStartupCover.handoff=()=>{
   w.coverHandoffReady=!!d.querySelector('body>.kpmap-startup .kpmap-startup-backdrop')&&d.documentElement.classList.contains('kpmap-startup-pending');
   handoff();
  };
 }
 if(!options.bootOnly)w.eval(source);
 return {w,d,dom,brand,timers,clonedGradient,hide(){hidden=true;d.dispatchEvent(new w.Event('visibilitychange'));},reduce(){motion.matches=true;for(const fn of [...motionListeners])fn({matches:true});},close(){dom.window.close();}};
}
function assertDone(app){
 assert.equal(app.d.querySelector('.kpmap-startup'),null,'Decorative overlay is removed');
 assert.equal(app.brand.classList.contains('kpmap-startup-source'),false,'Restore the real header logo');
 assert.equal(app.w.getComputedStyle(app.brand).visibility,'visible');
 assert.equal(app.w.KPMAPStartupAnimation?.getState().active||false,false);
 assert.equal(app.d.documentElement.classList.contains('kpmap-startup-pending'),false,'First-paint cover is released');
 assert.equal(app.timers.size,0,'Clear fallback timers as well');
}
for(const options of [{reduced:true},{hidden:true},{zero:true}]){
 const app=create(options);assertDone(app);app.close();
}
for(const width of [320,390,600,601,1280,1920]){
 const app=create({width}),{w,d,brand}=app,overlay=d.querySelector('.kpmap-startup');
 assert(overlay);assert.equal(overlay.dataset.duration,'2000');assert.equal(overlay.dataset.effect,'outline');
 assert.equal(w.KPMAPStartupAnimation.duration,2000);
 assert.equal(w.getComputedStyle(overlay).pointerEvents,'none','The map remains interactive underneath');
 assert.equal(w.getComputedStyle(brand).visibility,'hidden');
 assert.equal(overlay.getAttribute('aria-hidden'),'true');
 assert.equal(d.querySelectorAll('.kpmap-startup-route path').length,1,'Selected outline entrance uses one quiet road stroke');
 assert.equal(d.querySelector('.kpmap-startup-road').getAttribute('d'),'M-30 285C165 285 215 270 312 270H830');
 assert.equal(d.querySelector('.kpmap-startup-light'),null,'Do not retain the old traveling trace');
 assert.equal(overlay.querySelectorAll('.kpmap-brand').length,1);
 assert.equal(overlay.querySelector('.kpmap-brand>span').textContent,'KPMAP','Keep the original single-span clone for a precise header landing');
 const glyphs=[...overlay.querySelectorAll('.kpmap-startup-glyph')];
 assert.equal(glyphs.map(glyph=>glyph.dataset.letter).join(''),'KPMAP');
 assert(glyphs.every((glyph,index)=>glyph.tagName==='I'&&glyph.style.getPropertyValue('--letter')===String(index)),'Temporary glyphs must avoid the global brand span styles');
 assert.equal(overlay.querySelector('.kpmap-startup-mark-edge').getAttribute('d'),'M11 5 5 43M37 5l6 38');
 assert.equal(overlay.querySelector('.kpmap-startup-mark-center').getAttribute('d'),'M24 5v6m0 6v6m0 6v6m0 6v2');
 assert.equal(brand.querySelectorAll('i').length,0,'The actual header never receives temporary glyphs');
 assert(!overlay.textContent.includes('高速道路の現在地と交通情報'));
 assert.equal(overlay.style.getPropertyValue('--startup-target-x'),'28px');
 assert.equal(overlay.style.getPropertyValue('--startup-target-y'),'5px');
 const scale=Number(overlay.style.getPropertyValue('--startup-scale'));
 const expectedWidth=Math.min(width<=600?width*.9:width*.72,width-32,560);
 assert(Math.abs(scale*233-expectedWidth)<1e-8,'Large logo uses a deliberate responsive width');
 const x=Number.parseFloat(overlay.style.getPropertyValue('--startup-x'));
 assert(x>=16&&x+scale*233<=width-16,'Large logo stays within phone/desktop margins');
 if(width>=1280)assert(scale>2,'Desktop logo is substantially larger than the old 1.28 cap');
 assert.equal(d.documentElement.classList.contains('kpmap-startup-pending'),false,'Animation takes over the initial cover');
 assert.equal(w.coverHandoffReady,true,'The animation backdrop is installed before the first-paint cover is released');
 assert.deepEqual([...app.timers.values()].map(t=>t.ms),[2150],'Do not leave the loading-cover deadline running during the animation');
 w.eval(source);assert.equal(d.querySelectorAll('.kpmap-startup').length,1,'No duplicated startup after re-evaluation');
 const childEnd=new w.Event('animationend',{bubbles:true});Object.defineProperty(childEnd,'animationName',{value:'kpmap-startup-word'});overlay.querySelector('span').dispatchEvent(childEnd);
 assert(d.querySelector('.kpmap-startup'),'Child reveal completion must not end the full entrance');
 const end=new w.Event('animationend',{bubbles:true});Object.defineProperty(end,'animationName',{value:'kpmap-startup-dock'});overlay.querySelector('.kpmap-startup-logo').dispatchEvent(end);
 assertDone(app);w.eval(source);assertDone(app);app.close();
}
for(const name of ['pointerdown','touchstart','keydown','wheel','resize','pagehide']){
 for(const bootOnly of [false,true]){
  const app=create({bootOnly});let action=0;app.d.getElementById('mapAction').addEventListener(name,()=>action++);
  app.d.getElementById('mapAction').dispatchEvent(new app.w.Event(name,{bubbles:true}));
  assertDone(app);assert.equal(action,1,'Canceling the decoration must not consume the user action');
  if(bootOnly){app.w.eval(source);assertDone(app);}
  app.close();
 }
}
for(const name of ['hide','reduce'])for(const bootOnly of [false,true]){const app=create({bootOnly});app[name]();assertDone(app);if(bootOnly){app.w.eval(source);assertDone(app);}app.close();}
const fallback=create();assert.equal([...fallback.timers.values()][0].ms,2150);[...fallback.timers.values()][0].fn();assertDone(fallback);fallback.close();
const gradient=create({gradient:true});assert.equal(gradient.clonedGradient.currentTime,731,'Preserve the original gradient phase at docking');assert.equal(gradient.clonedGradient.paused,true,'Preserve a paused gradient as well');gradient.w.KPMAPStartupCover.cancel();gradient.w.dispatchEvent(new gradient.w.Event('pagehide'));assertDone(gradient);gradient.close();
const measured=create({measured:true}),layer=measured.d.querySelector('.kpmap-startup-letters'),measuredGlyphs=[...layer.children];
assert.equal(layer.style.left,'56px');assert(Math.abs(Number.parseFloat(layer.style.top)+.1)<1e-8,'Use the original word line box, not the different Range ink bounds');
assert.equal(layer.style.fontSize,'42px');assert.equal(layer.style.lineHeight,'1.1');assert.equal(layer.style.letterSpacing,'-1.3px');
assert.deepEqual(measuredGlyphs.map(glyph=>Number.parseFloat(glyph.style.left)),[0,32,65,110,145],'Preserve kerning from real text positions');
assert.deepEqual(measuredGlyphs.map(glyph=>Number.parseFloat(glyph.style.width)),[32,33,45,35,32]);
assert(measuredGlyphs.every(glyph=>glyph.style.getPropertyValue('--fill-width')==='442.5px'),'All letters sample one continuous full-word gradient');
assert.deepEqual(measuredGlyphs.map(glyph=>Number.parseFloat(glyph.style.backgroundPositionX)),[-265.5,-297.5,-330.5,-375.5,-410.5]);
assert.equal(measured.d.querySelector('.kpmap-startup-logo .kpmap-brand>span').children.length,0,'Retain untouched wordmark text underneath the temporary effect');
measured.w.dispatchEvent(new measured.w.Event('pagehide'));assertDone(measured);measured.close();
const stalled=create({bootOnly:true});assert(stalled.d.documentElement.classList.contains('kpmap-startup-pending'));assert.equal([...stalled.timers.values()][0].ms,6000);[...stalled.timers.values()][0].fn();assertDone(stalled);stalled.w.eval(source);assertDone(stalled);stalled.close();
// The cover must already be active as the parser enters BODY, before an
// external script has any chance to download and before the site's first paint.
const parsed=new JSDOM('<!doctype html><html><head><style>'+coverCss+'</style><script>'+bootstrap+'</script></head><body><script>window.coverAtBody=document.documentElement.classList.contains("kpmap-startup-pending");</script><main>Usable page</main></body></html>',{runScripts:'dangerously',pretendToBeVisual:true});
assert.equal(parsed.window.coverAtBody,true);parsed.window.KPMAPStartupCover.cancel();parsed.window.close();
// A JS-disabled page never receives the opt-in covering class.
const disabled=new JSDOM('<!doctype html><html><head><style>'+coverCss+'</style><script>'+bootstrap+'</script></head><body><main>Usable page</main></body></html>',{runScripts:'outside-only'});
assert(!disabled.window.document.documentElement.classList.contains('kpmap-startup-pending'));assert.equal(disabled.window.getComputedStyle(disabled.window.document.querySelector('main')).display,'block');disabled.window.close();
if(!process.argv.includes('--source-only')){
 const html=fs.readFileSync('dist/index.html','utf8'),start=html.indexOf('<script id="kpmap-startup-cover">');
 assert(start>0&&start<html.indexOf('</head>')&&start<html.indexOf('<body'),'First-paint bootstrap must ship in HEAD');
 assert(start<html.indexOf('<script src='),'The initial cover precedes all external app scripts');
 assert(html.includes(bootstrap)&&html.includes(coverCss),'Built bootstrap and style match reviewed source');
 assert(!/<html[^>]*class=["'][^"']*kpmap-startup-pending/.test(html),'Do not pre-hide a JS-disabled page');
}
console.log('PASS: first-body-paint cover, no-JS/reduced-motion/hidden recovery, stalled-script deadline, responsive outline/fill logo, measured glyphs and continuous gradient, 2s handoff, cleanup and once-per-load guard');
