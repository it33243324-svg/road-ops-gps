// Keep the selected 5px white dots at omitted label anchors. At the supplied
// reference scale and wider, thin original points without moving coordinates.
(() => {
  const THIN_ZOOM=13.2,MIN_DOT_ZOOM=15;
  const kpInterval=z=>z>=12?.5:z>=11?1:z>=10?2:5;
  const minimumGap=z=>12+Math.max(0,12-z)*2;
  function spacingIndex(gap){
    const cells=new Map(),square=gap*gap;
    return {accept(point){
      const x=Math.floor(point.x/gap),y=Math.floor(point.y/gap);
      for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(const other of cells.get((x+dx)+':'+(y+dy))||[])
        if((point.x-other.x)**2+(point.y-other.y)**2<square)return false;
      const key=x+':'+y;if(!cells.has(key))cells.set(key,[]);cells.get(key).push(point);return true;
    }};
  }
  if(typeof module!=='undefined'&&module.exports){module.exports={THIN_ZOOM,MIN_DOT_ZOOM,kpInterval,minimumGap,spacingIndex};return;}
  map.createPane('omittedLabelDotPane');
  const pane=map.getPane('omittedLabelDotPane');pane.style.zIndex='430';pane.style.pointerEvents='none';
  // Keep the visible dot at 5px while giving taps a slightly wider hit area.
  const renderer=L.canvas({pane:'omittedLabelDotPane',padding:.3,tolerance:6}),layer=L.layerGroup().addTo(map),dots=new Map();
  const routes=Object.entries(D),plans=new Map();
  const features=routes.flatMap(([key])=>{
    const seen=new Map();
    return(window.KPMAP_TRAFFIC_LANDMARKS?.routes?.[key]||[])
      .filter(item=>['tunnel','bridge'].includes(item.type)).filter(item=>{
        const name=item.name.split(';').at(-1),points=seen.get(name)||[];
        if(points.some(point=>map.distance(point,item.point)<600))return false;
        points.push(item.point);seen.set(name,points);return true;
      }).map(item=>({...item,key}));
  });
  const pointKey=(lat,lng)=>lat+':'+lng;
  function planFor(zoom){
    if(zoom>THIN_ZOOM+1e-8)return null;
    if(plans.has(zoom))return plans.get(zoom);
    const plan={kp:new Set(),details:new Set()},index=spacingIndex(minimumGap(zoom)),interval=kpInterval(zoom);
    // A world-pixel grid and a complete-route traversal make the retained
    // anchors independent of panning, viewport size, and map bearing.
    for(const feature of features)if(index.accept(map.project(feature.point,zoom)))plan.details.add(feature);
    for(const [,route]of routes)for(const mark of route.marks)
      if(showK(mark[0],interval)&&index.accept(map.project([mark[1],mark[2]],zoom)))plan.kp.add(mark);
    plans.set(zoom,plan);if(plans.size>4)plans.delete(plans.keys().next().value);
    return plan;
  }
  let frame=0,moving=false,zooming=false,state=null;
  function selectDot(event){
    // Canvas hit areas can overlap. Choose the nearest visible KP anchor,
    // rather than whichever neighbouring marker Leaflet painted last.
    // Leaflet reports a tiny circle's centre as containerPoint; recover the
    // actual pointer position so an overlapping neighbour cannot steal a tap.
    const point=event.originalEvent?map.mouseEventToContainerPoint(event.originalEvent):event.containerPoint||map.latLngToContainerPoint(event.latlng);
    let nearest=null,best=10;
    for(const marker of dots.values()){
      if(marker.options.kpmapDotKind!=='kp')continue;
      const distance=point.distanceTo(map.latLngToContainerPoint(marker.getLatLng()));
      if(distance<best){best=distance;nearest=marker;}
    }
    if(!nearest)return;
    window.dispatchEvent(new CustomEvent('kpmap-browse-map'));
    const mark=nearest.options.kpmapDotMark;
    pickKp(mark[1],mark[2],mark[0],null,nearest.options.kpmapDotSource);
    schedule();
  }
  function draw(){
    const zoom=map.getZoom();
    if(zoom<MIN_DOT_ZOOM-1e-8){
      layer.clearLayers();dots.clear();
      state={zoom,diameter:5,hidden:true,thinned:false,kpCount:0,detailCount:0,candidates:0,minimumGap:0};
      return;
    }
    const plan=planFor(zoom),bounds=map.getBounds().pad(.2),wanted=new Set();
    const shown=new Set([...kpMarkers.values()].map(marker=>{const p=marker.getLatLng();return pointKey(p.lat,p.lng);}));
    let kpCount=0,detailCount=0,candidates=0;
    function add(point,key,kind,id,mark){
      wanted.add(id);if(dots.has(id))return;
      const marker=L.circleMarker(point,{pane:'omittedLabelDotPane',renderer,radius:2.5,weight:1,
        color:'#596b7b',fillColor:'#ffffff',fillOpacity:1,opacity:1,interactive:kind==='kp',bubblingMouseEvents:false,
        kpmapDotKind:kind,kpmapDotSource:key,kpmapDotMark:mark}).addTo(layer);
      if(kind==='kp'){
        marker.on('click',selectDot);
        pane.querySelector('canvas').style.pointerEvents='auto';
      }
      dots.set(id,marker);
    }
    // Details have priority in the thinning plan; labels themselves retain
    // their existing zoom threshold and collision-offset behavior.
    if(zoom<14)for(const feature of features){
      if(!bounds.contains(feature.point))continue;candidates++;
      if(plan&&!plan.details.has(feature))continue;
      add(feature.point,feature.key,'detail','detail:'+feature.key+':'+pointKey(...feature.point));detailCount++;
    }
    for(const [key,route]of routes)for(const mark of route.marks){
      if(!bounds.contains([mark[1],mark[2]])||shown.has(pointKey(mark[1],mark[2])))continue;candidates++;
      if(plan&&!plan.kp.has(mark))continue;
      add([mark[1],mark[2]],key,'kp','kp:'+key+':'+mark[0],mark);kpCount++;
    }
    for(const [id,marker]of dots)if(!wanted.has(id)){layer.removeLayer(marker);dots.delete(id);}
    state={zoom,diameter:5,hidden:false,thinned:!!plan,kpCount,detailCount,candidates,minimumGap:plan?minimumGap(zoom):0};
  }
  function schedule(){if(frame||moving||zooming)return;frame=requestAnimationFrame(()=>{frame=0;if(!moving&&!zooming)draw();});}
  function cancel(){if(frame){cancelAnimationFrame(frame);frame=0;}}
  map.on('movestart',()=>{moving=true;cancel();});
  map.on('zoomstart',()=>{zooming=true;cancel();});
  map.on('moveend',()=>{moving=false;schedule();});
  map.on('zoomend',()=>{zooming=false;moving=false;schedule();});
  map.on('resize rotate',schedule);
  const observer=new MutationObserver(schedule);
  for(const name of ['kpPane','selectedKpPane']){
    const p=map.getPane(name);if(p)observer.observe(p,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
  }
  map.on('unload',()=>{observer.disconnect();cancel();plans.clear();dots.clear();});
  window.KPMAPOmittedLabelDots={getState:()=>state&&({...state})};
  schedule();
})();
