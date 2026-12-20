// Staging pilot: this is a board observation, not a calibrated mainline KP.
(() => {
  'use strict';
  const road='sanyo',facility='広島東IC',minZoom=16;
  const existingBoards=[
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
  // Only the supplied estimate is used for added board positions.
  const addedBoards=[
    {label:'A1 620',way:27944981,destination:'E2 福山・岡山・広島空港方面',point:[34.4503563887009,132.5466042754321],views:2,intersectionAngle:52.01898956298831},
    {label:'A1 640',way:27944981,destination:'E2 福山・岡山・広島空港方面',point:[34.45030500025101,132.54681213847795],views:2,intersectionAngle:47.066879272460895},
    {label:'A1 660',way:24984232,destination:'E2 福山・岡山・広島空港方面',point:[34.4502608426781,132.5470216905391],views:2,intersectionAngle:47.3594818115235},
    {label:'A1 680',way:24984232,destination:'E2 福山・岡山・広島空港方面',point:[34.45019918101461,132.54727488397708],views:2,intersectionAngle:23.327278137207106},
    {label:'A1 700',way:24984232,destination:'E2 福山・岡山・広島空港方面',point:[34.4501651716716,132.54746639637344],views:2,intersectionAngle:30.75344848632811},
    {label:'A1 720',way:24984232,destination:'E2 福山・岡山・広島空港方面',point:[34.450138956682835,132.54766897487292],views:2,intersectionAngle:48.705360412597706},
    {label:'B1 540',way:27944971,destination:'広島東方面',point:[34.45203685754024,132.5419837566006],views:3,intersectionAngle:72.11068065746409},
    {label:'B1 580',way:105261978,destination:'広島東方面',point:[34.452227509058496,132.54161008392748],views:3,intersectionAngle:59.14569091796877},
    {label:'B1 600',way:105261978,destination:'広島東方面',point:[34.45232996576847,132.5414403032799],views:3,intersectionAngle:62.79731750488279},
    {label:'B1 620',way:105261978,destination:'広島東方面',point:[34.452442210705186,132.54126055430487],views:3,intersectionAngle:85.98749542236331},
    {label:'C1 400',way:114673575,destination:'E2 岩国・北九州方面',point:[34.45158570274358,132.54152500577612],views:5,intersectionAngle:89.24398803710932},
    {label:'C1 420',way:114673575,destination:'E2 岩国・北九州方面',point:[34.451707976488954,132.5413639110264],views:3,intersectionAngle:86.72418212890621},
    {label:'C1 460',way:114673575,destination:'E2 岩国・北九州方面',point:[34.451943469140176,132.54103184743772],views:3,intersectionAngle:40.77664184570316},
    {label:'C1 480',way:1472223413,destination:'E2 岩国・北九州方面',point:[34.452072906954776,132.54087537211268],views:2,intersectionAngle:65.81625366210935},
    {label:'B1 560',way:105261978,destination:'広島東方面',point:[34.45212732709326,132.54179170340436],views:3,intersectionAngle:71.46213531494142},
    {label:'2号 460',way:149100482,destination:'広島高速1号方面',point:[34.451673098736684,132.54271727193705],views:2,intersectionAngle:45.10101318359372},
    {label:'2号 440',way:149100482,destination:'広島高速1号方面',point:[34.451612803962554,132.5429278483664],views:2,intersectionAngle:32.1919860839844},
    {label:'2号 420',way:149100482,destination:'広島高速1号方面',point:[34.451567723627285,132.54313809914655],views:2,intersectionAngle:23.941055297851584},
    {label:'2号 400',way:149100482,destination:'広島高速1号方面',point:[34.45151675758045,132.54334252173015],views:2,intersectionAngle:50.62844848632819},
    {label:'2号 380',way:149100482,destination:'広島高速1号方面',point:[34.451430950619866,132.54353119544854],views:2,intersectionAngle:38.28196716308591},
    {label:'3号 240',way:114673516,destination:'E2 岩国・北九州方面',point:[34.45071354162741,132.54276719626566],views:2,intersectionAngle:60.630477905273466},
    {label:'4号 140',way:28664559,destination:'広島高速1号方面',point:[34.44969798744414,132.54268399498545],views:2,intersectionAngle:76.6768798828125},
    {label:'C2 160',way:114673772,destination:'E2 岩国・北九州方面',point:[34.45068454192423,132.54308990748527],views:2,intersectionAngle:70.3924255371094},
    {label:'C2 180',way:114673772,destination:'E2 岩国・北九州方面',point:[34.450809406437024,132.54300586363834],views:3,intersectionAngle:79.34063720703116},
    {label:'C1 440',way:114673575,destination:'E2 岩国・北九州方面',point:[34.45182732651346,132.54119776279197],views:4,intersectionAngle:68.35208129882812},
    {label:'C1 500',way:1472223413,destination:'E2 岩国・北九州方面',point:[34.45220367361514,132.54071995757485],views:3,intersectionAngle:49.47824096679687},
    {label:'1号 240',way:24238057,destination:'E2 岡山・広島空港方面',point:[34.45061425602201,132.54305876112474],views:2,intersectionAngle:59.884494781494155},
    {label:'B2 400',way:149100478,destination:'広島東方面',point:[34.45170579327641,132.5445405477092],views:2,intersectionAngle:29.56065368652338},
    {label:'B2 420',way:149100478,destination:'広島東方面',point:[34.45178794639141,132.54431919378112],views:3,intersectionAngle:80.24492645263672},
    {label:'B2 440',way:149100478,destination:'広島東方面',point:[34.45181267782429,132.5440867675513],views:3,intersectionAngle:47.593605041503906},
    {label:'B2 460',way:149100478,destination:'広島東方面',point:[34.45179588384382,132.54384729099723],views:3,intersectionAngle:85.01243591308594,prefixEstimated:true}
  ];
  const seriesOf=board=>board.label.slice(0,board.label.lastIndexOf(' '));
  const boardNumber=board=>Number(board.label.slice(board.label.lastIndexOf(' ')+1));
  const boards=[...existingBoards,...addedBoards];
  const seriesTitles={A:'A｜E2上り入口',A2:'A2｜福山・岡山・広島空港方面',B1:'B1｜広島東方面',B2:'B2｜広島東方面'};
  const ramps=boards.reduce((groups,board)=>{
      const series=seriesOf(board);
      if(!groups.has(series))groups.set(series,[]);
      groups.get(series).push(board);
      return groups;
    },new Map());
  const seriesOrder=['A','A1','A2','B1','B2','C1','C2','1号','2号','3号','4号'];
  const orderedSeries=[...new Set([...seriesOrder,...ramps.keys()])].filter(series=>ramps.has(series));
  const readLabel=board=>board.label+(board.prefixEstimated?'（接頭辞推定）':'');
  const element=(tag,text,cls)=>{
    const node=document.createElement(tag);
    if(text)node.textContent=text;
    if(cls)node.className=cls;
    return node;
  };
  function content(board){
    const root=element('div',null,'kp-facility-detail kp-ramp-kp-detail');
    root.append(element('strong',board.label),element('div',facility+' · ランプKP'));
    if(board.prefixEstimated)root.append(element('div','数字と板位置は確認済み。接頭辞は推定。'));
    if(board.connection)root.append(element('div','接続：'+board.connection));
    if(board.destination)root.append(element('div','行先：'+board.destination));
    root.append(element('div','標識の位置（推定）'));
    const details=element('details');
    details.append(element('summary','位置と判読の根拠'),
      element('div',board.observed?board.observed+'の保存画像で判読':'保存画像で照合'),
      element('div',board.views+'視点・'+(board.views>2?'最大':'')+'交会角 '+board.intersectionAngle.toFixed(2)+'°'),
      element('div',board.point.map(n=>n.toFixed(7)).join(', ')),
      element('div','OpenStreetMap way '+board.way));
    if(board.evidenceNote)details.append(element('div',board.evidenceNote));
    root.append(details);
    return root;
  }
  const markers=new Map(boards.map(board=>{
    const icon=element('div',null,'kp-ramp-kp-icon');
    const label=element('span',board.label,'detail-label kp-ramp-kp-label');
    if(board.prefixEstimated)label.dataset.prefixEstimated='';
    icon.append(element('i',null,'kp-ramp-kp-leader'),label);
    const marker=L.marker(board.point,{
      pane:'facilityPane',keyboard:true,bubblingMouseEvents:false,zIndexOffset:250,
      title:facility+' ランプKP '+readLabel(board),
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
    for(const {marker,p} of visible){
      const icon=marker.getElement();
      if(!icon)continue;
      let score=Infinity,chosen;
      for(const [dx,dy] of candidates){
        const x=Math.max(halfWidth+3,Math.min(size.x-halfWidth-3,p.x+dx));
        const y=Math.max(halfHeight+3,Math.min(size.y-halfHeight-3,p.y+dy));
        const area=rect(x,y,halfWidth,halfHeight);
        const hits=occupied.reduce((n,r)=>n+Number(collides(area,r)),0);
        const rank=hits*1000+Math.hypot(x-p.x-dx,y-p.y-dy);
        if(rank<score){score=rank;chosen={x,y,area};}
        if(rank===0)break;
      }
      // In particularly dense views, try the edges of occupied boxes as
      // well. This finds free space without needing to move a board's pin.
      if(score>=1000){
        const xs=[halfWidth+3,size.x-halfWidth-3,p.x],ys=[halfHeight+3,size.y-halfHeight-3,p.y];
        for(const r of occupied){
          xs.push(r.left-halfWidth-4,r.right+halfWidth+4);
          ys.push(r.top-halfHeight-4,r.bottom+halfHeight+4);
        }
        let distance=Infinity;
        for(const x of new Set(xs)){
          if(x<halfWidth+3||x>size.x-halfWidth-3)continue;
          for(const y of new Set(ys)){
            if(y<halfHeight+3||y>size.y-halfHeight-3)continue;
            const k=(x-p.x)**2+(y-p.y)**2;
            if(k>=distance)continue;
            const area=rect(x,y,halfWidth,halfHeight);
            if(occupied.some(r=>collides(area,r)))continue;
            chosen={x,y,area};distance=k;
          }
        }
      }
      const {x,y,area}=chosen;
      const hasRoom=!occupied.some(r=>collides(area,r));
      icon.classList.toggle('kp-ramp-kp-pin-only',!hasRoom);
      if(!hasRoom)continue;
      occupied.push(area);
      const dx=Math.max(area.left,Math.min(area.right,p.x))-p.x;
      const dy=Math.max(area.top,Math.min(area.bottom,p.y))-p.y;
      for(const [key,value] of Object.entries({
        x:(x-p.x)+'px',y:(y-p.y)+'px',length:Math.hypot(dx,dy)+'px',angle:Math.atan2(dy,dx)+'rad'
      }))icon.style.setProperty('--ramp-'+key,value);
    }
  }
  function sync(){
    const size=map.getSize(),closeEnough=map.getZoom()>=minZoom,visible=[];
    for(const entry of markers.values()){
      const {board,marker}=entry;
      const p=closeEnough&&map.latLngToContainerPoint(board.point);
      if(p&&p.x>=0&&p.x<=size.x&&p.y>=0&&p.y<=size.y){
        if(!map.hasLayer(marker))marker.addTo(map);
        visible.push({...entry,p});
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
    for(const series of orderedSeries){
      const members=ramps.get(series).slice().sort((a,b)=>boardNumber(a)-boardNumber(b));
      const title=seriesTitles[series]||series+'｜'+members[0].destination;
      const group=element('section',null,'kp-ramp-kp-group');
      group.setAttribute('aria-label',title);
      group.dataset.rampSeries=series;
      group.append(element('div',title,'kp-ramp-kp-group-title'));
      const buttons=element('div',null,'kp-ramp-kp-buttons');
      for(const board of members){
        const button=element('button',board.label,'kp-ramp-kp-action');
        button.type='button';button.dataset.kpRampAction=board.label;
        if(board.prefixEstimated)button.dataset.prefixEstimated='';
        button.setAttribute('aria-label','ランプKP '+readLabel(board)+' を地図で見る');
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
