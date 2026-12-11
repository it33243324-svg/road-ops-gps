(()=>{
  const records=window.KPMAPTunnelRanges||[];if(!records.length)return;
  const name='tunnelRangePane';map.createPane(name);const pane=map.getPane(name),basePane=map.getPane('overlayPane');
  pane.style.zIndex=getComputedStyle(basePane).zIndex||'400';pane.style.pointerEvents='none';
  // Base/selected roads first; traffic changes and regulation plans stay above TNs.
  basePane.parentNode.insertBefore(pane,basePane.nextSibling);
  const renderer=L.svg({pane:name,padding:.5}),layer=L.layerGroup().addTo(map),visible=new Map();let frame=0,disposed=false;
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
        pattern();const stroke=lines[2].getElement();if(stroke)stroke.style.stroke='url(#kpTunnelHatch)';visible.set(record,lines);
      }else for(let i=0;i<lines.length;i++)if(lines[i].options.weight!==weight+(i===0?2:0))lines[i].setStyle({weight:weight+(i===0?2:0)});
    }
    for(const [record,lines]of visible)if(!wanted.has(record)){lines.forEach(line=>layer.removeLayer(line));visible.delete(record);}
  }
  function schedule(){if(!frame&&!disposed)frame=requestAnimationFrame(draw);}
  map.on('moveend zoomend',schedule);r.addEventListener('change',schedule);
  map.on('unload',()=>{disposed=true;if(frame)cancelAnimationFrame(frame);map.off('moveend zoomend',schedule);r.removeEventListener('change',schedule);visible.clear();});
  draw();
})();
