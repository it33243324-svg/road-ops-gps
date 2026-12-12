(()=>{
  const records=window.KPMAPTunnelRanges||[];if(!records.length)return;
  const name='tunnelRangePane';map.createPane(name);const pane=map.getPane(name),basePane=map.getPane('overlayPane');
  pane.style.zIndex=getComputedStyle(basePane).zIndex||'400';pane.style.pointerEvents='none';
  // Base/selected roads first; traffic changes and regulation plans stay above TNs.
  basePane.parentNode.insertBefore(pane,basePane.nextSibling);
  map.createPane('tunnelRangeHitPane');const hitPane=map.getPane('tunnelRangeHitPane');hitPane.style.zIndex='420';hitPane.style.pointerEvents='none';
  const hitRenderer=L.svg({pane:'tunnelRangeHitPane',padding:.5}),hits=new Map();
  const renderer=L.svg({pane:name,padding:.5}),layer=L.layerGroup().addTo(map),selection=L.layerGroup().addTo(map),visible=new Map();let frame=0,disposed=false,selected=null,selectedPopup=null,paintedSelection=null,onScreen=true;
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
      selection.clearLayers();paintedSelection=selected;
      if(selected){
        const options={renderer,pane:name,interactive:false,lineCap:'butt',lineJoin:'round',opacity:1};
        L.polyline(selected.path,{...options,color:'#9aa5ac',weight:26,className:'kp-tn-selection'}).addTo(selection);
        L.polyline(selected.path,{...options,color:'#e4e8ea',weight:24,className:'kp-tn-selected-fill'}).addTo(selection);
        const hatch=L.polyline(selected.path,{...options,color:'#89949b',weight:24,className:'kp-tn-selected-hatch'}).addTo(selection);
        pattern();hatch.getElement().style.stroke='url(#kpTunnelSelectedHatch)';
        for(const point of [selected.path[0],selected.path.at(-1)])L.circleMarker(point,{...options,color:'#9aa5ac',weight:2,radius:5,fillColor:'#fff',fillOpacity:1,className:'kp-tn-portal'}).addTo(selection);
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
  function pattern(){
    const svg=renderer._container;if(!svg||svg.querySelector('#kpTunnelHatch'))return;
    const ns='http://www.w3.org/2000/svg',defs=document.createElementNS(ns,'defs'),p=document.createElementNS(ns,'pattern');
    p.id='kpTunnelHatch';p.setAttribute('patternUnits','userSpaceOnUse');p.setAttribute('width','8');p.setAttribute('height','8');
    const hatch=document.createElementNS(ns,'path');hatch.setAttribute('d','M-2 2 L2 -2 M0 8 L8 0 M6 10 L10 6');hatch.setAttribute('stroke','#9eb1c1');hatch.setAttribute('stroke-width','1');p.appendChild(hatch);defs.appendChild(p);svg.prepend(defs);
    // One native SVG animation shared by the selected range; no JS frame loop.
    const moving=document.createElementNS(ns,'pattern');moving.id='kpTunnelSelectedHatch';
    moving.setAttribute('patternUnits','userSpaceOnUse');moving.setAttribute('width','32');moving.setAttribute('height','32');
    const stripe=document.createElementNS(ns,'path');stripe.setAttribute('d',[-2,-1,0,1,2,3].map(i=>`M${i*32} 32L${(i+1)*32} 0`).join(''));stripe.setAttribute('fill','none');stripe.setAttribute('stroke','#89949b');stripe.setAttribute('stroke-width','3');
    const motion=document.createElementNS(ns,'animateTransform');motion.setAttribute('attributeName','patternTransform');motion.setAttribute('type','translate');motion.setAttribute('from','0 0');motion.setAttribute('to','32 0');motion.setAttribute('dur','3.2s');motion.setAttribute('repeatCount','indefinite');
    moving.append(stripe,motion);defs.appendChild(moving);syncMotion();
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
        lines=[L.polyline(record.path,{...options,color:'#7e94a5',weight:weight+2,className:'kp-tn-edge'}).addTo(layer),L.polyline(record.path,{...options,color:'#d8e1e7',weight,className:'kp-tn-fill'}).addTo(layer),L.polyline(record.path,{...options,color:'#9eb1c1',weight,className:'kp-tn-hatch'}).addTo(layer)];
        const stroke=lines[2].getElement();
        // Input remains wider than the 26px selected casing, below traffic and labels.
        const hit=L.polyline(record.path,{renderer:hitRenderer,pane:'tunnelRangeHitPane',interactive:true,bubblingMouseEvents:false,color:'#fff',opacity:0,weight:hitWidth(record.roadKey),lineCap:'round',lineJoin:'round',className:'kp-tn-hit'}).addTo(layer);
        const target=hit.getElement();target.style.pointerEvents='stroke';target.style.cursor='default';target.setAttribute('tabindex','0');target.setAttribute('role','button');target.setAttribute('aria-label',record.name.replace(/トンネル$/,'TN')+'の区間を選択');target.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();event.stopPropagation();choose(record,{originalEvent:event});}});
        hit.on('click',event=>choose(record,event));hits.set(record,hit);
        pattern();if(stroke)stroke.style.stroke='url(#kpTunnelHatch)';visible.set(record,lines);
      }else for(let i=0;i<lines.length;i++)if(lines[i].options.weight!==weight+(i===0?2:0))lines[i].setStyle({weight:weight+(i===0?2:0)});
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
