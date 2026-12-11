(()=>{
  const records=window.KPMAPTunnelRanges||[];if(!records.length)return;
  const name='tunnelRangePane';map.createPane(name);const pane=map.getPane(name),basePane=map.getPane('overlayPane');
  pane.style.zIndex=getComputedStyle(basePane).zIndex||'400';pane.style.pointerEvents='none';
  // Base/selected roads first; traffic changes and regulation plans stay above TNs.
  basePane.parentNode.insertBefore(pane,basePane.nextSibling);
  const renderer=L.svg({pane:name,padding:.5}),layer=L.layerGroup().addTo(map),selection=L.layerGroup().addTo(map),visible=new Map();let frame=0,disposed=false,selected=null,selectedPopup=null;
  const cleanName=value=>String(value||'').split(';').at(-1).trim();
  const groups=new Map();
  for(const record of records){const id=record.roadKey+':'+cleanName(record.name);if(!groups.has(id))groups.set(id,[]);groups.get(id).push(record);}
  function matching(root){
    if(root?.dataset.facilityType!=='tunnel')return null;
    const choices=groups.get(root.dataset.roadKey+':'+root.dataset.facilityName)||[],point=[Number(root.dataset.facilityLat),Number(root.dataset.facilityLng)];
    return choices.reduce((best,item)=>!best||map.distance(point,L.latLngBounds(item.path).getCenter())<map.distance(point,L.latLngBounds(best.path).getCenter())?item:best,null);
  }
  function highlight(){
    selection.clearLayers();if(!selected)return;
    const weight=width(selected.roadKey),options={renderer,pane:name,interactive:false,lineCap:'butt',lineJoin:'round'};
    L.polyline(selected.path,{...options,color:'#087f9b',weight:weight+8,opacity:.9,className:'kp-tn-selection'}).addTo(selection);
    L.polyline(selected.path,{...options,color:'#fff',weight:weight+4,opacity:.95}).addTo(selection);
    // Keep the existing grey hatching visible inside the selection outline.
    for(const line of visible.get(selected)||[])line.bringToFront();
    for(const point of [selected.path[0],selected.path.at(-1)])L.circleMarker(point,{...options,color:'#087f9b',weight:2,radius:5,fillColor:'#fff',fillOpacity:1,className:'kp-tn-portal'}).addTo(selection);
  }
  function popupOpened(event){
    const root=event.popup.getElement()?.querySelector('.kp-facility-detail');
    selected=matching(root);selectedPopup=selected?event.popup:null;highlight();
    if(selected){const bounds=L.latLngBounds(selected.path);if(!map.getBounds().pad(-.12).contains(bounds))map.fitBounds(bounds,{padding:[65,75],maxZoom:Math.min(17,map.getZoom()),animate:false});}
  }
  function popupClosed(event){if(event.popup===selectedPopup){selected=null;selectedPopup=null;selection.clearLayers();}}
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
  }
  function width(key){const z=map.getZoom();return (key===r.value?14:11)+(z>=16?3:z>=14?1.5:0);}
  function draw(){
    frame=0;if(disposed)return;const bounds=map.getBounds().pad(.3),wanted=new Set();
    for(const record of records){
      if(!bounds.intersects([[record.bounds[0],record.bounds[1]],[record.bounds[2],record.bounds[3]]]))continue;
      wanted.add(record);let lines=visible.get(record);const weight=width(record.roadKey);
      if(!lines){
        const options={renderer,pane:name,interactive:false,lineCap:'butt',lineJoin:'round',opacity:1};
        lines=[L.polyline(record.path,{...options,color:'#7e94a5',weight:weight+2,className:'kp-tn-edge'}).addTo(layer),L.polyline(record.path,{...options,color:'#d8e1e7',weight,className:'kp-tn-fill'}).addTo(layer),L.polyline(record.path,{...options,color:'#9eb1c1',weight,className:'kp-tn-hatch'}).addTo(layer)];
        // Only the top hatch accepts input; clicks do not select an underlying KP.
        lines[2].options.interactive=true;lines[2].options.bubblingMouseEvents=false;
        const stroke=lines[2].getElement();
        if(stroke){stroke.classList.add('leaflet-interactive');stroke.style.pointerEvents='stroke';stroke.style.cursor='default';stroke.setAttribute('tabindex','0');stroke.setAttribute('role','button');stroke.setAttribute('aria-label',record.name.replace(/トンネル$/,'TN')+'の区間を選択');lines[2].addInteractiveTarget(stroke);stroke.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();event.stopPropagation();choose(record,{originalEvent:event});}});}
        lines[2].on('click',event=>choose(record,event));
        pattern();if(stroke)stroke.style.stroke='url(#kpTunnelHatch)';visible.set(record,lines);
      }else for(let i=0;i<lines.length;i++)if(lines[i].options.weight!==weight+(i===0?2:0))lines[i].setStyle({weight:weight+(i===0?2:0)});
    }
    for(const [record,lines]of visible)if(!wanted.has(record)){lines.forEach(line=>layer.removeLayer(line));visible.delete(record);}
    if(selected)highlight();
  }
  function schedule(){if(!frame&&!disposed)frame=requestAnimationFrame(draw);}
  map.on('moveend zoomend',schedule);map.on('popupopen',popupOpened);map.on('popupclose',popupClosed);r.addEventListener('change',schedule);
  map.on('unload',()=>{disposed=true;if(frame)cancelAnimationFrame(frame);map.off('moveend zoomend',schedule);map.off('popupopen',popupOpened);map.off('popupclose',popupClosed);r.removeEventListener('change',schedule);visible.clear();selection.clearLayers();selected=null;});
  draw();
})();
