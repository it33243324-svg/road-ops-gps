(()=>{
  const types={tunnel:'TN',bridge:'橋',IC:'IC',JCT:'JCT',SA:'SA',PA:'PA',SIC:'スマートIC'};
  function content(key,item,{includeDiagram=true}={}){
    const route=D[key],point=item.point||[item.lat,item.lng],root=document.createElement('div');root.className='kp-facility-detail';
    root.dataset.facilityName=String(item.name).split(';').at(-1).trim();
    root.dataset.facilityType=item.type||'';root.dataset.roadKey=key;
    root.dataset.facilityLat=point[0];root.dataset.facilityLng=point[1];
    const row=(text,strong=false)=>{const e=document.createElement(strong?'strong':'div');e.textContent=text;root.appendChild(e);};
    row(String(item.name).split(';').at(-1).replace(/トンネル$/,'TN'),true);row((route?.name||'')+' '+(types[item.type]||item.type||'施設'));
    const project=p=>{const v=window.KPMAPNextFacilities?.projectKp(route?.marks||[],p);return v&&v.distance<=.75?v.kp.toFixed(1)+' KP':null;};
    const kp=project(point);if(kp)row('付近 '+kp);
    const paths=[];
    for(const variant of item.variants||[]){
      const direction={up:'上り',down:'下り'}[variant.direction]||'';
      if(variant.entry&&variant.exit){const a=project(variant.entry),b=project(variant.exit);if(a&&b)row(direction+' 入口 約'+a+' ／ 出口 約'+b);}
      if(variant.path?.length>1)paths.push({path:variant.path,direction});
    }
    if(item.path?.length>1)paths.push({path:item.path,direction:''});
    const publishedLength=Number(item.inspectionReference?.lengthM);
    if(!paths.length&&Number.isFinite(publishedLength)&&publishedLength>0)row('公表延長 '+publishedLength+'m');
    for(const v of paths){let metres=0;for(let i=1;i<v.path.length;i++)metres+=map.distance(v.path[i-1],v.path[i]);row((v.direction?v.direction+' ':'')+'参考延長 約'+Math.round(metres)+'m（地図形状）');}
    if(paths.length){const b=document.createElement('button');b.type='button';b.textContent='全体を見る';b.onclick=()=>map.fitBounds(paths.flatMap(v=>v.path),{padding:[35,35],maxZoom:17,animate:false});root.appendChild(b);}
    window.KPMAPRampKP?.appendFacility(root,key,item);
    if(includeDiagram)window.KPMAPJunctionMaps?.append(root,item);
    return root;
  }
  window.KPMAPFacilityDetails={content};
})();
