(function(root,factory){
  'use strict';
  const api=factory();
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.KPMAPGoogleMaps=api;
})(typeof window==='undefined'?globalThis:window,function(){
  'use strict';
  const pending=new WeakMap();
  function isMobile(navigator){
    return navigator.userAgentData?.mobile===true||/Android|iPhone|iPad|iPod/i.test(navigator.userAgent||'')||
      /Macintosh|MacIntel/i.test((navigator.userAgent||'')+' '+(navigator.platform||''))&&navigator.maxTouchPoints>1;
  }
  function urlFor(mark){
    if(!mark||!Number.isFinite(mark[0])||!Number.isFinite(mark[1])||Math.abs(mark[0])>90||Math.abs(mark[1])>180)return null;
    return 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(mark[0]+','+mark[1]);
  }
  function isIOS(navigator){
    return /iPhone|iPad|iPod/i.test(navigator.userAgent||'')||
      /Macintosh|MacIntel/i.test((navigator.userAgent||'')+' '+(navigator.platform||''))&&navigator.maxTouchPoints>1;
  }
  function appUrlFor(mark,navigator){
    const url=urlFor(mark);if(!url)return null;
    if(isIOS(navigator))return 'comgooglemaps://?q='+encodeURIComponent(mark[0]+','+mark[1]);
    if(/Android/i.test(navigator.userAgent||'')&&!/\bwv\b/i.test(navigator.userAgent||'')&&/Chrome\/|Chromium\/|EdgA\/|OPR\/|SamsungBrowser\//i.test(navigator.userAgent||'')){
      return url.replace('https://','intent://')+'#Intent;scheme=https;package=com.google.android.apps.maps;S.browser_fallback_url='+encodeURIComponent(url)+';end';
    }
    return null;
  }
  function fallbackLink(url,browser){
    const doc=browser.document;if(!doc?.body)return;
    doc.getElementById('kpmap-gmap-fallback')?.remove();
    const notice=doc.createElement('aside');notice.id='kpmap-gmap-fallback';notice.setAttribute('role','status');
    notice.style.cssText='position:fixed;left:50%;bottom:max(16px,env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:14000;box-sizing:border-box;max-width:calc(100% - 24px);width:max-content;padding:10px 12px;border:1px solid #b7cbd9;border-radius:10px;background:#fff;color:#254359;box-shadow:0 3px 16px #19354b30;font:13px/1.5 system-ui,sans-serif;display:flex;align-items:center;gap:10px';
    const link=doc.createElement('a');link.href=url;link.target='_self';link.textContent='アプリが開かない場合はブラウザで地図を開く';link.style.cssText='color:#176faf;font-weight:700';
    link.onclick=event=>{event.preventDefault();notice.remove();browser.location.assign(url);};
    const close=doc.createElement('button');close.type='button';close.textContent='×';close.setAttribute('aria-label','案内を閉じる');close.style.cssText='flex:none;min-width:36px;min-height:36px;border:0;background:transparent;color:#526d82;font-size:22px';close.onclick=()=>notice.remove();
    notice.append(link,close);(doc.fullscreenElement||doc.body).appendChild(notice);
  }
  function openIOS(appUrl,webUrl,browser){
    const doc=browser.document;
    // Native app availability cannot be queried from this web page. Observe
    // handoff once, then latch success so returning never runs a stale fallback.
    if(!doc?.addEventListener||!browser.addEventListener||!browser.setTimeout){browser.location.assign(webUrl);return;}
    const previous=pending.get(browser);if(previous?.url===webUrl)return;
    previous?.cancel();doc.getElementById('kpmap-gmap-fallback')?.remove();
    let done=false,blurred=false,timer=null;
    const now=()=>browser.Date?.now?.()??Date.now(),started=now();
    const state={url:webUrl,cancel:finish};
    function finish(){
      if(done)return;done=true;browser.clearTimeout(timer);
      doc.removeEventListener('visibilitychange',hidden);browser.removeEventListener('pagehide',finish);browser.removeEventListener('blur',blur);
      if(pending.get(browser)===state)pending.delete(browser);
    }
    function hidden(){if(doc.hidden||doc.visibilityState==='hidden')finish();}
    function blur(){blurred=true;}
    doc.addEventListener('visibilitychange',hidden);browser.addEventListener('pagehide',finish);browser.addEventListener('blur',blur);
    pending.set(browser,state);
    timer=browser.setTimeout(()=>{
      if(done)return;
      if(doc.hidden||doc.visibilityState==='hidden'){finish();return;}
      // A suspended timer may resume only after returning from the app even
      // when a browser omitted visibility events. Never auto-navigate then.
      const ambiguous=blurred||now()-started>3000||typeof doc.hasFocus==='function'&&!doc.hasFocus();finish();
      if(ambiguous)fallbackLink(webUrl,browser);else browser.location.assign(webUrl);
    },1800);
    try{browser.location.assign(appUrl);}catch(_){finish();browser.location.assign(webUrl);}
  }
  function open(mark,browser){
    const url=urlFor(mark);if(!url)return false;
    const navigator=browser.navigator||{};
    if(!isMobile(navigator))browser.open(url,'_blank','noopener');
    else{
      const appUrl=appUrlFor(mark,navigator);
      if(!appUrl)browser.location.assign(url);
      else if(isIOS(navigator))openIOS(appUrl,url,browser);
      else try{browser.location.assign(appUrl);}catch(_){browser.location.assign(url);}
    }
    return true;
  }
  return {isMobile,urlFor,appUrlFor,open};
});
