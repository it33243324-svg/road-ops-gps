// Preview-only overlay: all currently omitted KP points and zoom-suppressed
// tunnel/bridge labels. Does not change production's label placement rules.
(() => {
 map.createPane('omittedLabelDotPane');map.getPane('omittedLabelDotPane').style.zIndex='430';map.getPane('omittedLabelDotPane').style.pointerEvents='none';
 const renderer=L.canvas({pane:'omittedLabelDotPane',padding:.3}),layer=L.layerGroup().addTo(map),dots=new Map();
 const panel=document.createElement('aside');panel.id='dot-preview-panel';panel.innerHTML=`<div class="dot-preview-title"><strong>省略ラベルの点表示</strong><span>プレビュー</span></div><div class="dot-preview-options" role="group" aria-label="点のデザイン"><button data-dot="gray" aria-pressed="true">① グレー</button><button data-dot="route" aria-pressed="false">② 道路色</button><button data-dot="ring" aria-pressed="false">③ 白抜き</button></div><div class="dot-preview-settings"><label>直径 <select id="dot-diameter"><option value="2">2px</option><option value="3" selected>3px</option><option value="4">4px</option><option value="5">5px</option></select></label><label><input id="dot-kp" type="checkbox" checked>KP</label><label><input id="dot-detail" type="checkbox" checked>TN・橋</label><label>路線 <select id="dot-road"></select></label></div><p id="dot-preview-count" role="status"></p>`;document.body.appendChild(panel);
 const routeSelect=panel.querySelector('#dot-road');for(const [key,road]of Object.entries(D)){const option=document.createElement('option');option.value=key;option.textContent=road.name;routeSelect.appendChild(option);}
 routeSelect.value='sanyo';let theme='gray',frame=0,moving=false;
 const features=Object.keys(D).flatMap(key=>{const seen=new Map();return(window.KPMAP_TRAFFIC_LANDMARKS?.routes?.[key]||[]).filter(x=>['tunnel','bridge'].includes(x.type)).filter(x=>{const name=x.name.split(';').at(-1),points=seen.get(name)||[];if(points.some(p=>map.distance(p,x.point)<600))return false;points.push(x.point);seen.set(name,points);return true;}).map(x=>({...x,key}));});
 const pointKey=p=>p[0]+':'+p[1];
 function draw(){
  const wanted=new Set();
  const bounds=map.getBounds(),shown=new Set([...kpMarkers.values()].map(m=>{const p=m.getLatLng();return pointKey([p.lat,p.lng]);}));
  const diameter=Number(panel.querySelector('#dot-diameter').value),radius=diameter/2;let kpCount=0,detailCount=0;
  function dot(point,key){const id=key+':'+pointKey(point);wanted.add(id);const style={radius,fillOpacity:1,fillColor:theme==='ring'?'#ffffff':theme==='route'?D[key].color:'#64748b',weight:theme==='ring'?1:.8,color:theme==='ring'?'#596b7b':'#ffffff',interactive:false,renderer,pane:'omittedLabelDotPane'};let entry=dots.get(id);const signature=theme+':'+diameter;if(!entry){entry={marker:L.circleMarker(point,style).addTo(layer),signature};dots.set(id,entry);}else if(entry.signature!==signature){entry.marker.setRadius(radius);entry.marker.setStyle(style);entry.signature=signature;}}
  if(panel.querySelector('#dot-kp').checked)for(const [key,road]of Object.entries(D))for(const mark of road.marks)if(bounds.contains([mark[1],mark[2]])&&!shown.has(pointKey([mark[1],mark[2]]))){dot([mark[1],mark[2]],key);kpCount++;}
  if(panel.querySelector('#dot-detail').checked&&map.getZoom()<14)for(const feature of features)if(bounds.contains(feature.point)){dot(feature.point,feature.key);detailCount++;}
  panel.querySelector('#dot-preview-count').textContent=`文字を省略した位置：KP ${kpCount}点 ／ TN・橋 ${detailCount}点`;
  for(const [id,entry]of dots)if(!wanted.has(id)){layer.removeLayer(entry.marker);dots.delete(id);}
  window.KPMAPDotPreview={theme,diameter,kpCount,detailCount};
 }
 function schedule(){if(frame||moving)return;frame=requestAnimationFrame(()=>{frame=0;if(!moving)draw();});}
 map.on('movestart zoomstart',()=>{moving=true;});map.on('moveend zoomend resize rotate',()=>{moving=false;schedule();});
 panel.querySelectorAll('[data-dot]').forEach(button=>button.addEventListener('click',()=>{theme=button.dataset.dot;for(const b of panel.querySelectorAll('[data-dot]'))b.setAttribute('aria-pressed',String(b===button));schedule();}));
 for(const input of panel.querySelectorAll('input,#dot-diameter'))input.addEventListener('change',schedule);
 routeSelect.addEventListener('change',()=>{r.value=routeSelect.value;drawSelected(false);const marks=D[r.value].marks,mark=marks.find(m=>m[0]===296)||marks[Math.floor(marks.length/2)];map.setView([mark[1],mark[2]],15,{animate:false});map.fire('zoomend');schedule();});
 const mark=D.sanyo.marks.find(m=>m[0]===296);r.value='sanyo';drawSelected(false);const focus=()=>{map.setView([mark[1],mark[2]],15,{animate:false});schedule();};requestAnimationFrame(()=>{if(map._animatingZoom)map.once('zoomend',()=>requestAnimationFrame(focus));else focus();});
})();
