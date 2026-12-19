// Staging pilot: this is a board observation, not a calibrated mainline KP.
(() => {
  'use strict';
  const road='sanyo',facility='広島東IC',minZoom=16;
  const boards=[
    {label:'A 300',way:27480388,connection:'E2上り入口',
      point:[34.45090210977018,132.5445726250845],observed:'2026年5月',views:2,intersectionAngle:79.69},
    {label:'B2 380',way:149100478,destination:'広島東',
      point:[34.45157038606686,132.5447116814169],observed:'2025年5月',views:2,intersectionAngle:43.71},
    {label:'B2 480',way:149100478,destination:'広島東',
      point:[34.45177475970786,132.54365131806495],observed:'2025年5月',views:2,intersectionAngle:40.20},
    {label:'B2 500',way:149100478,destination:'広島東',
      point:[34.45176487244098,132.5434342987233],observed:'2025年5月',views:3,intersectionAngle:67.20,
      evidenceNote:'交会角には裏側からの同一支柱の照合も含む。独立した位置推定。'},
    {label:'B2 520',way:149100478,destination:'広島東',
      point:[34.45176850938194,132.54321960117088],observed:'2025年5月',views:3,intersectionAngle:49.09}
  ];
  const element=(tag,text,cls)=>{
    const node=document.createElement(tag);
    if(text)node.textContent=text;
    if(cls)node.className=cls;
    return node;
  };
  function content(board){
    const root=element('div',null,'kp-facility-detail kp-ramp-kp-detail');
    root.append(element('strong',board.label),element('div',facility+' · ランプKP'));
    if(board.connection)root.append(element('div','接続：'+board.connection));
    if(board.destination)root.append(element('div','行先：'+board.destination));
    root.append(element('div','標識の位置（推定）'));
    const details=element('details');
    details.append(element('summary','位置と判読の根拠'),
      element('div',board.observed+'の保存画像で判読'),
      element('div',board.views+'視点・'+(board.views>2?'最大':'')+'交会角 '+board.intersectionAngle.toFixed(2)+'°'),
      element('div',board.point.map(n=>n.toFixed(7)).join(', ')),
      element('div','OpenStreetMap way '+board.way));
    if(board.evidenceNote)details.append(element('div',board.evidenceNote));
    root.append(details);
    return root;
  }
  const markers=new Map(boards.map(board=>{
    const icon=element('div',null,'kp-ramp-kp-icon');
    icon.append(element('i',null,'kp-ramp-kp-leader'),element('span',board.label,'detail-label kp-ramp-kp-label'));
    const marker=L.marker(board.point,{
      pane:'facilityPane',keyboard:true,bubblingMouseEvents:false,zIndexOffset:250,
      title:facility+' ランプKP '+board.label,
      icon:L.divIcon({className:'kp-ramp-kp-marker',iconSize:[20,20],iconAnchor:[10,10],popupAnchor:[0,-22],html:icon})
    }).bindPopup(()=>content(board),{autoPan:false,className:'kp-ramp-kp-popup'});
    marker.on('popupopen popupclose',event=>marker.getElement()?.classList.toggle('is-selected',event.type==='popupopen'));
    return [board.label,{board,marker}];
  }));
  // Keep the map pins at the actual board positions. Move only the labels
  // when nearby boards compete for the same tap area.
  const halfWidth=37,halfHeight=16;
  const collides=(a,b)=>a.left<b.right+4&&a.right>b.left-4&&a.top<b.bottom+4&&a.bottom>b.top-4;
  const rect=(x,y,w,h)=>({left:x-w,right:x+w,top:y-h,bottom:y+h});
  const offsets=[[0,-32],[0,32],[-49,0],[49,0],[-48,-32],[48,-32],[-48,32],[48,32],[0,-68],[0,68],[-83,-32],[83,-32],[-83,32],[83,32]];
  function placeLabels(visible){
    const size=map.getSize();
    const occupied=visible.map(({p})=>rect(p.x,p.y,10,10));
    for(const {marker,p} of visible){
      const icon=marker.getElement();
      if(!icon)continue;
      const onScreen=p.x>=0&&p.x<=size.x&&p.y>=0&&p.y<=size.y;
      let score=Infinity,chosen;
      for(const [dx,dy] of offsets){
        const x=onScreen?Math.max(halfWidth+3,Math.min(size.x-halfWidth-3,p.x+dx)):p.x+dx;
        const y=onScreen?Math.max(halfHeight+3,Math.min(size.y-halfHeight-3,p.y+dy)):p.y+dy;
        const area=rect(x,y,halfWidth,halfHeight);
        const hits=occupied.reduce((n,r)=>n+Number(collides(area,r)),0);
        const rank=hits*1000+Math.hypot(x-p.x-dx,y-p.y-dy);
        if(rank<score){score=rank;chosen={x,y,area};}
        if(rank===0)break;
      }
      const {x,y,area}=chosen;occupied.push(area);
      const dx=Math.max(area.left,Math.min(area.right,p.x))-p.x;
      const dy=Math.max(area.top,Math.min(area.bottom,p.y))-p.y;
      for(const [key,value] of Object.entries({
        x:(x-p.x)+'px',y:(y-p.y)+'px',length:Math.hypot(dx,dy)+'px',angle:Math.atan2(dy,dx)+'rad'
      }))icon.style.setProperty('--ramp-'+key,value);
    }
  }
  function sync(){
    const bounds=map.getBounds().pad(.15),closeEnough=map.getZoom()>=minZoom,visible=[];
    for(const entry of markers.values()){
      const {board,marker}=entry;
      if(closeEnough&&bounds.contains(board.point)){
        if(!map.hasLayer(marker))marker.addTo(map);
        visible.push({...entry,p:map.latLngToContainerPoint(board.point)});
      }else if(map.hasLayer(marker))marker.remove();
    }
    placeLabels(visible);
  }
  function reveal(event){
    const action=event.target.closest?.('[data-kp-ramp-action]');
    const entry=markers.get(action?.dataset.kpRampAction);
    if(!entry)return;
    const {board,marker}=entry;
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
    if(key!==road||root.dataset.facilityName!==facility||!['IC','motorway_junction'].includes(item.type))return;
    const list=element('div',null,'kp-ramp-kp-actions');
    list.setAttribute('role','group');list.setAttribute('aria-label','ランプKPを地図で見る');
    for(const board of boards){
      const button=element('button','ランプKP '+board.label+' を地図で見る','kp-ramp-kp-action');
      button.type='button';button.dataset.kpRampAction=board.label;
      list.append(button);
    }
    root.append(list);
  }
  document.addEventListener('click',reveal);
  map.on('moveend zoomend rotate resize',sync);
  map.on('unload',()=>{
    document.removeEventListener('click',reveal);
    map.off('moveend zoomend rotate resize',sync);
    for(const {marker} of markers.values())marker.remove();
  });
  window.KPMAPRampKP={appendFacility};
  sync();
})();
