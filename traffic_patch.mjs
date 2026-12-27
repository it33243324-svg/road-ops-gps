import fs from 'node:fs';
import {tileScanCSS} from './map-tile-scan-style.mjs';

const withTrafficLog = process.env.VERCEL_ENV !== 'production';
const file = 'dist/index.html';
let html = fs.readFileSync(file, 'utf8');
const styleAnchor = '.mapactions{display:flex;gap:6px;margin:6px 0}';
const styles = [
  '#m{height:69vh;min-height:360px}',
  '.location-panel{margin:8px 0 10px;padding:14px 16px;border:1px solid #31505c;border-radius:14px;background:linear-gradient(135deg,#102b36,#081a21);box-shadow:0 6px 18px #00101855}',
  '.location-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px}.location-title{font-size:18px;font-weight:900;letter-spacing:.02em}.location-status{padding:4px 9px;border-radius:999px;background:#203b45;color:#c4d7df;font-size:13px;font-weight:750}.location-status.ready{background:#153d35;color:#8dffcc}.location-road-label,.location-stat-label{display:block;color:#a9c1ca;font-size:14px;font-weight:700}.location-road-name{display:block;margin-top:2px;color:#fff;font-size:clamp(22px,5vw,30px);font-weight:950;line-height:1.25;overflow-wrap:anywhere}.location-values{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px}.location-value{padding:10px 12px;border:1px solid #294651;border-radius:10px;background:#0a2028}.location-value strong{display:block;margin-top:3px;color:#fff;font-size:clamp(22px,5vw,30px);font-weight:950;line-height:1.2}.location-value.kp strong{font-size:clamp(28px,6vw,38px);color:#95f5c7}.location-note{margin:10px 0 0;color:#b3c7ce;font-size:13px;line-height:1.5}',
  '.traffic{margin:8px 0 10px;border:1px solid #29434d;border-radius:12px;background:#081920;overflow:hidden}',
  '.traffic-head{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:9px 10px;background:#0c222b}',
  '.traffic-head strong{font-size:13px}.traffic-count{color:#7dffad;font-weight:800}',
  '.traffic-meta{color:#a9c1ca;font-size:11px;flex:1}.traffic-head button{padding:5px 9px}.traffic-radius{display:flex;gap:4px;align-items:center;color:#bcd0d7;font-size:10px}.traffic-radius select{padding:5px}',
  '.traffic-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,310px),1fr));gap:6px;padding:7px;max-height:42vh;overflow:auto}',
  '.traffic-card{border:1px solid #263e48;border-left:3px solid #f0ae48;border-radius:8px;padding:7px 8px;background:#0d2028;min-width:0;cursor:pointer}',
  '.traffic-card:hover{background:#15313c;border-color:#54717c}',
  '.traffic-card[data-type="closed"],.traffic-card[data-type="accident"],.traffic-card[data-type="broken"]{border-left-color:#ff5c64}',
  '.traffic-card[data-type="oneLane"],.traffic-card[data-type="laneRestriction"],.traffic-card[data-type="underRegulation"]{border-left-color:#ffb547}',
  '.traffic-loc{font-size:13px;font-weight:850;line-height:1.4;overflow-wrap:anywhere}',
  '.traffic-tags{display:flex;gap:5px;flex-wrap:wrap;margin-top:4px;color:#bfd0d6}.traffic-tag{padding:2px 5px;border-radius:999px;background:#19313b;font-size:10px}',
  '.traffic-empty{padding:12px;color:#bdd0d6}.traffic-error{color:#ff9c9c}',
  '.traffic-pin{width:32px;height:32px;box-sizing:border-box;position:relative;display:flex;align-items:center;justify-content:center;background:#fff000;border:2px solid #283000;border-radius:6px;box-shadow:0 0 0 2px #fff000;color:#101910;font-size:25px;font-weight:950;line-height:1;filter:drop-shadow(0 2px 3px #00101877)}',
  '.traffic-pin svg{width:25px;height:25px}.traffic-pin.warning{border:3px solid #ff4938;color:#f23d26}.traffic-pin.multi{width:36px;height:36px}.traffic-cluster-symbol svg{width:23px;height:23px}.traffic-cluster-count{position:absolute;right:-8px;bottom:-8px;border-radius:10px;padding:3px 5px;background:#18343d;color:white;border:2px solid white;font-size:11px;line-height:1}',
  '.traffic-pin.snow-tires{background:#1679ce;border:2px solid #fff;border-radius:5px;box-shadow:none;color:#fff;filter:drop-shadow(0 2px 2px #17354b40)}.traffic-pin.snow-tires.snow-sanyo{background:#99b122}.traffic-pin.snow-tires svg{width:24px;height:24px}',
  '.traffic-key{display:flex;gap:12px;flex-wrap:wrap;padding:7px 10px;border-top:1px solid #29434d;color:#c4d7df;font-size:11px}.traffic-key span{display:inline-flex;align-items:center;gap:5px}.traffic-key-line{width:23px;height:6px;border-radius:2px;background:#8aca00}.traffic-key-sign{background:#fff000;color:#161c0b;padding:1px 4px;border:1px solid #242900;border-radius:3px;font-style:normal;font-weight:900}.traffic-key-sign.warning{color:#ff4938;border:2px solid #ff4938}',
  '@media(max-width:600px){#m{height:65vh;min-height:320px}.location-panel{padding:12px}.location-values{gap:7px}.location-value{padding:9px}.location-note{font-size:13px}.traffic-list{max-height:34vh}.traffic-head{gap:6px}.traffic-meta{flex-basis:100%}}'
].join('');
if (!html.includes(styleAnchor)) throw new Error('traffic style anchor not found');
html = html.replace(styleAnchor, styles + styleAnchor);

const mapAnchor = '<div id=m></div>';
const panel = '<section class="traffic" aria-label="中国地方の交通情報"><div class="traffic-head"><strong>🚧 交通情報 <span class="traffic-count" id="trafficCount">読込中</span></strong><time class="traffic-updated" id="trafficUpdated">更新時刻を取得中</time><span class="traffic-auto">1分ごとに自動更新</span><span class="traffic-meta" id="trafficMeta">地図には全件表示 ・ 一覧は現在地から20km以内</span><label class="traffic-radius">範囲 <select id="trafficRadius"><option value="15">15km</option><option value="20" selected>20km</option><option value="25">25km</option><option value="50">50km</option><option value="100">100km</option></select></label><button id="trafficRefresh" type="button">更新</button></div><div class="traffic-key" aria-label="交通情報の凡例"><span><i class="traffic-key-sign">↗</i>規制</span><span><i class="traffic-key-sign warning">!</i>事故・故障車・落下物</span></div><div class="traffic-list" id="trafficList"><div class="traffic-empty">現在地を取得すると周辺の詳細が表示されます。</div></div></section>';
if (!html.includes(mapAnchor)) throw new Error('traffic panel insertion point not found');
const locationPanel = '<section class="location-panel" id="locationPanel" aria-label="現在地の道路情報"><span id="locationStatus" hidden aria-hidden="true"></span><div class="location-summary"><span class="location-main"><span class="location-road-stack"><small>最寄りKP</small><strong id="locationRoad">ーー</strong></span><strong id="locationKp">—</strong></span><strong id="locationDirection">ーー</strong></div><p class="location-note" id="locationNote">40km/h以上の走行を30秒間確認して判定します。</p></section>';
if (!html.includes('id="locationPanel"')) html = html.replace(mapAnchor, mapAnchor + locationPanel + panel);
const scriptAnchor = '</body>';
if (!html.includes(scriptAnchor)) throw new Error('traffic script insertion point not found');
html = html.replace(scriptAnchor, '<script src="/traffic-landmarks.js"></script><script src="/traffic-location.js"></script><script src="/traffic-presentation.js"></script><script src="/traffic-sections.js"></script>' + (withTrafficLog ? '<script src="/traffic-log.js"></script>' : '') + '<script src="/traffic-client.js"></script><script src="/map-spatial.js"></script><script src="/location-client.js"></script><script src="/location-quality.js"></script><script src="/location-ui.js"></script><script src="/map-controls.js"></script><script src="/map-tile-continuity.js"></script><script src="/map-tile-recovery.js"></script>' + scriptAnchor);
fs.copyFileSync('traffic-sections.js', 'dist/traffic-sections.js');
fs.copyFileSync('traffic-client.js', 'dist/traffic-client.js');
fs.copyFileSync('traffic-location.js', 'dist/traffic-location.js');
fs.writeFileSync('dist/traffic-landmarks.js', 'window.KPMAP_TRAFFIC_LANDMARKS=' + fs.readFileSync('traffic-landmarks.json', 'utf8') + ';');
fs.copyFileSync('location-client.js', 'dist/location-client.js');
fs.copyFileSync('map-spatial.js', 'dist/map-spatial.js');
fs.copyFileSync('location-ui.js', 'dist/location-ui.js');
for (const script of ['google-maps-link.js', 'map-tile-continuity.js', 'map-tile-recovery.js', 'traffic-presentation.js', 'location-quality.js', 'map-controls.js', 'map-aerial.js', 'map-rotation-compat.js']) fs.copyFileSync(script, 'dist/' + script);
fs.mkdirSync('dist/vendor', { recursive: true });
for (const file of ['leaflet-rotate-0.3.0.js', 'leaflet-rotate-LICENSE.txt', 'lucide-LICENSE.txt']) fs.copyFileSync('vendor/' + file, 'dist/vendor/' + file);
const leafletScript = '<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>';
if (!html.includes(leafletScript)) throw new Error('Leaflet script anchor missing');
html = html.replace(leafletScript, leafletScript + '<script src="/vendor/leaflet-rotate-0.3.0.js"></script><script src="/map-rotation-compat.js"></script><script src="/road-projection.js"></script><script src="/google-maps-link.js"></script>');
fs.copyFileSync('road-projection.js','dist/road-projection.js');
html=html.replaceAll('L.polyline(s,{','KPMAPRoadPolyline(s,{kpmapCull:true,');
// Reuse KP markers and preload overlays outside the viewport.
html = html.replace('maxBoundsViscosity:.8,zoomSnap:.1', 'maxBoundsViscosity:.8,zoomSnap:.1,preferCanvas:true,renderer:KPMAPCanvas({padding:.5}),rotate:true,bearing:0,rotateControl:false,dragRotate:false,touchRotate:false,shiftKeyRotate:false');
// Labels sit above restriction canvases; only their buttons capture input.
html = html.replace('function pickKp(', "map.createPane('kpPane');map.getPane('kpPane').style.zIndex='640';map.createPane('facilityPane');map.getPane('facilityPane').style.zIndex='650';map.getPane('markerPane').parentElement.appendChild(map.getPane('facilityPane'));map.getPane('kpPane').style.pointerEvents='none';function pickKp(");
html = html.replace('</style>', '.leaflet-kp-pane .leaflet-marker-icon{pointer-events:none}.leaflet-kp-pane .kplabel{pointer-events:auto}.map-recenter{width:48px;height:48px;background:#fff;color:#2385ff;border:1px solid #a7bac4;border-radius:50%;box-shadow:0 2px 9px #00101855;display:flex;align-items:center;justify-content:center;padding:10px;margin:0 8px 14px 0}.map-recenter svg{width:26px;height:26px}.map-recenter:focus-visible{outline:3px solid #2385ff}</style>');
html = html.replace("{maxZoom:19,attribution:", "{maxZoom:19,updateWhenIdle:false,updateWhenZooming:false,updateInterval:100,keepBuffer:4,attribution:");
const oldJump = "if(b)map.setView([b[1],b[2]],16)";
const newJump = "if(b){pickKp(b[1],b[2],b[0],null);map.setView([b[1],b[2]],12);labels();msg.textContent=Number(b[0]).toFixed(1)+'KP を選択しました'}";
if (!html.includes(oldJump)) throw new Error('KP jump handler missing');
html = html.replace(oldJump, newJump);
const oldKpLookup="let v=D[r.value],n=+q.value;if(!v.marks.length)return;let b=v.marks.reduce((a,x)=>Math.abs(x[0]-n)<Math.abs(a[0]-n)?x:a,v.marks[0]);";
if(!html.includes(oldKpLookup))throw new Error('KP lookup handler missing');
html=html.replace(oldKpLookup,'const b=selectEnteredKp();if(!b)return;');
html = html.replace("el.classList.add('picked');", "if(el)el.classList.add('picked');");
const labelStart = html.indexOf('function labels(){');
const labelEnd = html.indexOf('function drawSelected(', labelStart);
if (labelStart < 0 || labelEnd < 0) throw new Error('KP labels block missing');
const labelCode = html.slice(labelStart, labelEnd)
  .replace('function labels(){kp.clearLayers();', `
let kpCoverage=null,kpSummary='';
const kpMarkers=new Map(),kpDensity=new Map();
// Marks are ordered by KP, including across gaps. Keep the first row for
// equal distances, as the original scan does for halfway values.
function kpLowerBound(marks,n){
 let lo=0,hi=marks.length;
 while(lo<hi){const mid=(lo+hi)>>>1;if(marks[mid][0]<n)lo=mid+1;else hi=mid;}
 return lo;
}
function closestEnteredMark(marks,n){
 const i=kpLowerBound(marks,n),left=marks[i-1],right=marks[i];
 if(!left||right&&Math.abs(right[0]-n)<Math.abs(left[0]-n))return right;
 return marks[kpLowerBound(marks,left[0])];
}
function kpRows(key,density){
 const id=key+':'+density,marks=D[key]?.marks||[];
 if(!kpDensity.has(id))kpDensity.set(id,marks.filter(x=>showK(x[0],density)));
 const rows=kpDensity.get(id);
 if(!pickedKp||showK(pickedKp[2],density))return rows;
 for(let i=kpLowerBound(marks,pickedKp[2]);i<marks.length&&marks[i][0]===pickedKp[2];i++){
   const x=marks[i];
   if(x[1]===pickedKp[0]&&x[2]===pickedKp[1])return [...rows,x];
 }
 return rows;
}
function kpCandidates(key,density,bounds){
 if(density>=2||!window.KPMAPSpatial?.marksInBounds)return kpRows(key,density);
 const candidates=KPMAPSpatial.marksInBounds(D[key],{south:bounds.getSouth(),north:bounds.getNorth(),west:bounds.getWest(),east:bounds.getEast()});
 const rows=candidates.filter(x=>showK(x[0],density));
 if(pickedKp&&!showK(pickedKp[2],density)){
   const chosen=candidates.find(x=>x[0]===pickedKp[2]&&x[1]===pickedKp[0]&&x[2]===pickedKp[1]);
   if(chosen)rows.push(chosen);
 }
 return rows;
}
function labels(){kpCoverage=map.getBounds().pad(.25);drawFacilities();const wanted=new Set();`)
  .replace('msg.textContent=', 'msg.textContent=kpSummary=')
  .replace('for(const x of v.marks)', 'for(const x of kpCandidates(key,s,b))')
  .replace('b=map.getBounds()', 'b=map.getBounds().pad(.5)')
  .replace("if(!showK(x[0],s)||!b.contains([x[1],x[2]]))continue;", "const isPicked=!!pickedKp&&pickedKp[0]===x[1]&&pickedKp[1]===x[2]&&pickedKp[2]===x[0];if((!showK(x[0],s)&&!isPicked)||!b.contains([x[1],x[2]]))continue;")
  .replace('n++;let t=', "n++;const id=key+':'+x[0];wanted.add(id);if(kpMarkers.has(id)){const label=kpMarkers.get(id).getElement()?.querySelector('.kplabel');if(label&&label.classList.contains('picked')!==isPicked)label.classList.toggle('picked',isPicked);continue}let t=")
  .replace('L.marker([x[1],x[2]],', 'const marker=L.marker([x[1],x[2]],')
  .replace('{icon:ic,interactive:false,zIndexOffset:', "{icon:ic,pane:'kpPane',interactive:true,keyboard:false,zIndexOffset:")
  .replace('.addTo(kp)}}kc.textContent=', '.addTo(kp);marker.getElement()?.querySelector(\".kplabel\")?.classList.toggle(\"picked\",isPicked);kpMarkers.set(id,marker)}}for(const [id,marker] of kpMarkers){if(!wanted.has(id)){kp.removeLayer(marker);kpMarkers.delete(id)}}kc.textContent=');
html = html.slice(0,labelStart) + labelCode + html.slice(labelEnd);
html = html.replace("map.on('zoomend moveend',labels)", "let labelsDisposed=false,labelFrame=0,labelDragging=false,labelZooming=false,labelRefillTimer=0;function scheduleLabels(){if(labelsDisposed||labelFrame||labelZooming)return;labelFrame=requestAnimationFrame(()=>{labelFrame=0;labels()})}function cancelLabelRefill(){clearTimeout(labelRefillTimer);labelRefillTimer=0}map.on('zoomstart',()=>{labelZooming=true;cancelLabelRefill();if(labelFrame){cancelAnimationFrame(labelFrame);labelFrame=0}});map.on('zoomend resize',event=>{if(event.type==='zoomend')labelZooming=false;cancelLabelRefill();kpCoverage=null;scheduleLabels()});function scheduleVisibleLabels(){if(labelsDisposed||labelZooming)return;if(kpCoverage&&kpCoverage.contains(map.getBounds()))return;if(!labelDragging){scheduleLabels();return}if(!labelRefillTimer)labelRefillTimer=setTimeout(()=>{labelRefillTimer=0;scheduleLabels()},100)}map.on('dragstart',()=>{labelDragging=true});map.on('move',scheduleVisibleLabels);map.on('moveend',()=>{labelDragging=false;cancelLabelRefill();scheduleVisibleLabels()});map.on('unload',()=>{labelsDisposed=true;cancelLabelRefill();if(labelFrame)cancelAnimationFrame(labelFrame);labelFrame=0})");
const lightTheme = "\nbody{background:#f6f8fb;color:#172b3b}\nbutton,select,input{background:#fff;color:#20394c;border-color:#c8d4df}\nbutton:hover{background:#edf3f8}button:disabled{color:#7b8d9b}\ninput::placeholder{color:#758797}\n.tag,.chip{background:#fff;border-color:#d0dbe5;color:#294457}\n.msg{color:#536b7d}\n.facility .fname{background:#fff;color:#20374a;box-shadow:0 1px 4px #24435a22}\n.facility{filter:drop-shadow(0 1px 2px #24435a22)}\n.location-panel{background:#fff;border-color:#d5dfe8;box-shadow:0 4px 18px #28495e0c}\n.location-title,.location-road-name,.location-value strong{color:#17354b}\n.location-road-label,.location-stat-label,.location-note{color:#5a7284}\n.location-status{background:#edf2f7;color:#546e83}\n.location-status.ready{background:#e5f5ef;color:#15704e}\n.location-value{background:#f4f7fa;border-color:#dce5ed}\n.location-value.kp strong{color:#176faf}\n.traffic{background:#fff;border-color:#d5dfe8}\n.traffic-head{background:#edf4f9}.traffic-head strong{color:#20394c}\n.traffic-count{color:#176a51}.traffic-meta,.traffic-radius{color:#587185}\n.traffic-card{background:#fff;border-color:#dce5ec}\n.traffic-card:hover{background:#f0f6fc;border-color:#9cb7cc}\n.traffic-tags{color:#405e74}.traffic-tag{background:#eef3f8}\n.traffic-empty{color:#587185}.traffic-error{color:#be303d}\n.traffic-key{border-color:#dce5ed;color:#526c80}\n.leaflet-control-zoom a{background:#fff;color:#253e51}\n.map-recenter{color:#e53e4b;border-color:#efc3c8;box-shadow:0 2px 10px #97364220}\n.map-recenter:hover{background:#fff0f2}.map-recenter:focus-visible{outline-color:#e53e4b}\n.kpmark .kplabel.picked{background:#e53e4b;color:#fff;border:2px solid #fff;box-shadow:0 0 0 3px #ac2030,0 5px 14px #99223455;transform:translateX(-50%) scale(1.18);z-index:10}\n.kplabel.picked::after{content:\"選択中\";font-size:11px;font-weight:900;background:#fff;color:#b62535;border-radius:4px;padding:2px 4px;margin-left:3px}\n.kpmark:has(.kplabel.picked) .kpstem{background:#e53e4b;width:4px;box-shadow:0 0 0 1px #fff}\n";
html = html.replace('</style>', lightTheme + '</style>');
html = html.replace('</style>', "\n:is(#gmap,.gmap-selected-action):not(:disabled){position:relative;overflow:visible;background:#e53e4b;color:#fff;border-color:#bd2636;font-weight:800;box-shadow:0 3px 10px #bf293b33;animation:gmap-glow 2.8s ease-in-out infinite}\n:is(#gmap,.gmap-selected-action):not(:disabled):hover{background:#cd293b}\n:is(#gmap,.gmap-selected-action):not(:disabled)::before,:is(#gmap,.gmap-selected-action):not(:disabled)::after{content:\"\";position:absolute;inset:-3px;border:2px solid #e53e4b;border-radius:inherit;pointer-events:none;animation:gmap-ripple 2.6s ease-out infinite}\n:is(#gmap,.gmap-selected-action):not(:disabled)::after{animation-delay:-1.3s}\n@keyframes gmap-glow{0%,100%{box-shadow:0 3px 10px #bf293b33}50%{box-shadow:0 0 0 3px #e53e4b18,0 4px 14px #bf293b44}}\n@keyframes gmap-ripple{0%{transform:scale(1);opacity:.55}100%{transform:scale(1.3,1.65);opacity:0}}\n.location-wave{position:absolute;left:50%;top:50%;width:32px;height:32px;margin:-16px;border-radius:50%;border:2px solid #ff304f;background:#ff304f0b;box-sizing:border-box;animation:location-ripple 3s ease-out infinite;pointer-events:none}\n.location-wave.second{animation-delay:-1.5s}\n@keyframes location-ripple{0%{transform:scale(.6);opacity:.6}100%{transform:scale(2.8);opacity:0}}\n@media(prefers-reduced-motion:reduce){:is(#gmap,.gmap-selected-action):not(:disabled),:is(#gmap,.gmap-selected-action):not(:disabled)::before,:is(#gmap,.gmap-selected-action):not(:disabled)::after,.location-wave{animation:none}:is(#gmap,.gmap-selected-action):not(:disabled)::before,:is(#gmap,.gmap-selected-action):not(:disabled)::after{display:none}.location-wave{opacity:.18;transform:scale(1.6)}.location-wave.second{display:none}}\n" + '</style>');
html = html.replace('</style>', '#m{margin-left:-9px;margin-right:-9px;width:calc(100% + 18px);box-sizing:border-box;border:2px solid #9ab1c1;outline:none}#m:focus,#m:focus-visible{outline:none}.location-note{display:none}</style>');
html = html.replace('</style>', ".facility .fname{background:color-mix(in srgb,var(--fc) 18%,white);box-shadow:inset 0 0 0 1.5px var(--fc),0 0 0 2px white,0 2px 5px #172b3b44}" + '</style>');
// Trial facility color override. Remove this override to restore the original type colors.
html = html.replace('</style>', '.facility{--fc:#ffc16b!important}</style>');
html = html.replace('</style>', ".facility-zoomed .facility{font-size:12px;line-height:17px}.facility-zoomed .facility .fname{padding:3px 7px}.facility-zoomed .facility .dot{width:17px;height:17px;font-size:8px}.facility-detail .facility{font-size:14px;line-height:20px}.facility-detail .facility .fname{padding:4px 8px}.facility-detail .facility .dot{width:20px;height:20px;font-size:9px}" + '</style>');
html = html.replace('</body>', "<script>let facilityScaleState='';function updateFacilityScale(){const container=map.getContainer(),z=map.getZoom(),scale=z<10?'.65':z<11?'.72':z<12?'.8':z<13?'.9':'1',state=[z>=14,z>=16,scale].join();if(state===facilityScaleState)return;facilityScaleState=state;container.classList.toggle('facility-zoomed',z>=14);container.classList.toggle('facility-detail',z>=16);container.style.setProperty('--kpmap-label-scale',scale)}map.on('zoomend',updateFacilityScale);updateFacilityScale();</script>" + '</body>');
html = html.replace('</body>', `<script>
const kpInputStatus=document.createElement('span');kpInputStatus.id='kpInputStatus';kpInputStatus.hidden=true;kpInputStatus.setAttribute('role','status');kpInputStatus.setAttribute('aria-live','polite');q.parentElement.appendChild(kpInputStatus);q.setAttribute('aria-describedby',kpInputStatus.id);
function clearEnteredKp(message=''){
 pickedKp=null;gmap.disabled=true;go.disabled=true;document.querySelectorAll('.kplabel.picked').forEach(el=>el.classList.remove('picked'));labels();
 q.setAttribute('aria-invalid',message?'true':'false');kpInputStatus.hidden=!message;kpInputStatus.textContent=message;return null;
}
function selectEnteredKp(){
 const value=q.value.trim(),road=D[r.value],n=Number(value),marks=road?.marks;
 if(!value)return clearEnteredKp();
 if(!Number.isFinite(n)||!marks?.length)return clearEnteredKp('このKPは未収録です');
 // Round within covered 0.1 KP data only. Never clamp an unrecorded KP to an endpoint.
 if(n<marks[0][0]||n>marks[marks.length-1][0])return clearEnteredKp('このKPは未収録です');
 const target=closestEnteredMark(marks,n);
 if(Math.abs(target[0]-n)>.050001)return clearEnteredKp('このKPは未収録です');
 q.setAttribute('aria-invalid','false');kpInputStatus.hidden=true;kpInputStatus.textContent='';
 pickKp(target[1],target[2],target[0],null);go.disabled=false;labels();msg.textContent=Number(target[0]).toFixed(1)+'KP を選択しました';return target;
}
q.addEventListener('input',selectEnteredKp);r.addEventListener('change',selectEnteredKp);
map.on('click',event=>{
 const source=event.sourceTarget||event.target,target=event.originalEvent?.target;
 if(source!==map||event.propagatedFrom||target?.closest?.('.leaflet-interactive,.leaflet-marker-icon,.leaflet-popup,.leaflet-control,.kp-pin-window,.kp-pin-map-label,.kp-pin-map-anchor,.location-panel'))return;
 if(!pickedKp)return;q.value='';clearEnteredKp();msg.textContent='';window.dispatchEvent(new CustomEvent('kpmap-kp-selected'));
});
</script>` + '</body>');
html=html.replace('</style>','#kpInputStatus{color:#b62535;font-size:12px;font-weight:700}#q[aria-invalid="true"]{border-color:#b62535}</style>');
html = html.replace('</style>', "#go:disabled{opacity:.5}#go:not(:disabled){position:relative;overflow:visible;background:#f6a13d;color:#472506;border-color:#df811c;font-weight:800;animation:kp-go-glow 2.8s ease-in-out infinite}#go:not(:disabled):hover{background:#ee942b}#go:not(:disabled)::before,#go:not(:disabled)::after{content:\"\";position:absolute;inset:-3px;border:2px solid #f6a13d;border-radius:inherit;pointer-events:none;animation:gmap-ripple 2.6s ease-out infinite}#go:not(:disabled)::after{animation-delay:-1.3s}@keyframes kp-go-glow{0%,100%{box-shadow:0 3px 10px #e28a2233}50%{box-shadow:0 0 0 3px #f6a13d22,0 4px 14px #e28a2244}}@media(prefers-reduced-motion:reduce){#go:not(:disabled),#go:not(:disabled)::before,#go:not(:disabled)::after{animation:none}#go:not(:disabled)::before,#go:not(:disabled)::after{display:none}}" + '</style>');
html = html.replace('</body>', "<script>r.value='sanyo';q.value='';q.autocomplete='off';pickedKp=null;go.disabled=true;gmap.disabled=true;drawSelected(false);</script>" + '</body>');
html = html.replace('placeholder="KP 123.4"', 'placeholder="KP" aria-label="KPを入力してください"');
html = html.replace('</style>', '\n.traffic-updated{color:#c8283b;background:#fff0f2;border:1px solid #f3c0c7;border-radius:6px;padding:5px 8px;font-size:13px;font-weight:900;white-space:nowrap}.traffic-updated.is-stale::after{content:"・更新失敗"}.traffic-auto{font-size:10px;color:#66798a}.traffic-list{display:block}.traffic-group+.traffic-group{margin-top:14px;padding-top:11px;border-top:1px solid #e4eaf0}.traffic-group h3{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin:0 0 7px;font-size:12px;color:#334b5d}.traffic-group h3 small{font-size:10px;font-weight:500;color:#718393}.traffic-priority-group h3{color:#bd293b}.traffic-group-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,310px),1fr));gap:6px}.traffic-group-cards .traffic-card{display:block;width:100%;text-align:left;font:inherit;color:#20394c;padding:8px;border-left-width:4px}.traffic-loc{display:block}.traffic-distance{margin-left:auto;color:#647f90;font-size:10px}.traffic-age{display:block;margin-top:5px;color:#718393;font-size:10px}.traffic-unresolved{margin:10px 0;color:#61798b}.traffic-unresolved summary{cursor:pointer}.traffic-unresolved .traffic-card{margin-top:6px}.traffic-card:focus-visible{outline:3px solid #e53e4b;outline-offset:1px}.traffic-pin{pointer-events:auto}\n.map-recenter{margin:0}.map-tools{display:flex;flex-direction:column;gap:7px}.map-tool{width:48px;height:48px;border-radius:10px;border:1px solid #cfdae3;background:#fff;color:#466477;box-shadow:0 2px 8px #22435d20;padding:4px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;cursor:pointer}.map-tool svg{width:24px;height:24px;flex-shrink:0}.map-tool span{font-size:9px;font-weight:800;line-height:1.2}.map-tool:hover{background:#fff2f3}.map-tool.is-active{background:#e53e4b;border-color:#c62a3a;color:#fff}.map-tool:focus-visible{outline:3px solid #e53e4b;outline-offset:2px}.map-tracking-status{position:absolute;top:12px;left:50%;transform:translateX(-50%);max-width:calc(100% - 145px);background:#ffffffed;color:#ae2637;border:1px solid #efc7cc;border-radius:999px;padding:6px 10px;box-shadow:0 2px 9px #15304920;font-size:11px;font-weight:800;z-index:800;pointer-events:none;text-align:center}.map-tracking-status[hidden]{display:none}\n#m.map-fullscreen,#m:fullscreen{position:fixed!important;inset:0!important;margin:0!important;width:100vw!important;height:100vh!important;height:100dvh!important;min-height:0!important;z-index:3000;background:#edf3ed}.kpmap-fullscreen-open{overflow:hidden}.map-fullscreen-action{display:none}.map-fullscreen .map-fullscreen-action{display:flex;align-items:center;gap:8px;background:#ffffffed;border:1px solid #d9e2e9;padding:7px 9px;border-radius:9px;box-shadow:0 2px 8px #15304922}.map-fullscreen-action span{font-size:11px;font-weight:750;color:#526c80}.map-fullscreen-action button:not(:disabled){background:#e53e4b;border-color:#c42f3e;color:#fff;font-weight:800}.map-fullscreen-action button:disabled{opacity:.55}\n@media(max-width:600px){.traffic-head .traffic-updated{font-size:12px}.traffic-head .traffic-meta{flex-basis:100%}.map-tracking-status{font-size:10px;max-width:calc(100% - 140px)}.map-fullscreen-action{max-width:calc(100vw - 30px)}}\n' + '</style>');
html = html.replace('</style>', "\n.location-panel{padding:12px 16px}.location-summary{display:flex;align-items:baseline;gap:8px;white-space:nowrap;font-size:clamp(12px,3.3vw,19px);font-weight:900;line-height:1.4}.location-summary #locationRoad{overflow:hidden;text-overflow:ellipsis;min-width:0}.location-summary #locationDirection{flex-shrink:0}.location-summary #locationKp{flex-shrink:0;color:#176faf;margin-left:4px}\n.map-fullscreen .leaflet-top.leaflet-left{left:calc(10px + env(safe-area-inset-left,0px));top:calc(10px + env(safe-area-inset-top,0px))}.map-fullscreen .map-fullscreen-action{position:absolute;top:10px;left:70px;margin:0!important;width:max-content;min-width:136px;box-sizing:border-box;text-align:center;max-width:calc(100vw - 115px - env(safe-area-inset-left,0px));display:flex;flex-direction:column;align-items:stretch;gap:4px;padding:9px 12px}.map-fullscreen .map-fullscreen-action button{white-space:nowrap;min-height:40px;padding:8px 14px;border-radius:8px}.map-fullscreen .map-tracking-status{top:125px;max-width:calc(100% - 180px)}\n" + '</style>');
html = html.replace('</style>', "#m .location-panel{position:absolute;left:calc(12px + env(safe-area-inset-left,0px));bottom:calc(18px + env(safe-area-inset-bottom,0px));margin:0;padding:10px 14px;width:382px;height:70px;max-width:calc(100% - 24px - env(safe-area-inset-left,0px) - env(safe-area-inset-right,0px));box-sizing:border-box;z-index:800;background:#fffffff2;border:1px solid #ccd9e3;border-radius:12px;box-shadow:0 3px 12px #17354b24}#m .location-summary{display:flex;align-items:flex-end;height:100%;gap:12px;font-size:25px;line-height:1.3;white-space:nowrap}#m .location-main{display:flex;align-items:flex-end;gap:9px;min-width:0;flex:1 1 auto}#m .location-road-stack{display:flex;flex-direction:column;align-items:flex-start;gap:2px;min-width:0;line-height:1.05}#m .location-road-stack small{font-size:11px;font-weight:750;color:#617788;letter-spacing:.04em}#m #locationRoad{min-width:0;max-width:100%;overflow:hidden;text-overflow:ellipsis;line-height:1.05}#m #locationKp{margin:0;flex-shrink:0;color:#176faf;line-height:1.05}#m #locationDirection{font-size:15px;color:#617788;flex-shrink:0}#m #locationDirection.is-known{font-size:25px;color:#17354b}@media(max-width:600px){#m .location-panel{padding:9px 10px}#m .location-summary{gap:9px;font-size:18px}#m .location-main{gap:6px}#m .location-road-stack small{font-size:8px}#m #locationDirection{font-size:10px}#m #locationDirection.is-known{font-size:18px}}" + '</style>');
fs.writeFileSync(file, html);
console.log('Added JARTIC/iHighway traffic list below the map with 1-minute refresh');



html = fs.readFileSync('dist/index.html','utf8');
html = html.replace('</style>','#m .location-panel{background:#fff;border:2px solid #31556f;box-shadow:0 0 0 3px #ffffffbd,0 5px 18px #15394f40}#m .location-summary{font-weight:950}#m #locationDirection{color:#3f596b}.traffic-event-marker svg.traffic-anchor-line{position:absolute;overflow:visible;pointer-events:none;z-index:-1}'+'</style>');
fs.writeFileSync('dist/index.html',html);

// Keep the rare decoration independent of all map and traffic interactions.
fs.copyFileSync('rare-cats.js', 'dist/rare-cats.js');
html = fs.readFileSync(file, 'utf8').replace('</body>', '<script src="rare-cats.js"></script></body>');
fs.writeFileSync(file, html);

html = fs.readFileSync(file, 'utf8').replace('</style>','.traffic-cluster-count{position:absolute;top:-9px;right:-9px;min-width:18px;height:18px;box-sizing:border-box;padding:0 3px;border:2px solid #fff;border-radius:10px;background:#c82b3d;color:#fff;font:bold 11px/14px system-ui;text-align:center;box-shadow:0 1px 4px #17354b55;pointer-events:none}.traffic-shared-event{padding:9px 0;border-bottom:1px solid #dbe3e9}.traffic-shared-event:last-child{border:0}'+'</style>');
fs.writeFileSync(file,html);
// Trial: keep selected KP above other map overlays and hide label stems.
html = fs.readFileSync(file, 'utf8');
html = html.replace("map.getPane('kpPane').style.pointerEvents='none';", "map.getPane('kpPane').style.pointerEvents='none';map.createPane('selectedKpPane');map.getPane('selectedKpPane').style.zIndex='850';map.getPane('selectedKpPane').style.pointerEvents='none';map.getPane('markerPane').parentElement.appendChild(map.getPane('selectedKpPane'));");
html = html.replace("gmap.disabled=false;msg.textContent=", "gmap.disabled=false;if(roadChanged)drawSelected(false);else labels();msg.textContent=");
html = html.replace("const label=kpMarkers.get(id).getElement()?.querySelector('.kplabel');if(label&&label.classList.contains('picked')!==isPicked)label.classList.toggle('picked',isPicked);continue", "const existing=kpMarkers.get(id),label=existing.getElement()?.querySelector('.kplabel');if(label&&label.classList.contains('picked')!==isPicked)label.classList.toggle('picked',isPicked);prioritizeKp(existing,isPicked);continue");
html = html.replace('kpMarkers.set(id,marker)', 'prioritizeKp(marker,isPicked);kpMarkers.set(id,marker)');
html = html.replace('const kpMarkers=new Map(),', "function prioritizeKp(marker,selected){if(marker._normalKpZ===undefined)marker._normalKpZ=marker.options.zIndexOffset;const pane=selected?'selectedKpPane':'kpPane';marker.options.pane=pane;const icon=marker.getElement();if(icon&&icon.parentElement!==map.getPane(pane))map.getPane(pane).appendChild(icon);const z=selected?10000:marker._normalKpZ;if(marker.options.zIndexOffset!==z)marker.setZIndexOffset(z)}const kpMarkers=new Map(),");
html = html.replace("forEach(el=>el.classList.remove('picked'));return", "forEach(el=>el.classList.remove('picked'));labels();return");
html = html.replace('</style>', '.kpmark .kpstem{display:none}.kpmark.up .kplabel,.kpmark.down .kplabel{top:0;bottom:auto;transform:translate(-50%,-50%)}.kpmark.up .kplabel.picked,.kpmark.down .kplabel.picked{transform:translate(-50%,-50%) scale(1.18)}.leaflet-selectedKp-pane .leaflet-marker-icon{pointer-events:none}.leaflet-selectedKp-pane .kplabel{pointer-events:auto}'+'</style>');
fs.writeFileSync(file,html);

fs.copyFileSync('f-key-preview.html', 'dist/f-key-preview.html');

fs.mkdirSync('dist/assets',{recursive:true});
fs.copyFileSync('assets/genba-cat.gif','dist/assets/genba-cat.gif');

html = fs.readFileSync(file, 'utf8').replace('</style>', '.map-tools{position:relative;width:48px}.map-fullscreen-shortcut{position:absolute;left:53px;top:12px;display:flex;align-items:center;justify-content:center;width:24px;height:25px;box-sizing:border-box;border:1px solid #c8d3dd;border-bottom:3px solid #b6c5d0;border-radius:5px;background:#ffffffeb;color:#607787;font:800 12px system-ui;pointer-events:none!important;user-select:none}.map-fullscreen-shortcut:before,.map-fullscreen-shortcut:after{content:"";position:absolute;inset:-3px;border:2px solid #7296ad;border-radius:7px;pointer-events:none;animation:kpmap-shortcut-wave 3.6s ease-out infinite}.map-fullscreen-shortcut:after{animation-delay:-1.8s}@keyframes kpmap-shortcut-wave{0%{opacity:.75;transform:scale(.95)}85%,100%{opacity:0;transform:scale(1.8)}}@media(prefers-reduced-motion:reduce){.map-fullscreen-shortcut:before,.map-fullscreen-shortcut:after{animation:none;opacity:0}}'+'</style>');
fs.writeFileSync(file,html);

// Progressive detail labels, next facilities, and ten-minute new-event flags.
html=fs.readFileSync(file,'utf8');
html=html.replace('<script src="/traffic-client.js">','<script src="/traffic-new.js"></script><script src="/traffic-client.js">');
html=html.replace('</body>','<script src="/map-details.js"></script><script src="/omitted-label-dots.js"></script><script src="/next-facilities.js"></script></body>');
html=html.replace('</style>', '.distance-ring-tag{font:600 10px/16px system-ui;color:#52778e;text-align:center;text-shadow:0 0 3px white,0 0 3px white;pointer-events:none}.detail-label{position:absolute;transform:translate(-50%,8px);white-space:nowrap;background:#ffffffdc;color:#64717d;border:1px solid #d4dce2;border-radius:4px;padding:2px 4px;font:600 12px/1.2 system-ui;box-shadow:0 1px 3px #24435a15;pointer-events:none}.next-facilities{margin-left:auto;display:flex;align-items:center;flex-wrap:wrap;gap:7px;padding:8px 10px;border:1px solid #d8e2eb;border-radius:9px;background:#fff;color:#536b7d;font-size:11px;max-width:520px}.next-facilities strong{color:#28465c;font-size:12px}.next-facility-item{padding:4px 7px;background:#f4f8fb;border-radius:5px;color:#2b4e66;font-weight:750}.traffic-new{display:inline-block;vertical-align:middle;margin-right:5px;padding:2px 5px;border-radius:4px;background:#e53e4b;color:#fff;font:bold 10px/1.2 system-ui}.traffic-map-new{position:absolute;left:50%;top:-20px;transform:translateX(-50%);padding:2px 4px;border-radius:4px;background:#e53e4b;color:#fff;font:bold 9px/1 system-ui;pointer-events:none;box-shadow:0 1px 3px #a12a3544}@media(max-width:600px){.next-facilities{width:100%;max-width:none;margin-left:0;box-sizing:border-box}}'+'</style>');
fs.writeFileSync(file,html);
for(const script of ['traffic-new.js','map-details.js','omitted-label-dots.js','next-facilities.js','road-label-overlap.js'])fs.copyFileSync(script,'dist/'+script);

fs.copyFileSync('map-feature-preview.html','dist/map-feature-preview.html');

html=fs.readFileSync(file,'utf8').replace('</style>','.facility-detail .detail-label{font-size:14px;padding:3px 5px}.distance-ring-tag{transform:translate(25px,-12px);text-align:left}.distance-ring-tag,.distance-compass-tag{color:#c94a58}.distance-compass-tag{font:750 11px/16px system-ui;text-align:center;text-shadow:0 0 3px white,0 0 3px white;pointer-events:none}'+'</style>');
html=html.replace('</head>','<link rel="stylesheet" href="/closure-effects.css"></head>');
fs.writeFileSync(file,html);
fs.copyFileSync('closure-effects.css','dist/closure-effects.css');
fs.copyFileSync('closure-effect-preview.html','dist/closure-effect-preview.html');
fs.copyFileSync('facility-data.html','dist/facility-data.html');
fs.copyFileSync('facility-data.json','dist/facility-data.json');

// Zoom-dependent road strokes and road-aligned detail labels.
html=fs.readFileSync(file,'utf8');
html=html.replace('</style>', '.detail-label{font-size:12px;padding:3px 7px;letter-spacing:.12em;transform:translate(-50%,-50%) rotate(var(--detail-angle,0deg));transform-origin:center}.facility-detail .detail-label{font-size:14px;padding:3px 8px}.detail-label.detail-vertical{writing-mode:vertical-rl;text-orientation:upright;letter-spacing:.16em;padding:7px 3px}'+'</style>');
html=html.replace('</body>', `<script>(()=>{function strokes(){const z=map.getZoom(),extra=z>=16?3:z>=14?1.5:0;for(const group of [roads,sel])group.eachLayer(l=>{if(!l.setStyle||!l.options.color)return;if(l._kpmapBaseWeight===undefined)l._kpmapBaseWeight=l.options.weight;const weight=l._kpmapBaseWeight+extra+6;if(l.setRoadWeight)l.setRoadWeight(weight);else if(l.options.weight!==weight)l.setStyle({weight})})}map.on('zoomend',strokes);r.addEventListener('change',strokes);strokes()})();</script></body>`);
fs.writeFileSync(file,html);

// Keep the next facilities beside the Google Maps action, within the left half on desktop.
html=fs.readFileSync(file,'utf8');
html=html.replace('</style>', '.p{padding-top:env(safe-area-inset-top,0px);padding-bottom:calc(96px + env(safe-area-inset-bottom,0px))}.mapactions{display:flex;align-items:center;flex-wrap:wrap;gap:12px}.mapactions .next-facilities{margin:0 0 0 max(8px,calc(32vw - 190px));box-sizing:border-box;min-width:0;width:max-content;max-width:calc(18vw - 16px);padding:12px 16px;gap:8px 12px;font-size:16px;line-height:1.5}.mapactions .next-facilities strong{font-size:18px}.mapactions .next-facility-item{font-size:20px;padding:5px 9px;overflow-wrap:anywhere}@media(max-width:900px){.mapactions .next-facilities{margin-left:8px;max-width:calc(100% - 190px);padding:10px 12px;font-size:14px}.mapactions .next-facilities strong{font-size:16px}.mapactions .next-facility-item{font-size:18px}}@media(max-width:600px){.mapactions{gap:8px}.mapactions .next-facilities{margin-left:0;flex:1;max-width:none;padding:6px 8px;gap:4px 6px;font-size:12px;line-height:1.4}.mapactions .next-facilities strong{font-size:14px}.mapactions .next-facility-item{font-size:14px;padding:3px 5px}}'+'</style>');
fs.writeFileSync(file,html);

// Temporary visibility switch: keep the panel implementation and the facility
// projection cache used by the KP slider, so this can be restored later.
const showNextFacilitiesPanel = false;
if (!showNextFacilitiesPanel) {
  html=fs.readFileSync(file,'utf8').replace('</style>','.kpmap-toolbar>.mapactions{display:none!important}</style>');
  fs.writeFileSync(file,html);
}

// Shared wordless congestion icons and their comparison page.
html=fs.readFileSync(file,'utf8').replace('<script src="/traffic-client.js">','<script src="/jam-icons.js"></script><script src="/traffic-client.js">');
fs.writeFileSync(file,html);
fs.copyFileSync('jam-icons.js','dist/jam-icons.js');
fs.copyFileSync('jam-icon-preview.html','dist/jam-icon-preview.html');

fs.copyFileSync('logo-preview.html','dist/logo-preview.html');

fs.copyFileSync('header-preview.html','dist/header-preview.html');

// Selected wide Sunset brand above the road selector.
html=fs.readFileSync(file,'utf8');
html=html.replace('</style>',".kpmap-brand-header{position:relative;box-sizing:border-box;padding:24px 28px;margin:0 0 18px;background:#fffaf6;border:1px solid #f2e2d5;border-radius:12px;overflow:hidden}.kpmap-brand{display:flex;align-items:center;gap:10px;width:max-content;max-width:100%;color:#f38a25}.kpmap-brand svg{width:46px;height:46px;flex:none}.kpmap-brand span{font:950 42px/1.1 system-ui,sans-serif;letter-spacing:-1.3px;color:transparent;background:linear-gradient(110deg,#f38a25 20%,#e43c68 40%,#ffc47c 50%,#f38a25 60%);background-size:250% 100%;background-clip:text;-webkit-background-clip:text;animation:kpmap-brand-shine 8s ease-in-out infinite alternate}.kpmap-brand-header p{margin:8px 0 0 56px;font:400 11px/1.5 system-ui,sans-serif;color:#718293;letter-spacing:.1em}.kpmap-brand-header small{position:absolute;right:22px;top:16px;font:400 8px/1.5 system-ui,sans-serif;letter-spacing:.1em;color:#8f9dab}@keyframes kpmap-brand-shine{0%,25%{background-position:100% 0}75%,100%{background-position:0 0}}@media(max-width:600px){.kpmap-brand-header{padding:22px 18px;margin-bottom:14px}.kpmap-brand span{font-size:37px}.kpmap-brand-header p{font-size:10px}.kpmap-brand-header small{right:14px;top:12px;font-size:7px}}@media(prefers-reduced-motion:reduce){.kpmap-brand span{animation:none}}"+'</style>');
html=html.replace('</body>',"<script>(()=>{const panel=document.querySelector(\".p\");if(panel&&!document.querySelector(\".kpmap-brand-header\"))panel.insertAdjacentHTML(\"afterbegin\",\"<header class=\\\"kpmap-brand-header\\\" aria-label=\\\"KPMAP\\\"><div class=\\\"kpmap-brand\\\"><svg viewBox=\\\"0 0 48 48\\\" fill=\\\"none\\\" stroke=\\\"currentColor\\\" stroke-width=\\\"2.6\\\" stroke-linecap=\\\"round\\\" aria-hidden=\\\"true\\\"><path d=\\\"M11 5 5 43M37 5l6 38M24 5v6m0 6v6m0 6v6m0 6v2\\\"/></svg><span>KPMAP</span></div></header>\");})();</script>"+'</body>');
fs.writeFileSync(file,html);

// Smooth reversible logo loop and compact desktop toolbar.
html=fs.readFileSync(file,'utf8');
html=html.replace('</style>',".kpmap-toolbar{display:contents}.kpmap-toolbar>.top{align-items:center;gap:6px}.kpmap-toolbar>.top #r{width:auto;max-width:9em;field-sizing:content}.kpmap-toolbar>.top #q{box-sizing:border-box;width:7.3em;min-width:0}.kpmap-toolbar>.top :is(#go,#gmap){white-space:nowrap}.kpmap-map-credit{font-size:10px;line-height:1.5;color:#758391;text-align:right;margin:3px 0 0}.kpmap-map-credit .leaflet-control-attribution{float:none;margin:0;background:transparent;padding:0;font:inherit}@media(min-width:901px){.kpmap-toolbar{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:0 0 10px}.kpmap-toolbar .top{margin:0;flex:0 0 auto;display:flex;align-items:center;gap:6px}.kpmap-toolbar .mapactions{margin:0;flex:0 1 auto;gap:12px;flex-wrap:nowrap}.kpmap-toolbar .mapactions .next-facilities{margin-left:4px;max-width:min(520px,45vw);padding:8px 12px;gap:7px 10px}.kpmap-toolbar .mapactions .next-facilities strong{font-size:16px}.kpmap-toolbar .mapactions .next-facility-item{font-size:17px;padding:4px 7px}.kpmap-toolbar .mapactions>button{white-space:nowrap}}"+'</style>');
html=html.replace('</body>',"<script>(()=>{const top=document.querySelector(\".top\"),actions=document.querySelector(\".mapactions\");if(top&&actions){const bar=document.createElement(\"div\");bar.className=\"kpmap-toolbar\";top.before(bar);const secondary=document.createElement(\"div\");secondary.className=\"kpmap-toolbar-secondary\";bar.append(top,secondary,actions);const go=top.querySelector(\"#go\"),google=actions.querySelector(\"#gmap\");if(go&&google)go.after(google)}if(map.attributionControl){map.attributionControl.setPrefix(false);const credit=map.attributionControl.getContainer();const slot=document.createElement(\"div\");slot.className=\"kpmap-map-credit\";map.getContainer().after(slot);slot.append(credit)}})();</script>"+'</body>');
fs.writeFileSync(file,html);

// Keep location handler compatibility while removing the redundant toolbar action.
html=fs.readFileSync(file,'utf8').replace('</style>','#loc{display:none!important}</style>');
html=html.replace('</body>','<script>document.getElementById("loc")?.setAttribute("hidden","");</script></body>');
fs.writeFileSync(file,html);

// Query-only theme gallery: production appearance stays unchanged until selection.
html=fs.readFileSync(file,'utf8').replace('</body>','<script src="/ui-preview-themes.js"></script></body>');
fs.writeFileSync(file,html);
fs.copyFileSync('ui-preview-themes.js','dist/ui-preview-themes.js');
fs.copyFileSync('ui-preview.html','dist/ui-preview.html');

// Progressively shrink labels in wide views without changing their geographic anchors.
html=fs.readFileSync(file,'utf8');
html=html.replace('</style>', '#m .facility{transform:translate(-7px,-7px) scale(var(--kpmap-label-scale,1));transform-origin:7px 7px}#m .kpmark.up .kplabel,#m .kpmark.down .kplabel{transform:translate(-50%,-50%) scale(var(--kpmap-label-scale,1))}#m .kpmark.up .kplabel.picked,#m .kpmark.down .kplabel.picked{transform:translate(-50%,-50%) scale(calc(var(--kpmap-label-scale,1) * 1.18))}'+'</style>');
fs.writeFileSync(file,html);

// Draw covered road fragments above labels at 70% transparency.
html=fs.readFileSync(file,'utf8').replace('</body>', '<script src="/road-label-overlap.js"></script></body>');
fs.writeFileSync(file,html);
html=html.replace('</body>', '<script src="/render-visibility.js"></script></body>');
fs.copyFileSync('render-visibility.js','dist/render-visibility.js');
fs.writeFileSync(file,html);

// Map zoom readout and compact metric scale bar. Keep the scale below the
// location card, including safe-area padding in fullscreen on phones.
html=fs.readFileSync(file,'utf8');
html=html.replace('</style>',`
.map-zoom-readout{width:48px;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;padding:4px 2px;border:1px solid #d2dfe8;border-radius:8px;background:#fffffff0;color:#4d697d;box-shadow:0 1px 5px #23405a16;pointer-events:none;user-select:none}
.map-zoom-readout>span{font-size:8px;line-height:10px;font-weight:700}.map-zoom-value{display:block;font:800 12px/14px system-ui,sans-serif;font-variant-numeric:tabular-nums;color:#24465f}
#m .leaflet-control-scale{margin:0 calc(10px + env(safe-area-inset-right,0px)) calc(2px + env(safe-area-inset-bottom,0px)) 0;pointer-events:none}#m .leaflet-control-scale-line{box-sizing:border-box;border:2px solid #526b7d;border-top:none;background:#ffffffed;color:#29465b;padding:0 4px 1px;font:700 10px/12px system-ui,sans-serif;text-align:center;text-shadow:0 1px #fff;box-shadow:0 1px 3px #1f3d5117}
#m.map-compact-controls .map-tools{gap:4px}#m.map-compact-controls .map-tool{height:44px}#m.map-compact-controls .map-zoom-readout{padding:2px}
#m.map-compact-controls .location-panel{left:calc(80px + env(safe-area-inset-left,0px));max-width:calc(100% - 92px - env(safe-area-inset-left,0px) - env(safe-area-inset-right,0px))}#m.map-compact-controls .location-road-stack{min-width:0;flex-shrink:1}#m.map-compact-controls .location-summary{gap:8px;font-size:20px}#m.map-compact-controls .location-main{gap:5px}#m.map-compact-controls #locationDirection.is-known{font-size:20px}
</style>`);
fs.writeFileSync(file,html);

// Keep the brand compact and put road-color chips inside the upper map area.
html=fs.readFileSync(file,'utf8').replace('</style>',`
.p>.kpmap-brand-header{padding-top:4px;padding-bottom:4px;margin-bottom:6px}
#m .map-road-legend{position:absolute;top:calc(10px + env(safe-area-inset-top,0px));right:calc(10px + env(safe-area-inset-right,0px));z-index:800;display:flex;flex-wrap:wrap;justify-content:flex-end;gap:4px;width:max-content;max-width:calc(100% - 84px - env(safe-area-inset-left,0px) - env(safe-area-inset-right,0px));box-sizing:border-box;margin:0;padding:0;overflow:visible;pointer-events:auto}
#m .map-road-legend .chip{background:#fffffff0;border-color:#d8e1e7;color:#3e586a;padding:4px 6px;font-size:11px;line-height:1.3;box-shadow:0 1px 4px #23405a14;cursor:pointer}
#m .map-road-legend .chip i{width:12px;height:3px;margin-right:4px}
#m.map-fullscreen .map-fullscreen-action{top:calc(var(--kpmap-legend-height,32px) + 22px + env(safe-area-inset-top,0px))}
#m.map-fullscreen .map-tracking-status{top:calc(var(--kpmap-legend-height,32px) + 137px + env(safe-area-inset-top,0px))}

</style>`);
fs.writeFileSync(file,html);

// Selected startup animation 3: independent of map/GPS/feed initialization.
fs.copyFileSync('startup-animation.js','dist/startup-animation.js');
html=fs.readFileSync(file,'utf8');
// An inline HEAD bootstrap runs before the first body content or external app
// script. JavaScript-disabled pages never receive the covering root class.
html=html.replace('</head>','<style id="kpmap-startup-cover-style">'+fs.readFileSync('startup-cover.css','utf8')+'</style><script id="kpmap-startup-cover">'+fs.readFileSync('startup-cover.js','utf8')+'</script></head>');
html=html.replace('</body>','<script src="/startup-animation.js"></script></body>');
fs.writeFileSync(file,html);

// One shared facility projection cache supplies both the next-facility panel
// and the compact KP ruler. Versioning below also covers these new assets.
fs.copyFileSync('kp-ruler.js','dist/kp-ruler.js');
fs.copyFileSync('kp-ruler.css','dist/kp-ruler.css');
for(const asset of ['pin-plan-core.js','pin-point-icons.js','pin-plan.js','pin-plan.css'])fs.copyFileSync(asset,'dist/'+asset);
html=fs.readFileSync(file,'utf8').replace('</head>','<link rel="stylesheet" href="/kp-ruler.css"></head>');
html=html.replace('</head>','<link rel="stylesheet" href="/pin-plan.css"></head>');
const uiLayout=JSON.parse(fs.readFileSync('ui-layout.json','utf8'));
if(typeof uiLayout.sliderInMap!=='boolean')throw Error('sliderInMap must be a boolean');
html=html.replace('</body>','<script>window.KPMAPUiLayout='+JSON.stringify(uiLayout)+';</script><script src="/pin-plan-core.js"></script><script src="/pin-point-icons.js"></script><script src="/kp-ruler.js"></script><script src="/pin-plan.js"></script>'+(uiLayout.aerialBasemap===true?'<script src="/map-aerial.js"></script>':'')+'</body>');
fs.writeFileSync(file,html);

// Name-only facility search reuses the already-loaded four-route catalogue.
for(const asset of ['facility-search.js','facility-search.css'])fs.copyFileSync(asset,'dist/'+asset);
html=fs.readFileSync(file,'utf8').replace('</head>','<link rel="stylesheet" href="/facility-search.css"></head>');
html=html.replace('</body>','<script src="/facility-search.js"></script></body>');
fs.writeFileSync(file,html);

for(const asset of ['traffic-log.js','traffic-log.css']){
  if(withTrafficLog)fs.copyFileSync(asset,'dist/'+asset);
  else fs.rmSync('dist/'+asset,{force:true});
}
if(withTrafficLog){
  html=fs.readFileSync(file,'utf8').replace('</head>','<link rel="stylesheet" href="/traffic-log.css"></head>');
  fs.writeFileSync(file,html);
}

// Approved combined map hover: lift + scale + one-shot sheen.
fs.copyFileSync('map-hover.css','dist/map-hover.css');
html=fs.readFileSync(file,'utf8').replace('</head>','<link rel="stylesheet" href="/map-hover.css"></head>');
fs.writeFileSync(file,html);

fs.mkdirSync('dist/assets/jct-maps',{recursive:true});
for(const name of fs.readdirSync('assets/jct-maps'))fs.copyFileSync('assets/jct-maps/'+name,'dist/assets/jct-maps/'+name);
fs.mkdirSync('dist/assets/ic-maps',{recursive:true});
for(const name of fs.readdirSync('assets/ic-maps'))fs.copyFileSync('assets/ic-maps/'+name,'dist/assets/ic-maps/'+name);
fs.copyFileSync('junction-maps.js','dist/junction-maps.js');
fs.copyFileSync('junction-maps.css','dist/junction-maps.css');
for(const asset of ['facility-details.js','map-shortcuts.js','news-preview.html','news-ticker-preview.html','tile-reveal-preview.html','tn-selection-preview.html','tn-hatch-flow-preview.html','tn-grey-wide-preview.html','tn-calm-motion-preview.html','tn-selection-lab.html','regulation-design-preview.html','regulation-colors-preview.html','regulation-flash-preview.html','aerial-photo-preview.html','slider-layout-preview.html'])fs.copyFileSync(asset,'dist/'+asset);
html=fs.readFileSync(file,'utf8').replace('</body>','<script src="/junction-maps.js"></script><script src="/facility-details.js"></script><script src="/map-shortcuts.js"></script></body>');
html=html.replace('</head>','<link rel="stylesheet" href="/junction-maps.css"><style>#m .facility,#m .detail-label{pointer-events:auto}.kp-facility-detail{font:12px/1.7 system-ui;min-width:170px}.kp-facility-detail strong{display:block;font-size:14px}.kp-facility-detail button{margin-top:7px;padding:4px 8px}</style></head>');
html=html.replace('</head>','<style>.map-tools .map-aerial-toggle{position:absolute;left:calc(100% + 6px);bottom:0}.map-aerial-toggle span{font-size:9px;white-space:nowrap}.map-aerial-status{position:absolute;left:calc(200% + 12px);bottom:4px;border:1px solid #a6b7bf;background:white;border-radius:6px;padding:4px 7px;white-space:nowrap;color:#38515e;font-size:11px}.map-aerial-status[hidden]{display:none}#m.kpmap-aerial-enabled .kpmap-inline-credit{overflow:hidden;text-overflow:ellipsis}</style></head>');
// The ramp board pilot must not be shipped in a production build.
const withRampKp=process.env.VERCEL_ENV!=='production'&&
  (process.env.VERCEL_ENV==='preview'||process.env.KPMAP_ENV==='test');
for(const asset of ['ramp-kp.js','ramp-kp.css','toll-gates.js','toll-gates.css']){
  if(withRampKp)fs.copyFileSync(asset,'dist/'+asset);
  else fs.rmSync('dist/'+asset,{force:true});
}
if(withRampKp){
  html=html.replace('</head>','<link rel="stylesheet" href="/ramp-kp.css"><link rel="stylesheet" href="/toll-gates.css"></head>');
  html=html.replace('</body>','<script src="/toll-gates.js"></script><script src="/ramp-kp.js"></script></body>');
}
fs.copyFileSync('mobile-density.css','dist/mobile-density.css');
html=html.replace('</head>','<link rel="stylesheet" href="/mobile-density.css"></head>');
fs.writeFileSync(file,html);

// The approved 11-09 news board sits after the toolbar actions.
for(const asset of ['news-ticker.js','news-ticker.css'])fs.copyFileSync(asset,'dist/'+asset);
html=html.replace('</head>','<link rel="stylesheet" href="/news-ticker.css"></head>');
html=html.replace('</body>','<script src="/news-ticker.js"></script></body>');
fs.writeFileSync(file,html);

// The main map also supports a one-finger double-tap drag on touchscreens.
fs.copyFileSync('map-touch-zoom.js','dist/map-touch-zoom.js');
html=html.replace('</head>', `<style>
@media (any-pointer:coarse) {
  #m {-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
  #m .leaflet-popup-content,#m input,#m textarea,#m [contenteditable="true"] {
    -webkit-user-select:text;user-select:text;-webkit-touch-callout:default
  }
}
</style></head>`);
html=html.replace('</body>','<script src="/map-touch-zoom.js"></script></body>');
fs.writeFileSync(file,html);

fs.copyFileSync('map-tile-scan.js','dist/map-tile-scan.js');
fs.writeFileSync('dist/map-tile-scan.css',tileScanCSS);
html=html.replace('</head>','<link rel="stylesheet" href="/map-tile-scan.css"></head>');
html=html.replace('</body>','<script src="/map-tile-scan.js"></script></body>');
fs.writeFileSync(file,html);


// Keep page magnification separate from Leaflet's own touch zoom.
html=html.replace('</head>', `<script id="kpmap-page-touch-zoom">(() => {
  const touch=window.matchMedia?.('(pointer: coarse)');
  const viewport=document.querySelector('meta[name="viewport"]');
  if(!touch||!viewport)return;
  const normal=viewport.content;
  function sync(){viewport.content=touch.matches?normal+',maximum-scale=1,user-scalable=no':normal;}
  function stopPageMagnification(event){if(touch.matches)event.preventDefault();}
  sync();
  touch.addEventListener?.('change',sync);
  // Safari's native gesture is separate from the touch events Leaflet uses.
  for(const name of ['gesturestart','gesturechange'])
    document.addEventListener(name,stopPageMagnification,{capture:true,passive:false});
})();</script></head>`);
fs.writeFileSync(file,html);
