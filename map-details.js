(() => {
  const keys=['sanyo','chugoku','hiroshima','hiroshima_iwakuni'];
  const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const layer=L.layerGroup().addTo(map);
  const markers=new Map();
  map.createPane('detailLabelPane');
  const pane=map.getPane('detailLabelPane');pane.style.zIndex='590';pane.style.pointerEvents='none';
  map.getPane('markerPane').parentElement.appendChild(pane);
  const items=keys.flatMap(key=>{
    const seen=new Map();
    return (window.KPMAP_TRAFFIC_LANDMARKS?.routes?.[key]||[]).filter(x=>['tunnel','bridge'].includes(x.type)).filter(x=>{
      const name=x.name.split(';').at(-1),points=seen.get(name)||[];if(points.some(p=>map.distance(p,x.point)<600))return false;points.push(x.point);seen.set(name,points);return true;
    }).map(x=>({...x,key,name:x.name.split(';').at(-1)}));
  });
  // Use local road tangent, rather than the overall bend of a long tunnel.
  const tangentPairs = new WeakMap();
  function tangent(x){
    let pair = tangentPairs.get(x);
    if (pair === undefined) {
    const paths=x.variants?.map(v=>v.path).filter(p=>p?.length>1)||[];
    if(x.path?.length>1)paths.push(x.path);if(!paths.length)paths.push(...(D[x.key]?.segs||[]));
    let best=Infinity;pair=null;
    for(const path of paths)for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i],cx=Math.cos(x.point[0]*Math.PI/180);
      const dx=(b[1]-a[1])*cx,dy=b[0]-a[0],px=(x.point[1]-a[1])*cx,py=x.point[0]-a[0];
      const t=Math.max(0,Math.min(1,(px*dx+py*dy)/(dx*dx+dy*dy||1)));
      const distance=(px-t*dx)**2+(py-t*dy)**2;
      if(distance<best&&dx*dx+dy*dy>1e-14){best=distance;pair=[a,b];}
    }
    tangentPairs.set(x,pair);
    }
    if(!pair)return 0;
    const a=map.latLngToContainerPoint(pair[0]),b=map.latLngToContainerPoint(pair[1]);
    let angle=Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI;
    while(angle>90)angle-=180;while(angle<-90)angle+=180;return angle;
  }
  const intersects=(a,b)=>a.left<b.right+5&&a.right>b.left-5&&a.top<b.bottom+5&&a.bottom>b.top-5;
  function collisionIndex(rectangles){
    const cells=new Map(),rows=[],size=96;
    function eachCell(rect,padding,visit){
      for(let x=Math.floor((rect.left-padding)/size);x<=Math.floor((rect.right+padding)/size);x++)
        for(let y=Math.floor((rect.top-padding)/size);y<=Math.floor((rect.bottom+padding)/size);y++)visit(x+':'+y);
    }
    function add(rect){
      const id=rows.length;rows.push(rect);
      eachCell(rect,0,key=>{if(!cells.has(key))cells.set(key,[]);cells.get(key).push(id);});
    }
    function count(rect){
      // A scan is cheaper for sparse views. Dense views inspect only local
      // cells, retaining the original five-pixel collision rule exactly.
      if(rows.length<32)return rows.reduce((n,row)=>n+Number(intersects(rect,row)),0);
      const ids=new Set();eachCell(rect,5,key=>{for(const id of cells.get(key)||[])ids.add(id);});
      let hits=0;for(const id of ids)if(intersects(rect,rows[id]))hits++;return hits;
    }
    rectangles.forEach(add);return {add,count};
  }
  const offsets=[[0,5],[0,-5],[6,8],[-6,8],[6,-8],[-6,-8],[12,10],[-12,10],[12,-10],[-12,-10],[0,18],[0,-18],[18,14],[-18,14],[18,-14],[-18,-14],[0,20],[0,-20]]
    .map(([along,side])=>[along,side,(Math.abs(along)+Math.abs(side)*.7)*.1]);
  const minCost=Math.min(...offsets.map(offset=>offset[2]));
  function draw(){
    if(map.getZoom()<14){if(markers.size){layer.clearLayers();markers.clear();}return;}
    const wanted=new Set(),pending=[];
    const bounds=map.getBounds().pad(.3);
    // Finish marker creation and label rotation before measuring any boxes.
    // Alternating style writes and reads forces a layout for each label.
    for(const x of items){if(!bounds.contains(x.point))continue;
      wanted.add(x);
      const angle=tangent(x),vertical=Math.abs(angle)>=60,rotation=vertical?angle-(angle>0?90:-90):angle;
      let entry=markers.get(x);
      if(!entry){
        const text=x.type==='tunnel'?x.name.replace(/トンネル$/,'TN'):x.name;
        const marker=L.marker(x.point,{pane:'detailLabelPane',interactive:true,keyboard:true,bubblingMouseEvents:false,icon:L.divIcon({className:'detail-label-marker',iconSize:[0,0],iconAnchor:[0,0],html:'<span class="detail-label'+(vertical?' detail-vertical':'')+'" style="--detail-angle:'+rotation+'deg" title="'+escape(x.name)+'">'+escape(text)+'</span>'})}).addTo(layer).bindPopup(()=>window.KPMAPFacilityDetails?.content(x.key,x)||x.name,{autoPan:false});
        entry={marker,rotation,vertical,point:x.point};markers.set(x,entry);
      }
      const marker=entry.marker;
      const span=marker.getElement()?.querySelector('.detail-label');if(!span)continue;
      if(entry.rotation!==rotation){span.style.setProperty('--detail-angle',rotation+'deg');entry.rotation=rotation;}
      if(entry.vertical!==vertical){span.classList.toggle('detail-vertical',vertical);entry.vertical=vertical;}
      pending.push({x,entry,angle,span});
    }
    for(const [item,entry]of markers)if(!wanted.has(item)){layer.removeLayer(entry.marker);markers.delete(item);}
    if(!pending.length)return;
    const root=map.getContainer().getBoundingClientRect();
    const occupied=Array.from(map.getContainer().querySelectorAll('.kplabel,.fname,.traffic-event-marker,.traffic-interval-marker,.leaflet-control,.location-panel')).map(e=>e.getBoundingClientRect()).filter(r=>r.width&&r.height);
    const collisions=collisionIndex(occupied),moves=[];
    for(const {x,entry,angle,span} of pending){
      const p=map.latLngToContainerPoint(x.point),rad=angle*Math.PI/180,tx=Math.cos(rad),ty=Math.sin(rad),nx=-ty,ny=tx;
      const measured=span.getBoundingClientRect(),anchor=map.latLngToContainerPoint(entry.point);
      // Measure the reused label once, then translate its rectangle back to
      // the road anchor. This preserves the original offset search exactly.
      const ox=p.x-anchor.x,oy=p.y-anchor.y;
      const initial={left:measured.left+ox,right:measured.right+ox,top:measured.top+oy,
        bottom:measured.bottom+oy,width:measured.width,height:measured.height};
      let chosen=null,chosenRect=null,score=Infinity;
      for(const [along,side,penalty] of offsets){
        // Both collision and clipping costs are nonnegative. Keep the first
        // candidate at equal cost, just as in the exhaustive search.
        if(penalty>=score)continue;
        const dx=tx*along+nx*side,dy=ty*along+ny*side;
        const r={left:initial.left+dx,right:initial.right+dx,top:initial.top+dy,bottom:initial.bottom+dy,width:initial.width,height:initial.height};
        const clipped=r.width&&(r.left<root.left||r.right>root.right||r.top<root.top||r.bottom>root.bottom)?2:0;
        if(clipped*100+penalty>=score)continue;
        const cost=collisions.count(r)*.4+clipped*100+penalty;
        if(cost<score){score=cost;chosen=L.point(p.x+dx,p.y+dy);chosenRect=r;}
        if(score===minCost)break;
      }
      if(chosen&&(chosen.x!==anchor.x||chosen.y!==anchor.y)){
        moves.push({entry,chosen});
      }
      const rect=chosenRect||initial;if(rect.width&&rect.height)collisions.add(rect);
    }
    for(const {entry,chosen} of moves){
      entry.point=map.containerPointToLatLng(chosen);entry.marker.setLatLng(entry.point);
    }
  }
  let frame=0,moving=false,disposed=false;
  function schedule(){if(frame||moving||disposed)return;frame=requestAnimationFrame(()=>{frame=0;if(!moving&&!disposed)draw()});}
  map.on('movestart',()=>{moving=true;if(frame){cancelAnimationFrame(frame);frame=0;}});
  map.on('moveend zoomend rotate',event=>{if(event?.type!=='rotate')moving=false;schedule();});
  const observer=new MutationObserver(schedule);
  // Traffic updates and KP selection can change overlap without moving the map.
  for(const name of ['kpPane','selectedKpPane','trafficPriority0','trafficPriority1','trafficPriority2','trafficPriority3','trafficPriority4','trafficPriority5']){
    const p=map.getPane(name);if(p)observer.observe(p,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
  }
  map.on('unload',()=>{disposed=true;observer.disconnect();if(frame)cancelAnimationFrame(frame);frame=0;markers.clear();});
  map.on('trafficrendered',schedule);draw();
})();
