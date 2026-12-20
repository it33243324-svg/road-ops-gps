// Staging pilot: this is a board observation, not a calibrated mainline KP.
(() => {
  'use strict';
  const road='sanyo',facility='広島東IC',minZoom=16;
  const boards=[
    {label:'A 300',way:27480388,connection:'E2上り入口',
      point:[34.45090210977018,132.5445726250845],observed:'2026年5月',views:2,intersectionAngle:79.69},
    {label:'A2 560',way:27944980,destination:'福山・岡山・広島空港方面',
      point:[34.4509522307,132.5444379773],observed:'2026年5月',views:3,intersectionAngle:78.43},
    {label:'A2 580',way:27944980,destination:'福山・岡山・広島空港方面',
      point:[34.4509426621,132.5446585063],observed:'2026年5月',views:3,intersectionAngle:89.44,
      evidenceNote:'同表記の板が2枚見える写真では、別の2写真と照合できた壁継ぎ目側の板だけを登録。'},
    {label:'A2 600',way:27944980,destination:'福山・岡山・広島空港方面',
      point:[34.4509209269,132.5448767546],observed:'2026年5月',views:3,intersectionAngle:80.84},
    {label:'A2 620',way:27944980,destination:'福山・岡山・広島空港方面',
      point:[34.4508882295,132.5450922369],observed:'2026年5月',views:2,intersectionAngle:65.22},
    {label:'A2 640',way:27944980,destination:'福山・岡山・広島空港方面',
      point:[34.4508456696,132.5453037246],observed:'2026年5月',views:2,intersectionAngle:31.43},
    {label:'A2 660',way:27944980,destination:'福山・岡山・広島空港方面',
      point:[34.4507870501,132.5455179448],observed:'2026年5月',views:3,intersectionAngle:84.05},
    {label:'A2 680',way:27944980,destination:'福山・岡山・広島空港方面',
      point:[34.4507190159,132.5457222917],observed:'2026年5月',views:3,intersectionAngle:77.38},
    {label:'A2 700',way:27944980,destination:'福山・岡山・広島空港方面',
      point:[34.4506400037,132.5459209128],observed:'2026年5月',views:3,intersectionAngle:73.16},
    {label:'A2 720',way:27944980,destination:'福山・岡山・広島空港方面',
      point:[34.4505498224,132.5461132066],observed:'2026年5月',views:3,intersectionAngle:71.03,
      evidenceNote:'橋端の壁の板。隣接way 27944981にも撮影視点があるが、板は27944980側。'},
    {label:'A2 740',way:27944981,destination:'福山・岡山・広島空港方面',
      point:[34.450470079,132.5462894429],observed:'2026年5月',views:3,intersectionAngle:83.96,
      evidenceNote:'A2の継続区間。板の前面2視点と裏の取付金具1視点を照合。'},
    {label:'B1 520',way:149100478,destination:'広島東',
      point:[34.4519614879,132.5421761856],observed:'2025年5月',views:2,intersectionAngle:48.95,
      evidenceNote:'正面2視点で合流付近の白い板と壁の汚れを照合。板は共用区間149100478側の壁。'},
    {label:'B2 380',way:149100478,destination:'広島東',
      point:[34.45157038606686,132.5447116814169],observed:'2025年5月',views:2,intersectionAngle:43.71},
    {label:'B2 480',way:149100478,destination:'広島東',
      point:[34.45177475970786,132.54365131806495],observed:'2025年5月',views:2,intersectionAngle:40.20},
    {label:'B2 500',way:149100478,destination:'広島東',
      point:[34.45176487244098,132.5434342987233],observed:'2025年5月',views:3,intersectionAngle:67.20,
      evidenceNote:'交会角には裏側からの同一支柱の照合も含む。独立した位置推定。'},
    {label:'B2 520',way:149100478,destination:'広島東',
      point:[34.45176850938194,132.54321960117088],observed:'2025年5月',views:3,intersectionAngle:49.09},
    {label:'B2 540',way:149100478,destination:'広島東',
      point:[34.4517837603,132.5430035155],observed:'2025年5月',views:2,intersectionAngle:58.09},
    {label:'B2 560',way:149100478,destination:'広島東',
      point:[34.451808047,132.5428116943],observed:'2025年5月',views:2,intersectionAngle:60.54,
      evidenceNote:'板面1視点と、裏の取付金具で同じ支柱を確認した1視点を照合。'},
    {label:'B2 580',way:149100478,destination:'広島東',
      point:[34.4518492583,132.5426015139],observed:'2025年5月',views:3,intersectionAngle:88.81,
      evidenceNote:'板面2視点と、裏面から同じ支柱を確認した1視点を照合。'},
    {label:'B2 600',way:149100478,destination:'広島東',
      point:[34.4518992772,132.542389254],observed:'2025年5月',views:2,intersectionAngle:83.62,
      evidenceNote:'板の前面1視点と裏の取付金具1視点を照合。'}
  ];
  const ramps=[
    {series:'A',name:'A｜E2上り入口'},
    {series:'A2',name:'A2｜福山・岡山・広島空港方面'},
    {series:'B1',name:'B1｜広島東方面'},
    {series:'B2',name:'B2｜広島東方面'}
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
  // Dense ramps need more rows than an isolated pair of boards. Keep the
  // nearby placements first; use farther ones only if those are occupied.
  const overflowOffsets=[0,-42,42,-84,84,-126,126,-168,168].flatMap(dx=>
    [-68,68,-104,104,-140,140,-176,176].map(dy=>[dx,dy])
  ).sort((a,b)=>Math.hypot(...a)-Math.hypot(...b));
  const candidates=[...offsets,...overflowOffsets];
  function placeLabels(visible){
    const size=map.getSize();
    const occupied=visible.map(({p})=>rect(p.x,p.y,10,10));
    const inside=p=>p.x>=0&&p.x<=size.x&&p.y>=0&&p.y<=size.y;
    const ordered=visible.slice().sort((a,b)=>Number(inside(b.p))-Number(inside(a.p)));
    for(const {marker,p} of ordered){
      const icon=marker.getElement();
      if(!icon)continue;
      const onScreen=inside(p);
      let score=Infinity,chosen;
      for(const [dx,dy] of candidates){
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
    for(const ramp of ramps){
      const group=element('section',null,'kp-ramp-kp-group');
      group.setAttribute('aria-label',ramp.name);
      group.dataset.rampSeries=ramp.series;
      group.append(element('div',ramp.name,'kp-ramp-kp-group-title'));
      const buttons=element('div',null,'kp-ramp-kp-buttons');
      for(const board of boards.filter(board=>board.label.startsWith(ramp.series+' '))){
        const button=element('button',board.label,'kp-ramp-kp-action');
        button.type='button';button.dataset.kpRampAction=board.label;
        button.setAttribute('aria-label','ランプKP '+board.label+' を地図で見る');
        buttons.append(button);
      }
      group.append(buttons);list.append(group);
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
