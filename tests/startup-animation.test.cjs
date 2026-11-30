const assert=require('node:assert/strict'),fs=require('node:fs');
const {JSDOM}=require('jsdom');
const source=fs.readFileSync('startup-animation.js','utf8');
function create(options={}){
 const dom=new JSDOM('<!doctype html><html><head><style>body{background:#fff}.kpmap-brand{display:flex;width:233px;height:46px}</style></head><body><header class="kpmap-brand-header"><div class="kpmap-brand"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M11 5 5 43"/></svg><span>KPMAP</span></div></header><button id="mapAction">現在地</button></body></html>',{runScripts:'outside-only',pretendToBeVisual:true});
 const w=dom.window,d=w.document,timers=new Map();let id=0,hidden=!!options.hidden,motionChange;
 Object.defineProperty(w,'innerWidth',{value:options.width||390});
 Object.defineProperty(w,'innerHeight',{value:options.height||844});
 Object.defineProperty(d,'hidden',{get:()=>hidden});
 const motion={matches:!!options.reduced,addEventListener(type,fn){motionChange=fn;},removeEventListener(type,fn){if(motionChange===fn)motionChange=null;}};
 w.matchMedia=()=>motion;
 w.setTimeout=(fn,ms)=>{timers.set(++id,{fn,ms});return id;};w.clearTimeout=id=>timers.delete(id);
 const brand=d.querySelector('.kpmap-brand');
 brand.getBoundingClientRect=()=>({left:28,top:5,width:options.zero?0:233,height:46});
 w.eval(source);
 return {w,d,dom,brand,timers,hide(){hidden=true;d.dispatchEvent(new w.Event('visibilitychange'));},reduce(){motion.matches=true;motionChange?.({matches:true});},close(){dom.window.close();}};
}
function assertDone(app){
 assert.equal(app.d.querySelector('.kpmap-startup'),null,'Decorative overlay is removed');
 assert.equal(app.brand.classList.contains('kpmap-startup-source'),false,'Restore the real header logo');
 assert.equal(app.w.getComputedStyle(app.brand).visibility,'visible');
 assert.equal(app.w.KPMAPStartupAnimation.getState().active,false);
 assert.equal(app.timers.size,0,'Clear the fallback timer as well');
}
for(const options of [{reduced:true},{hidden:true},{zero:true}]){
 const app=create(options);assertDone(app);app.close();
}
for(const width of [320,390,1280]){
 const app=create({width}),{w,d,brand}=app,overlay=d.querySelector('.kpmap-startup');
 assert(overlay);assert.equal(overlay.dataset.duration,'2000');
 assert.equal(w.KPMAPStartupAnimation.duration,2000);
 assert.equal(w.getComputedStyle(overlay).pointerEvents,'none','The map remains interactive underneath');
 assert.equal(w.getComputedStyle(brand).visibility,'hidden');
 assert.equal(overlay.getAttribute('aria-hidden'),'true');
 assert.equal(d.querySelectorAll('.kpmap-startup-route path').length,2,'Base road and moving light share the selected trace');
 assert.equal(overlay.querySelectorAll('.kpmap-brand').length,1);
 assert.equal(overlay.querySelector('.kpmap-brand').textContent,'KPMAP');
 assert(!overlay.textContent.includes('高速道路の現在地と交通情報'));
 assert.equal(overlay.style.getPropertyValue('--startup-target-x'),'28px');
 assert.equal(overlay.style.getPropertyValue('--startup-target-y'),'5px');
 assert(Number.parseFloat(overlay.style.getPropertyValue('--startup-x'))>=16,'Start position fits narrow screens');
 w.eval(source);assert.equal(d.querySelectorAll('.kpmap-startup').length,1,'No duplicated startup after re-evaluation');
 const childEnd=new w.Event('animationend',{bubbles:true});Object.defineProperty(childEnd,'animationName',{value:'kpmap-startup-word'});overlay.querySelector('span').dispatchEvent(childEnd);
 assert(d.querySelector('.kpmap-startup'),'Child reveal completion must not end the full entrance');
 const end=new w.Event('animationend',{bubbles:true});Object.defineProperty(end,'animationName',{value:'kpmap-startup-dock'});overlay.querySelector('.kpmap-startup-logo').dispatchEvent(end);
 assertDone(app);w.eval(source);assertDone(app);app.close();
}
for(const name of ['pointerdown','touchstart','keydown','wheel','resize','pagehide']){
 const app=create();let action=0;app.d.getElementById('mapAction').addEventListener(name,()=>action++);
 app.d.getElementById('mapAction').dispatchEvent(new app.w.Event(name,{bubbles:true}));
 assertDone(app);assert.equal(action,1,'Canceling the decoration must not consume the user action');app.close();
}
for(const name of ['hide','reduce']){const app=create();app[name]();assertDone(app);app.close();}
const fallback=create();assert.equal([...fallback.timers.values()][0].ms,2150);[...fallback.timers.values()][0].fn();assertDone(fallback);fallback.close();
console.log('PASS: selected 2s road trace, responsive landing, independent interaction, reduced-motion/hidden skip, cleanup/fallback, original header restoration and once-per-load guard');
