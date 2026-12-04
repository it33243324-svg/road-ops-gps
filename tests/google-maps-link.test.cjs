const assert=require('node:assert/strict'),{JSDOM}=require('jsdom'),api=require('../google-maps-link.js'),create=require('./app-harness.cjs');
const selected=[34.4321,132.4567,294],web=api.urlFor(selected);
function mobile(navigator){
 const dom=new JSDOM('<!doctype html><html><body></body></html>',{url:'https://kpmap.test/',pretendToBeVisual:true}),w=dom.window,doc=w.document;
 let hidden=false,focused=true,time=0,serial=0;const timers=new Map(),navigations=[],popups=[];
 Object.defineProperties(doc,{hidden:{get:()=>hidden},visibilityState:{get:()=>hidden?'hidden':'visible'}});doc.hasFocus=()=>focused;
 const browser={navigator,document:doc,Date:{now:()=>time},location:{assign:url=>navigations.push(url)},open:(...args)=>popups.push(args),
  addEventListener:w.addEventListener.bind(w),removeEventListener:w.removeEventListener.bind(w),
  setTimeout(fn,ms){const id=++serial;timers.set(id,{fn,at:time+ms});return id;},clearTimeout:id=>timers.delete(id)};
 return{browser,doc,navigations,popups,timers,
  tick(ms){time+=ms;for(const[id,t]of [...timers])if(t.at<=time&&timers.delete(id))t.fn();},
  hide(){hidden=true;focused=false;doc.dispatchEvent(new w.Event('visibilitychange'));},
  show(){hidden=false;focused=true;doc.dispatchEvent(new w.Event('visibilitychange'));w.dispatchEvent(new w.Event('focus'));},
  blur(){focused=false;w.dispatchEvent(new w.Event('blur'));},
  focus(){focused=true;w.dispatchEvent(new w.Event('focus'));},
  pagehide(){w.dispatchEvent(new w.Event('pagehide'));},close(){dom.window.close();}};
}
for(const navigator of [
 {userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 26_7 like Mac OS X)'},
 {userAgent:'Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X)'},
 {userAgent:'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15)',platform:'MacIntel',maxTouchPoints:5},
 {userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) CriOS/130.0 Mobile Safari/604.1'}
]){
 const b=mobile(navigator);assert(api.isMobile(navigator));assert(api.open(selected,b.browser));
 assert.equal(b.navigations.length,1);const target=new URL(b.navigations[0]);assert.equal(target.protocol,'comgooglemaps:');assert.equal(target.searchParams.get('q'),'34.4321,132.4567');
 b.hide();b.tick(30000);b.show();b.tick(30000);assert.equal(b.navigations.length,1,'Returning from the app never opens a web fallback');assert.equal(b.timers.size,0);assert.equal(b.popups.length,0);assert(!b.doc.getElementById('kpmap-gmap-fallback'));b.close();
}
for(const navigator of [
 {userAgent:'Mozilla/5.0 (Linux; Android 15; Pixel 9) Chrome/130.0 Mobile Safari/537.36'},
 {userAgent:'Mozilla/5.0 (Linux; Android 15) SamsungBrowser/28.0 Chrome/130.0 Mobile Safari/537.36'}
]){
 const b=mobile(navigator);api.open(selected,b.browser);assert.equal(b.navigations.length,1);
 const[head,tail]=b.navigations[0].split('#Intent;');assert(head.startsWith('intent://'));const target=new URL(head.replace('intent://','https://'));
 assert.equal(target.searchParams.get('query'),'34.4321,132.4567');assert(tail.includes('package=com.google.android.apps.maps;'));
 const fallback=tail.split(';').find(x=>x.startsWith('S.browser_fallback_url=')).slice('S.browser_fallback_url='.length);
 assert.equal(decodeURIComponent(fallback),web,'Android delegates app-unavailable fallback to the browser');assert.equal(b.timers.size,0);assert.equal(b.popups.length,0);b.close();
}
for(const navigator of [
 {userAgent:'Mozilla/5.0 (Linux; Android 15) Firefox/130.0'},
 {userAgent:'Mozilla/5.0 (Linux; Android 15; wv) Chrome/130.0 Mobile'},
 {userAgent:'custom mobile browser',userAgentData:{mobile:true}}
]){
 const b=mobile(navigator);assert(api.isMobile(navigator));api.open(selected,b.browser);assert.deepEqual(b.navigations,[web]);assert.equal(b.popups.length,0);b.close();
}
// No app: the foreground attempt falls back once in the current context.
{
 const b=mobile({userAgent:'iPhone'});api.open(selected,b.browser);b.tick(1800);assert.deepEqual(b.navigations,[api.appUrlFor(selected,b.browser.navigator),web]);b.tick(30000);assert.equal(b.navigations.length,2);assert.equal(b.popups.length,0);b.close();
}
for(const event of ['blur','late','pagehide']){
 const b=mobile({userAgent:'iPhone'});api.open(selected,b.browser);
 if(event==='blur'){b.blur();b.tick(1800);b.focus();b.tick(30000);}
 if(event==='late')b.tick(30000);
 if(event==='pagehide'){b.pagehide();b.tick(30000);b.show();}
 assert.equal(b.navigations.length,1,'Ambiguous/suspended handoffs must not launch a second destination');
 const link=b.doc.querySelector('#kpmap-gmap-fallback a');
 if(event==='pagehide')assert.equal(link,null);else{assert(link);assert.equal(link.target,'_self');assert.equal(link.href,web);link.click();assert.equal(b.navigations.at(-1),web);assert(!b.doc.getElementById('kpmap-gmap-fallback'));}
 assert.equal(b.popups.length,0);assert.equal(b.timers.size,0);b.close();
}
{
 const b=mobile({userAgent:'iPhone'});api.open(selected,b.browser);api.open(selected,b.browser);assert.equal(b.navigations.length,1,'Double taps share one pending handoff');
 const next=[34.5,132.6,296];api.open(next,b.browser);assert.equal(b.timers.size,1);b.tick(1800);assert.equal(b.navigations.at(-1),api.urlFor(next));assert(!b.navigations.includes(web),'A replaced attempt cannot open stale coordinates');b.close();
}
for(const navigator of [{userAgent:'iPhone'},{userAgent:'Android Chrome/130.0'}]){
 const b=mobile(navigator);b.browser.location.assign=url=>{b.navigations.push(url);if(!url.startsWith('https:'))throw Error('blocked external protocol');};api.open(selected,b.browser);assert.equal(b.navigations.at(-1),web);assert.equal(b.timers.size,0);assert.equal(b.popups.length,0);b.close();
}
for(const navigator of [{userAgent:'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',maxTouchPoints:10},{userAgent:'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0)',platform:'MacIntel',maxTouchPoints:0}]){
 const popups=[],browser={navigator,location:{assign(){assert.fail('Keep the desktop KPMAP tab');}},open:(...args)=>{popups.push(args);return null;}};
 assert(!api.isMobile(navigator));api.open(selected,browser);assert.equal(popups.length,1,'A null noopener return must not trigger a second window');assert.deepEqual(popups[0],[web,'_blank','noopener']);
}
for(const bad of [null,[],[NaN,132],[34,Infinity],[91,132],[34,181]])assert.equal(api.open(bad,{navigator:{},location:{assign(){assert.fail();}},open(){assert.fail();}}),false);
let app;
(async()=>{
 app=await create('dist');const w=app.window,doc=w.document;
 doc.querySelector('#gmap').click();assert.equal(app.openedUrls.length,0,'An empty selection cannot open a tab');
 const input=doc.querySelector('#q');input.value='294';input.dispatchEvent(new w.Event('input'));doc.querySelector('#go').click();
 await new Promise(resolve=>setTimeout(resolve,80));
 doc.querySelector('#gmap').click();assert.equal(app.openedUrls.length,1);
 doc.querySelector('.map-fullscreen-google').click();assert.equal(app.openedUrls.length,2,'The fullscreen button forwards one action only');
 const expected=api.urlFor(w.eval('pickedKp'));assert(app.openedUrls.every(args=>args[0]===expected));
 const b=mobile({userAgent:'iPhone'}),original=w.KPMAPGoogleMaps.open;w.KPMAPGoogleMaps.open=mark=>original(mark,b.browser);
 doc.querySelector('#gmap').click();doc.querySelector('.map-fullscreen-google').click();
 assert.equal(b.navigations.length,1,'Both actions share one pending mobile handoff');assert.equal(new URL(b.navigations[0]).searchParams.get('q'),new URL(expected).searchParams.get('query'));
 b.hide();b.tick(30000);b.show();assert.equal(b.navigations.length,1);assert.equal(b.popups.length,0);b.close();
 assert.deepEqual(app.errors,[]);app.close();app=null;
 console.log('PASS: iOS direct app handoff with cancellation on hide/pagehide and return; safe foreground web fallback, ambiguous/delayed manual fallback, rapid taps, Android intents, exact coordinates, desktop and both real buttons');
})().catch(error=>{app?.close();console.error(error);process.exitCode=1;});
