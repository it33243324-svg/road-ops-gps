(()=>{
  const records=window.KPMAPTunnelRanges||[];if(!records.length)return;
  const name='tunnelRangePane';map.createPane(name);const pane=map.getPane(name),basePane=map.getPane('overlayPane');
  pane.style.zIndex=getComputedStyle(basePane).zIndex||'400';pane.style.pointerEvents='none';
  // Base/selected roads first; traffic changes and regulation plans stay above TNs.
  basePane.parentNode.insertBefore(pane,basePane.nextSibling);
  map.createPane('tunnelRangeHitPane');const hitPane=map.getPane('tunnelRangeHitPane');hitPane.style.zIndex='420';hitPane.style.pointerEvents='none';
  const hitRenderer=L.svg({pane:'tunnelRangeHitPane',padding:.5}),hits=new Map();
  const renderer=L.svg({pane:name,padding:.5}),layer=L.layerGroup().addTo(map),selection=L.layerGroup().addTo(map),visible=new Map();let frame=0,disposed=false,selected=null,selectedPopup=null,paintedSelection=null,selectionHatch=null,selectionGeometry='',onScreen=true;
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)');
  function syncMotion(){
    const svg=renderer._container;if(!svg)return;
    const pause=disposed||document.hidden||!onScreen||reduced?.matches||!selected||!visible.has(selected);
    if(pause)svg.pauseAnimations?.();else svg.unpauseAnimations?.();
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
      selectionHatch=null;selectionGeometry='';
      selection.clearLayers();paintedSelection=selected;
      if(selected){
        const options={renderer,pane:name,interactive:false,lineCap:'butt',lineJoin:'round',opacity:1};
        L.polyline(selected.path,{...options,color:'#9aa5ac',weight:selectedWidth()+2,className:'kp-tn-selection'}).addTo(selection);
        L.polyline(selected.path,{...options,color:'#e4e8ea',weight:selectedWidth(),className:'kp-tn-selected-fill'}).addTo(selection);
        selectionHatch=L.polyline(selected.path,{...options,color:'#89949b',weight:3,className:'kp-tn-selected-hatch'}).addTo(selection);
        for(const point of [selected.path[0],selected.path.at(-1)])L.circleMarker(point,{...options,color:'#9aa5ac',weight:2,radius:5,fillColor:'#fff',fillOpacity:1,className:'kp-tn-portal'}).addTo(selection);
      }
    }
    if(selected){
      const bodyWidth=selectedWidth(),road=window.KPMAPTunnelHatching.prepare(selected.path.map(point=>map.latLngToLayerPoint(point)));
      const geometry=window.KPMAPTunnelHatching.path(road,bodyWidth,21);
      const layers=selection.getLayers();layers[0].setStyle({weight:bodyWidth+2});layers[1].setStyle({weight:bodyWidth});
      const element=selectionHatch.getElement();element.setAttribute('d',geometry);
      if(selectionGeometry!==geometry){
        selectionGeometry=geometry;element.replaceChildren();
        const motion=document.createElementNS('http://www.w3.org/2000/svg','animate');
        motion.setAttribute('attributeName','d');motion.setAttribute('dur','3.2s');motion.setAttribute('repeatCount','indefinite');motion.setAttribute('calcMode','linear');
        motion.setAttribute('values',Array.from({length:17},(_,i)=>window.KPMAPTunnelHatching.path(road,bodyWidth,21,i*21/16)).join(';'));
        element.appendChild(motion);motion.beginElement?.();
      }
    }
    // Newly visible normal TN paths must stay behind the selected range.
    for(const line of selection.getLayers())line.bringToFront();
    syncMotion();
  }
  function popupOpened(event){
    const root=event.popup.getElement()?.querySelector('.kp-facility-detail');
    selected=matching(root);selectedPopup=selected?event.popup:null;highlight();
    if(selected){const bounds=L.latLngBounds(selected.path);if(!map.getBounds().pad(-.12).contains(bounds))map.fitBounds(bounds,{padding:[65,75],maxZoom:Math.min(17,map.getZoom()),animate:false});}
  }
  function popupClosed(event){if(event.popup===selectedPopup){selected=null;selectedPopup=null;highlight();}}
  function choose(record,event){
    if(event.originalEvent)L.DomEvent.stopPropagation(event.originalEvent);
    const item=(window.KPMAP_TRAFFIC_LANDMARKS?.routes?.[record.roadKey]||[]).filter(item=>item.type==='tunnel'&&cleanName(item.name)===cleanName(record.name)).sort((a,b)=>map.distance(a.point,L.latLngBounds(record.path).getCenter())-map.distance(b.point,L.latLngBounds(record.path).getCenter()))[0];
    if(!item)return;
    const popup=L.popup({autoPan:false}).setLatLng(event.latlng||record.path[Math.floor(record.path.length/2)]).setContent(window.KPMAPFacilityDetails.content(record.roadKey,item));popup.openOn(map);
  }
  function width(key){const z=map.getZoom();return (key===r.value?14:11)+(z>=16?3:z>=14?1.5:0);}
  function selectedWidth(){return width(selected.roadKey)+2;}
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
      lines[2].getElement().setAttribute('d',window.KPMAPTunnelHatching.path(road,weight,8));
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
