(()=>{
  'use strict';
  const source='https://maps.gsi.go.jp/development/ichiran.html';
  const detail='<a href="'+source+'#seamlessphoto" target="_blank" rel="noopener">航空写真：国土地理院</a>';
  const overview='<a href="'+source+'#seamlessphoto" target="_blank" rel="noopener" title="Landsat8画像（GSI, TSIC, GEO Grid/AIST・USGS）、海底地形（GEBCO）">国土地理院・Landsat8（GSI等／USGS）・GEBCO</a>';
  const transparent='data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
  const pane=map.createPane('kpmapAerial',map.getPane('tilePane').parentNode);
  pane.style.zIndex='210';pane.style.pointerEvents='none';
  const photo=L.tileLayer('https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/{z}/{x}/{y}.jpg',{
    pane:'kpmapAerial',minZoom:9,maxZoom:19,maxNativeZoom:18,errorTileUrl:transparent,
    keepBuffer:2,updateWhenIdle:true,updateWhenZooming:false
  });
  const tools=map.getContainer().querySelector('.map-tools');
  if(!tools)return;
  const button=document.createElement('button');
  button.type='button';button.className='map-tool map-aerial-toggle';
  button.setAttribute('aria-label','航空写真');button.setAttribute('aria-pressed','false');
  button.title='航空写真に切り替える';
  button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="8.2" cy="9" r="1.5" fill="currentColor"/><path d="m4 17 5.5-4.8 3.3 2.6 3.4-4.1 4.8 5.3" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="1.8"/></svg><span>航空写真</span>';
  tools.insertBefore(button,tools.querySelector('.map-zoom-readout'));
  const status=document.createElement('span');status.className='map-aerial-status';status.setAttribute('role','status');status.hidden=true;tools.append(status);
  let enabled=false,credit='',failed=false,loaded=false;
  function sync(){
    const z=Math.round(map.getZoom()),supported=z>=9;
    const next=enabled&&supported?(z>=14?detail:overview):'';
    if(next!==credit){
      if(credit)map.attributionControl?.removeAttribution(credit);
      if(next)map.attributionControl?.addAttribution(next);
      credit=next;
    }
    status.textContent=!enabled?'':!supported?'ズーム9以上で航空写真':failed&&!loaded?'写真を取得できません': '';
    status.hidden=!status.textContent;
  }
  button.onclick=()=>{
    enabled=!enabled;failed=false;loaded=false;
    map.getContainer().classList.toggle('kpmap-aerial-enabled',enabled);
    button.setAttribute('aria-pressed',String(enabled));button.classList.toggle('is-active',enabled);
    button.title=enabled?'通常地図に戻す':'航空写真に切り替える';
    button.querySelector('span').textContent=enabled?'通常地図':'航空写真';
    if(enabled)photo.addTo(map);else photo.remove();
    sync();
  };
  photo.on('loading',()=>{failed=false;loaded=false;sync();});
  photo.on('tileload',event=>{if(event.tile.getAttribute('src')!==transparent)loaded=true;sync();});
  photo.on('tileerror',()=>{failed=true;});
  photo.on('load',sync);
  map.on('zoomend',sync);
  map.on('unload',()=>{
    map.off('zoomend',sync);photo.off();button.onclick=null;
  });
})();
