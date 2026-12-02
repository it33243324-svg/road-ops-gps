(function(root,factory){
  'use strict';
  const api=factory();
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.KPMAPGoogleMaps=api;
})(typeof window==='undefined'?globalThis:window,function(){
  'use strict';
  function isMobile(navigator){
    return navigator.userAgentData?.mobile===true||/Android|iPhone|iPad|iPod/i.test(navigator.userAgent||'')||
      /Macintosh|MacIntel/i.test((navigator.userAgent||'')+' '+(navigator.platform||''))&&navigator.maxTouchPoints>1;
  }
  function urlFor(mark){
    if(!mark||!Number.isFinite(mark[0])||!Number.isFinite(mark[1])||Math.abs(mark[0])>90||Math.abs(mark[1])>180)return null;
    return 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(mark[0]+','+mark[1]);
  }
  function open(mark,browser){
    const url=urlFor(mark);if(!url)return false;
    // Mobile app handoffs must not start by creating a blank browsing context.
    // The universal URL can open the installed app; its web fallback uses the
    // existing tab. Desktop retains one separate Google Maps tab.
    if(isMobile(browser.navigator))browser.location.assign(url);
    else browser.open(url,'_blank','noopener');
    return true;
  }
  return {isMobile,urlFor,open};
});
