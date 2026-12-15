(()=>{
  const records=window.KPMAPTunnelRanges||[];if(!records.length)return;
  const name='tunnelRangePane';map.createPane(name);const pane=map.getPane(name),basePane=map.getPane('overlayPane');
  pane.style.zIndex=getComputedStyle(basePane).zIndex||'400';pane.style.pointerEvents='none';
  // Composite once so overlapping fill, hatch and highlight share one translucency.
  pane.style.opacity='.86';
  // Base/selected roads first; traffic changes and regulation plans stay above TNs.
  basePane.parentNode.insertBefore(pane,basePane.nextSibling);
  map.createPane('tunnelRangeHitPane');const hitPane=map.getPane('tunnelRangeHitPane');hitPane.style.zIndex='420';hitPane.style.pointerEvents='none';
  const hitRenderer=L.svg({pane:'tunnelRangeHitPane',padding:.5}),hits=new Map();
  const renderer=L.svg({pane:name,padding:.5}),layer=L.layerGroup().addTo(map),selection=L.layerGroup().addTo(map),visible=new Map();
  const hatchPitch=8;
  const darkHold=300,brightHold=480,fadeDuration=240;
  const flashDuration=darkHold+brightHold+2*fadeDuration;
  let frame=0,disposed=false,selected=null,selectedPopup=null,paintedSelection=null,onScreen=true;
  let selectedLines=null,effects=[];
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)');
  function clearEffects(){for(const effect of effects)effect.cancel();effects=[];}
  function canAnimate(){return !disposed&&!document.hidden&&onScreen&&!reduced?.matches&&selected&&map.getBounds().intersects(L.latLngBounds(selected.path));}
  function syncMotion(){
    if(!canAnimate()){clearEffects();return;}
    if(selectedLines&&!effects.length)playSelection();
  }
  function playSelection(){
    const [halo,light,,core]=selectedLines.map(line=>line.getElement());
    if(!core.animate)return;
    // Split the dark hold evenly across the loop boundary.
    const halfDark=darkHold/2;
    const keys=[
      {offset:0,brightness:0},
      {offset:halfDark/flashDuration,brightness:0,easing:'ease-in-out'},
      {offset:(halfDark+fadeDuration)/flashDuration,brightness:1},
      {offset:(halfDark+fadeDuration+brightHold)/flashDuration,brightness:1,easing:'ease-in-out'},
      {offset:1-halfDark/flashDuration,brightness:0},
      {offset:1,brightness:0}
    ];
    const options={duration:flashDuration,iterations:Infinity};
    effects=[
      halo.animate(keys.map(({brightness,...timing})=>({...timing,opacity:brightness*.22})),options),
      light.animate(keys.map(({brightness,...timing})=>({...timing,opacity:brightness*.44})),options),
      core.animate(keys.map(({brightness,...timing})=>{
        const level=Math.round(brightness*30);
        return{...timing,stroke:'rgb('+(217+level)+', '+(237+Math.round(level*.6))+', '+(242+Math.round(level*.43))+')'};
      }),options)
    ];
  }
  const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{onScreen=entries.some(entry=>entry.isIntersecting);syncMotion();}):null;
  observer?.observe(map.getContainer());document.addEventListener('visibilitychange',syncMotion);reduced?.addEventListener?.('change',syncMotion);
  const cleanName=value=>String(value||'').split(';').at(-1).trim();
  const groups=new Map();
  for(const record of records){const id=record.roadKey+':'+cleanName(record.name);if(!groups.has(id))groups.set(id,[]);groups.get(id).push(record);}
  function matching(root){
    if(root?.dataset.facilityType!=='tunnel')return null;
    const choices=groups.get(root.dataset.roadKey+':'+root.dataset.facilityName)||[],point=[Number(root.dataset.facilityLat),Number(root.dataset.facilityLng)];
    return choices.reduce((best,item)=>!best||map.distance(point,L.latLngBounds(item.path).getCenter())<map.distance(point,L.latLngBounds(best.path).getCenter())?item:best,null);
  }
  function highlight(){
    if(paintedSelection!==selected){
      clearEffects();selectedLines=null;
      selection.clearLayers();paintedSelection=selected;
      if(selected){
        const options={renderer,pane:name,interactive:false,lineCap:'butt',lineJoin:'round',opacity:1};
        const body=width(selected.roadKey);
        selectedLines=[
          L.polyline(selected.path,{...options,color:'#f3ffff',weight:body+10,className:'kp-tn-selected-halo'}).addTo(selection),
          L.polyline(selected.path,{...options,color:'#c4f7ff',weight:body+8,className:'kp-tn-selected-light'}).addTo(selection),
          L.polyline(selected.path,{...options,color:'#6896a2',weight:body+2,className:'kp-tn-selection'}).addTo(selection),
          L.polyline(selected.path,{...options,color:'#d9edf2',weight:body,className:'kp-tn-selected-fill'}).addTo(selection),
          L.polyline(selected.path,{...options,color:'#9eb1c1',weight:1,className:'kp-tn-selected-hatch'}).addTo(selection)
        ];
        for(const line of selectedLines.slice(0,2))line.getElement().style.opacity='0';
        for(const point of [selected.path[0],selected.path.at(-1)])L.circleMarker(point,{...options,color:'#9aa5ac',weight:2,radius:5,fillColor:'#fff',fillOpacity:1,className:'kp-tn-portal'}).addTo(selection);
      }
    }
    if(selected){
      const bodyWidth=width(selected.roadKey),hatching=window.KPMAPTunnelHatching;
      const road=hatching.prepare(selected.path.map(point=>map.latLngToLayerPoint(point)));
      const sizes=[bodyWidth+10,bodyWidth+8,bodyWidth+2,bodyWidth,1];
      for(let i=0;i<sizes.length;i++)if(selectedLines[i].options.weight!==sizes[i])selectedLines[i].setStyle({weight:sizes[i]});
      selectedLines[4].getElement().setAttribute('d',hatching.path(road,bodyWidth,hatchPitch));
    }
    // Newly visible normal TN paths must stay behind the selected range.
    for(const line of selection.getLayers())line.bringToFront();
    syncMotion();
  }
  function popupOpened(event){
    const root=event.popup.getElement()?.querySelector('.kp-facility-detail');
    selected=matching(root);selectedPopup=selected?event.popup:null;
    if(selected&&!event.popup.options.preserveZoom){const bounds=L.latLngBounds(selected.path);if(!map.getBounds().pad(-.12).contains(bounds))map.fitBounds(bounds,{padding:[65,75],maxZoom:Math.min(17,map.getZoom()),animate:false});}
    highlight();
  }
  function popupClosed(event){if(event.popup===selectedPopup){selected=null;selectedPopup=null;highlight();}}
  function choose(record,event){
    if(event.originalEvent)L.DomEvent.stopPropagation(event.originalEvent);
    const item=(window.KPMAP_TRAFFIC_LANDMARKS?.routes?.[record.roadKey]||[]).filter(item=>item.type==='tunnel'&&cleanName(item.name)===cleanName(record.name)).sort((a,b)=>map.distance(a.point,L.latLngBounds(record.path).getCenter())-map.distance(b.point,L.latLngBounds(record.path).getCenter()))[0];
    if(!item)return;
    const popup=L.popup({autoPan:false}).setLatLng(event.latlng||record.path[Math.floor(record.path.length/2)]).setContent(window.KPMAPFacilityDetails.content(record.roadKey,item));popup.openOn(map);
  }
  function width(key){const z=map.getZoom();return (key===r.value?14:11)+(z>=16?3:z>=14?1.5:0);}
  function hitWidth(key){return Math.max(width(key)+14,map.getSize().x<=700?36:28);}
  function draw(){
    frame=0;if(disposed)return;const bounds=map.getBounds().pad(.3),wanted=new Set();
    for(const record of records){
      if(!bounds.intersects([[record.bounds[0],record.bounds[1]],[record.bounds[2],record.bounds[3]]]))continue;
      wanted.add(record);let lines=visible.get(record);const weight=width(record.roadKey);
      if(!lines){
        const options={renderer,pane:name,interactive:false,lineCap:'butt',lineJoin:'round',opacity:1};
        lines=[L.polyline(record.path,{...options,color:'#7e94a5',weight:weight+2,className:'kp-tn-edge'}).addTo(layer),L.polyline(record.path,{...options,color:'#d8e1e7',weight,className:'kp-tn-fill'}).addTo(layer),L.polyline(record.path,{...options,color:'#9eb1c1',weight:1,className:'kp-tn-hatch'}).addTo(layer)];
        // Input stays wider than the visible range, below traffic and labels.
        const hit=L.polyline(record.path,{renderer:hitRenderer,pane:'tunnelRangeHitPane',interactive:true,bubblingMouseEvents:false,color:'#fff',opacity:0,weight:hitWidth(record.roadKey),lineCap:'round',lineJoin:'round',className:'kp-tn-hit'}).addTo(layer);
        const target=hit.getElement();target.style.pointerEvents='stroke';target.style.cursor='default';target.setAttribute('tabindex','0');target.setAttribute('role','button');target.setAttribute('aria-label',record.name.replace(/トンネル$/,'TN')+'の区間を選択');target.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();event.stopPropagation();choose(record,{originalEvent:event});}});
        hit.on('click',event=>choose(record,event));hits.set(record,hit);
        visible.set(record,lines);
      }else for(let i=0;i<2;i++)if(lines[i].options.weight!==weight+(i===0?2:0))lines[i].setStyle({weight:weight+(i===0?2:0)});
      const road=window.KPMAPTunnelHatching.prepare(record.path.map(point=>map.latLngToLayerPoint(point)));
      lines[2].getElement().setAttribute('d',window.KPMAPTunnelHatching.path(road,weight,hatchPitch));
      const hit=hits.get(record);if(hit.options.weight!==hitWidth(record.roadKey))hit.setStyle({weight:hitWidth(record.roadKey)});
    }
    for(const [record,lines]of visible)if(!wanted.has(record)){lines.forEach(line=>layer.removeLayer(line));layer.removeLayer(hits.get(record));hits.delete(record);visible.delete(record);}
    highlight();
  }
  function schedule(){if(!frame&&!disposed)frame=requestAnimationFrame(draw);}
  map.on('moveend zoomend resize',schedule);map.on('popupopen',popupOpened);map.on('popupclose',popupClosed);r.addEventListener('change',schedule);
  map.on('unload',()=>{disposed=true;if(frame)cancelAnimationFrame(frame);map.off('moveend zoomend resize',schedule);map.off('popupopen',popupOpened);map.off('popupclose',popupClosed);r.removeEventListener('change',schedule);visible.clear();hits.clear();selection.clearLayers();selected=null;paintedSelection=null;syncMotion();observer?.disconnect();document.removeEventListener('visibilitychange',syncMotion);reduced?.removeEventListener?.('change',syncMotion);hitRenderer.remove();});
  draw();
})();
