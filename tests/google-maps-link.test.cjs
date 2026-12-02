const assert=require('node:assert/strict'),api=require('../google-maps-link.js'),create=require('./app-harness.cjs');
const selected=[34.4321,132.4567,294];
for(const navigator of [
 {userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)'},
 {userAgent:'Mozilla/5.0 (Linux; Android 15; Pixel 9)'},
 {userAgent:'Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X)'},
 {userAgent:'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15)',platform:'MacIntel',maxTouchPoints:5},
 {userAgent:'custom mobile browser',userAgentData:{mobile:true}}
]){
 const navigations=[],popups=[],browser={navigator,location:{assign:url=>navigations.push(url)},open:(...args)=>popups.push(args)};
 assert(api.isMobile(navigator));assert(api.open(selected,browser));assert.equal(navigations.length,1);assert.equal(popups.length,0,'Mobile never creates an intermediate blank tab');
 const url=new URL(navigations[0]);assert.equal(url.origin,'https://www.google.com');assert.equal(url.searchParams.get('api'),'1');assert.equal(url.searchParams.get('query'),'34.4321,132.4567');
}
for(const navigator of [{userAgent:'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',maxTouchPoints:10},{userAgent:'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0)',platform:'MacIntel',maxTouchPoints:0}]){
 const popups=[],browser={navigator,location:{assign(){assert.fail('Do not replace the desktop KPMAP tab');}},open:(...args)=>{popups.push(args);return null;}};
 assert(!api.isMobile(navigator));api.open(selected,browser);assert.equal(popups.length,1,'A null noopener return must not trigger a second window');assert.equal(popups[0][1],'_blank');assert.equal(popups[0][2],'noopener');
}
for(const bad of [null,[],[NaN,132],[34,Infinity],[91,132],[34,181]])assert.equal(api.open(bad,{navigator:{},location:{assign(){assert.fail();}},open(){assert.fail();}}),false);
(async()=>{
 const app=await create('dist'),w=app.window,doc=w.document;
 doc.querySelector('#gmap').click();assert.equal(app.openedUrls.length,0,'An empty selection cannot open a tab');
 const input=doc.querySelector('#q');input.value='294';input.dispatchEvent(new w.Event('input'));doc.querySelector('#go').click();
 await new Promise(resolve=>setTimeout(resolve,80));
 doc.querySelector('#gmap').click();assert.equal(app.openedUrls.length,1);
 doc.querySelector('.map-fullscreen-google').click();assert.equal(app.openedUrls.length,2,'The fullscreen button forwards one action only');
 const expected=api.urlFor(w.eval('pickedKp'));assert(app.openedUrls.every(args=>args[0]===expected));
 const navigate=[],original=w.KPMAPGoogleMaps.open;
 w.KPMAPGoogleMaps.open=(mark)=>original(mark,{navigator:{userAgent:'iPhone'},location:{assign:url=>navigate.push(url)},open(){assert.fail('Mobile click must not open a blank context');}});
 doc.querySelector('#gmap').click();doc.querySelector('.map-fullscreen-google').click();
 assert.deepEqual(navigate,[expected,expected]);assert.equal(app.openedUrls.length,2,'Both mobile actions use one direct navigation each');
 assert.deepEqual(app.errors,[]);app.close();
 console.log('PASS: mobile browser/PWA direct Maps navigation, iPad desktop UA, selected coordinates, one desktop tab, null noopener returns, both buttons and disabled selection.');
})().catch(error=>{console.error(error);process.exit(1);});
