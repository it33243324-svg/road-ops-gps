// Staging pilot: this is a board observation, not a calibrated mainline KP.
(() => {
  'use strict';
  const board=Object.freeze({
    road:'sanyo',facility:'広島東IC',label:'B2 520',way:149100478,destination:'広島東',
    point:Object.freeze([34.45176850938194,132.54321960117088]),
    observed:'2025年5月',views:3,intersectionAngle:49.09
  });
  const minZoom=16;
  const element=(tag,text,cls)=>{
    const node=document.createElement(tag);
    if(text)node.textContent=text;
    if(cls)node.className=cls;
    return node;
  };
  function content(){
    const root=element('div',null,'kp-facility-detail kp-ramp-kp-detail');
    root.append(element('strong',board.label),element('div',board.facility+' · ランプKP'),
      element('div','行先：'+board.destination),element('div','標識の位置（推定）'));
    const details=element('details');
    details.append(element('summary','位置と判読の根拠'),
      element('div',board.observed+'の保存画像で判読'),
      element('div',board.views+'視点・最大交会角 '+board.intersectionAngle.toFixed(2)+'°'),
      element('div',board.point.map(n=>n.toFixed(7)).join(', ')),
      element('div','OpenStreetMap way '+board.way));
    root.append(details);
    return root;
  }
  const label=element('span',board.label,'detail-label kp-ramp-kp-label');
  const marker=L.marker(board.point,{
    pane:'facilityPane',keyboard:true,bubblingMouseEvents:false,zIndexOffset:250,
    title:board.facility+' ランプKP '+board.label,
    icon:L.divIcon({className:'kp-ramp-kp-marker',iconSize:[20,20],iconAnchor:[10,10],popupAnchor:[0,-22],html:label})
  }).bindPopup(content,{autoPan:false,className:'kp-ramp-kp-popup'});
  marker.on('popupopen popupclose',event=>marker.getElement()?.classList.toggle('is-selected',event.type==='popupopen'));
  function sync(){
    const visible=map.getZoom()>=minZoom&&map.getBounds().pad(.15).contains(board.point);
    if(visible&&!map.hasLayer(marker))marker.addTo(map);
    if(!visible&&map.hasLayer(marker))marker.remove();
  }
  function reveal(event){
    const action=event.target.closest?.('[data-kp-ramp-action]');
    if(!action)return;
    event.preventDefault();
    const dialog=action.closest('dialog');
    if(dialog?.open)dialog.close();
    map.closePopup();
    window.dispatchEvent(new CustomEvent('kpmap-browse-map'));
    map.stop().setView(board.point,Math.max(17,map.getZoom()),{animate:false});
    sync();
    marker.openPopup();
    marker.getElement()?.focus({preventScroll:true});
  }
  // Both the compact facility popup and the official IC dialog (which clones
  // the summary) use the same action. The existing diagram stays untouched.
  function appendFacility(root,key,item){
    if(key!==board.road||root.dataset.facilityName!==board.facility||!['IC','motorway_junction'].includes(item.type))return;
    const button=element('button','ランプKP '+board.label+' を地図で見る','kp-ramp-kp-action');
    button.type='button';button.dataset.kpRampAction='';
    root.append(button);
  }
  document.addEventListener('click',reveal);
  map.on('moveend zoomend rotate',sync);
  map.on('unload',()=>{
    document.removeEventListener('click',reveal);
    map.off('moveend zoomend rotate',sync);
    marker.remove();
  });
  window.KPMAPRampKP={appendFacility};
  sync();
})();
