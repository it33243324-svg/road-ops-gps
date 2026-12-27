(function(root){
  const km=(a,b)=>{const rad=n=>n*Math.PI/180;const h=Math.sin(rad(b[0]-a[0])/2)**2+Math.cos(rad(a[0]))*Math.cos(rad(b[0]))*Math.sin(rad(b[1]-a[1])/2)**2;return 12742*Math.asin(Math.min(1,Math.sqrt(h)));};
  function projectKp(marks,point,limitKm=Infinity){
    let best=null;const cos=Math.cos(point[0]*Math.PI/180);
    // Facilities farther than 2 km are never shown. A projected foot lies
    // between the segment's endpoints on each axis. Reject only segments
    // wholly outside the spherical search box, not crossings of that box.
    const radius=limitKm/6371,latSpan=radius*180/Math.PI+1e-9;
    const south=point[0]-latSpan,north=point[0]+latSpan;
    const lngSpan=south<=-90||north>=90?Infinity:Math.asin(Math.min(1,Math.sin(radius)/cos))*180/Math.PI+1e-9;
    const wrap=Math.abs(point[1])+lngSpan>=180;
    const west=wrap?-Infinity:point[1]-lngSpan,east=wrap?Infinity:point[1]+lngSpan;
    for(let i=1;i<marks.length;i++){
      const a=marks[i-1],b=marks[i];if(Math.abs(b[0]-a[0])>1)continue;
      if((a[1]<south&&b[1]<south)||(a[1]>north&&b[1]>north)||
         (a[2]<west&&b[2]<west)||(a[2]>east&&b[2]>east))continue;
      const ax=(a[2]-point[1])*cos,ay=a[1]-point[0],dx=(b[2]-a[2])*cos,dy=b[1]-a[1],den=dx*dx+dy*dy;
      const t=den?Math.max(0,Math.min(1,-(ax*dx+ay*dy)/den)):0;
      const d=km(point,[a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]);
      if(!best||d<best.distance)best={kp:a[0]+(b[0]-a[0])*t,distance:d};
    }return best&&best.distance<=limitKm?best:null;
  }
  const routeCache=new WeakMap();
  function facilityProjections(route){
    const previous=routeCache.get(route);
    if(previous&&previous.sourceMarks===route.marks&&previous.sourceFacilities===route.facilities)return previous.entries;
    const marks=(route.marks||[]).slice().sort((a,b)=>a[0]-b[0]);
    const entries=(route.facilities||[]).map(f=>({facility:f,projection:projectKp(marks,[f.lat,f.lng],2)})).filter(x=>x.projection);
    routeCache.set(route,{sourceMarks:route.marks,sourceFacilities:route.facilities,entries});
    return entries;
  }
  function next(route,currentKp,direction){
    if(!route||!Number.isFinite(currentKp)||!['上り','下り'].includes(direction))return [];
    const sign=direction==='下り'?1:-1;
    const candidates=facilityProjections(route)
      .map(x=>({...x,distance:(x.projection.kp-currentKp)*sign})).filter(x=>x.distance>.15).sort((a,b)=>a.distance-b.distance);
    const results=[];
    for(const group of [['IC','SIC'],['PA','SA']]){
      const match=candidates.find(x=>group.includes(x.facility.type)||(group.includes('PA')&&/PA|SA/.test(x.facility.name)));
      if(match){const kind=group.includes('PA')?'PA・SA':'IC';const existing=results.find(x=>x.facility===match.facility);if(existing)existing.kinds.push(kind);else results.push({...match,kinds:[kind]});}
    }return results;
  }
  root.KPMAPNextFacilities={projectKp,next,facilityProjections};
  if(typeof module!=='undefined'&&module.exports)module.exports=root.KPMAPNextFacilities;
  if(typeof document==='undefined')return;
  const panel=document.createElement('aside');panel.className='next-facilities';panel.setAttribute('aria-label','進行方向の次のIC・PA');panel.innerHTML='<strong>次のIC・PA</strong><span>現在地・進行方向を確認すると表示</span>';
  document.querySelector('.mapactions').appendChild(panel);
  let panelSignature=null;
  window.addEventListener('kpmap-road-location',event=>{
    const d=event.detail;
    const signature=JSON.stringify([d.routeKey,d.kp,d.direction,d.roadDistance>.5]);
    if(signature===panelSignature)return;panelSignature=signature;
    panel.replaceChildren();const title=document.createElement('strong');title.textContent='次のIC・PA';panel.appendChild(title);
    const text=document.createElement('span');panel.appendChild(text);
    if(d.roadDistance>.5){text.textContent='高速道路上で表示します';return;}
    if(!['上り','下り'].includes(d.direction)){text.textContent=d.direction==='判定中'?'進行方向を判定中…':'進行方向の取得待ち';return;}
    const list=next(D[d.routeKey],d.kp,d.direction);
    text.textContent=D[d.routeKey].name+' '+d.direction;
    for(const x of list){const item=document.createElement('span');item.className='next-facility-item';item.textContent=x.kinds.join(' / ')+'：'+x.facility.name+'  約'+x.distance.toFixed(1)+'km';item.title='現在地KPと施設付近の推定KPとの差。参考距離です。';panel.appendChild(item);}
    if(!list.length)text.textContent+=' ・ 前方の施設データなし';
  });
  window.addEventListener('kpmap-location-error',()=>{panelSignature=null;panel.innerHTML='<strong>次のIC・PA</strong><span>現在地・進行方向の取得待ち</span>';});
})(typeof window!=='undefined'?window:globalThis);
