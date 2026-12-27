(() => {
  const list = document.getElementById('trafficList');
  const count = document.getElementById('trafficCount');
  const meta = document.getElementById('trafficMeta');
  const refresh = document.getElementById('trafficRefresh');
  const radiusSelect = document.getElementById('trafficRadius');
  const lifecycle = new AbortController();
  const listeners = { signal: lifecycle.signal };
  let pendingRequest = null;
  let trafficData = [];
  let userLocation = null;
  let trafficLayer = null;
  let intervalRenderer = null;
  let intervalLayer = null;
  let intervalRecords = [];
  let sectionByEvent = new Map(), intervalHitLayer = null, intervalHitRenderer = null;
  let intervalMarkerFrame = 0, intervalMarkerLayer = null, intervalPopup = null;
  const intervalMarkers = new Map(), sectionCore = KPMAPTrafficSections;
  let dataSignature = null;
  let mapFrame = 0;
  let zoomHooked = false;
  let renderedGroups = null, renderedScale = null, renderedBadges = null;
  let selectedEvent = null;
  let lastSuccessfulFetch = 0;
  let savedNew=null;try{savedNew=JSON.parse(sessionStorage.getItem('kpmap-traffic-new')||'null');}catch{}
  const newTracker=KPMAPTrafficNew.create(savedNew);
  const newHtml=event=>newTracker.isNew(event)?'<span class="traffic-new">NEW</span>':'';
  const updated = document.getElementById('trafficUpdated');
  const { routeByName, readFeed, distanceKm: km, isClosure, mapRank, nearbyGroups, eventAge } = KPMAPTrafficPresentation;

  // Keep a white edge; jams fade road/red, closures fade road/black.
  const intervalStyle = document.createElement('style');
  intervalStyle.id = 'kpmap-traffic-interval-style';
  intervalStyle.textContent = `
    .kpmap-traffic-interval-alert{animation:kpmap-traffic-interval-blink 1s ease-in-out infinite;pointer-events:none}
    .kpmap-traffic-interval-hit{pointer-events:stroke;cursor:pointer}
    .traffic-interval-marker{pointer-events:auto}
    @keyframes kpmap-traffic-interval-blink{0%,18%,82%,100%{opacity:0}32%,68%{opacity:1}}
    @media(prefers-reduced-motion:reduce){.kpmap-traffic-interval-alert{animation:none;opacity:1}}
  `;
  document.head.appendChild(intervalStyle);

  function intervalWidth(road) {
    const z = map.getZoom();
    return (routeByName[road] === r.value ? 14 : 11) + (z >= 16 ? 3 : z >= 14 ? 1.5 : 0);
  }
  function pathLength(path) {
    let sum=0;
    for(let i=1;i<path.length;i++)sum+=km(path[i-1],path[i]);
    return sum;
  }
  const validPoint = point => Array.isArray(point) && Number.isFinite(point[0]) && Number.isFinite(point[1]);
  function referenceInterval(route, point, wantedKm) {
    const trace = direction => KPMAPTrafficLocation.reportedJamPath(route,point,wantedKm/2,direction);
    let up = trace('up'), down = trace('down');
    // At a recorded road boundary, borrow room from the other side rather
    // than letting a short end section disappear when zoomed out.
    if ((!up || up.truncated) && down && !down.truncated) down = KPMAPTrafficLocation.reportedJamPath(route,point,wantedKm-(up ? pathLength(up.path) : 0),'down');
    else if ((!down || down.truncated) && up && !up.truncated) up = KPMAPTrafficLocation.reportedJamPath(route,point,wantedKm-(down ? pathLength(down.path) : 0),'up');
    return down && up ? [...down.path.slice().reverse(),...up.path.slice(1)] : (down || up)?.path || null;
  }
  // A section's reported geometry is fixed until the next changed feed.
  // Only the minimum screen span can force a new road trace on zoom.
  function intervalGeometry(event) {
    const route = D[routeByName[event.road]];
    if (!route || !validPoint(event.mapPoint)) return null;
    const actual = Array.isArray(event.mapPath) && event.mapPath.length > 1 && event.mapPath.every(validPoint) ? event.mapPath : null;
    const actualKm = actual ? pathLength(actual) : 0;
    const center = actualKm > .005 && event.mapPathSource !== 'reported-jam-length' ? KPMAPTrafficLocation.midpoint(actual) : event.mapPoint;
    return {route,actual,actualKm,center};
  }
  function displayInterval(record) {
    const {event,geometry}=record;
    const {route,actual,actualKm,center}=geometry;
    const zoom = map.getZoom(),pixel = map.project(center,zoom);
    const edge = map.unproject(pixel.add([72,0]),zoom);
    const minimumKm = km(center,[edge.lat,edge.lng]);
    // Deliberately display a slightly longer interval than the report. A
    // minimum screen length also keeps short/point-only alerts noticeable.
    const wantedKm = Math.min(500,Math.max(actualKm*1.15,minimumKm));
    if(record.wantedKm===wantedKm)return record.path;
    record.wantedKm=wantedKm;
    if (event.mapPathSource === 'reported-jam-length') {
      const direction = /^上り/.test(event.direction) ? 'up' : /^下り/.test(event.direction) ? 'down' : null;
      const traced = KPMAPTrafficLocation.reportedJamPath(route,center,wantedKm,direction);
      if (traced && pathLength(traced.path) >= wantedKm*.98) return traced.path;
    }
    return referenceInterval(route,center,wantedKm) || actual;
  }
  function updateIntervalWidths() {
    const zoom = map.getZoom();
    for (const record of intervalRecords) {
      if (record.zoom !== zoom) {
        const path = displayInterval(record);
        if (path && path!==record.path) {
          record.path=path;record.anchorIndex=null;
          record.lines.forEach(line => line.setLatLngs(path));
        }
        record.zoom = zoom;
      }
      for (const line of record.lines) {
        const base = intervalWidth(line.options.trafficRoad);
        const weight = line.options.intervalHit ? Math.max(26,base+10) : base + (line.options.intervalEdge ? 3 : 0);
        if (line.options.weight !== weight) line.setStyle({weight});
      }
    }
    scheduleIntervalMarkers();
  }
  map.on('zoomend', updateIntervalWidths);
  r.addEventListener('change', updateIntervalWidths, listeners);
  const samePoint=(a,b)=>a===b||(validPoint(a)&&validPoint(b)&&a[0]===b[0]&&a[1]===b[1]);
  function sameInterval(a,b){
    if(a.id!==b.id||a.kind!==b.kind||a.category!==b.category||a.direction!==b.direction||
       a.mapPathSource!==b.mapPathSource||!samePoint(a.mapPoint,b.mapPoint))return false;
    const x=a.mapPath,y=b.mapPath;
    return x===y||(Array.isArray(x)&&Array.isArray(y)&&x.length===y.length&&x.every((p,i)=>samePoint(p,y[i])));
  }
  function renderIntervals() {
    const sections=sectionCore.build(trafficData,D,routeByName,KPMAPTrafficLocation,km);
    sectionByEvent=new Map(sections.flatMap(section=>section.events.map(event=>[event,section])));
    // Keep the complete draw order (closures above jams). An unrelated report
    // or a text change should not rebuild four layers per unchanged interval.
    const intervals=sections.slice().sort((a,b)=>mapRank(b)-mapRank(a));
    if(intervals.length && intervals.length===intervalRecords.length &&
        intervals.every((event,i)=>sameInterval(intervalRecords[i].event,event))){
      intervals.forEach((event,i)=>{intervalRecords[i].event=event;});
      scheduleIntervalMarkers();return;
    }
    intervalRecords = [];
    if (intervalLayer) intervalLayer.clearLayers();
    else intervalLayer = L.layerGroup().addTo(map);
    if(intervalHitLayer)intervalHitLayer.clearLayers();else intervalHitLayer=L.layerGroup().addTo(map);
    if (!intervals.length) {scheduleIntervalMarkers();return;}
    if (!map.getPane('trafficIntervalPane')) {
      map.createPane('trafficIntervalPane');
      // Match the normal road overlay pane; labels and icons stay above these strokes.
      map.getPane('trafficIntervalPane').style.zIndex = getComputedStyle(map.getPane('overlayPane')).zIndex || '400';
      map.getPane('trafficIntervalPane').style.pointerEvents = 'none';
    }
    if (!intervalRenderer) intervalRenderer = L.svg({ pane: 'trafficIntervalPane', padding: .5 });
    if(!map.getPane('trafficIntervalHitPane')){map.createPane('trafficIntervalHitPane');map.getPane('trafficIntervalHitPane').style.zIndex='440';map.getPane('trafficIntervalHitPane').style.pointerEvents='none';}
    if(!intervalHitRenderer)intervalHitRenderer=L.svg({pane:'trafficIntervalHitPane',padding:.5});
    for (const event of intervals) {
      const route = D[routeByName[event.road]];
      if (!route?.color) continue;
      const record={event,geometry:intervalGeometry(event),zoom:map.getZoom()};
      if(!record.geometry)continue;
      const path = displayInterval(record);
      if (!path || path.length < 2) continue;
      const options = { renderer: intervalRenderer, pane: 'trafficIntervalPane',
        interactive: false, lineCap: 'round', lineJoin: 'round', opacity: 1, trafficRoad: event.road,
        trafficApproximate: true, trafficCategory: event.category };
      const weight = intervalWidth(event.road);
      const edge = L.polyline(path, { ...options, color: '#fff', weight: weight + 3, intervalEdge: true,
        className: 'kpmap-traffic-interval-edge' }).addTo(intervalLayer);
      const base = L.polyline(path, { ...options, color: route.color, weight,
        className: 'kpmap-traffic-interval-road' }).addTo(intervalLayer);
      const alert = L.polyline(path, { ...options,
        color: event.kind==='closed'?'#17191e':event.kind==='snow'?'#f57c00':event.kind==='speed'?'#ffd21f':'#e83d45', weight,
        className: 'kpmap-traffic-interval-alert' }).addTo(intervalLayer);
      const hit=L.polyline(path,{...options,renderer:intervalHitRenderer,pane:'trafficIntervalHitPane',interactive:true,bubblingMouseEvents:false,
        color:'#fff',opacity:0,weight:Math.max(26,weight+10),intervalHit:true,className:'kpmap-traffic-interval-hit'}).addTo(intervalHitLayer);
      record.path=path;record.lines=[edge,base,alert,hit];
      hit.on('click',click=>showIntervalDetails(record,click));intervalRecords.push(record);
    }
    scheduleIntervalMarkers();
  }
  const escapeHtml = value => String(value || '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);
  function locateEvents(events) {
    KPMAPTrafficLocation.resolveEvents(events, D, window.KPMAP_TRAFFIC_LANDMARKS || { routes: {} }, routeByName);
  }

  function colorFor(category) {
    if (['closed', 'accident', 'broken', 'falling'].includes(category)) return '#ff4f5e';
    if (category === 'jam') return '#ff6f32';
    if (['oneLane', 'laneRestriction', 'underRegulation'].includes(category)) return '#8aca00';
    if (category === 'ramp') return '#ffb23f';
    return '#53c8f5';
  }
  const directionLabel = value => String(value || '').split(/[：:]/)[0].trim();

  function popupHtml(event) {
    const [summary, road, location] = KPMAPTrafficPresentation.popupLines(event);
    return '<strong>' + newHtml(event) + escapeHtml(summary) + '</strong><br>' +
      escapeHtml(road) + '<br>' + escapeHtml(location);
  }
  function sectionHtml(section){
    if(section.events.length===1)return popupHtml(section.events[0]);
    const names={jam:'渋滞',closed:'通行止め',snow:'冬用タイヤ規制',speed:'速度規制'};
    return '<strong>'+escapeHtml(names[section.kind]||'交通情報')+'（連続区間）</strong><br>'+escapeHtml(section.road+' '+directionLabel(section.direction))+
      '<br><b>'+escapeHtml(section.rangeTitle)+'</b>'+section.events.map(event=>'<div class="traffic-shared-event">'+popupHtml(event)+'</div>').join('');
  }
  function sectionsHtml(items){
    const unique=[...new Set(items)].sort((a,b)=>mapRank(a)-mapRank(b));
    return unique.length===1?sectionHtml(unique[0]):'<strong>この位置の交通情報 '+unique.length+'区間</strong>'+unique.map(section=>'<div class="traffic-shared-event">'+sectionHtml(section)+'</div>').join('');
  }
  function detailsForEvents(events){
    const units=[],seen=new Set();
    for(const event of events){const section=sectionByEvent.get(event),key=section||event;if(seen.has(key))continue;seen.add(key);units.push(section?sectionHtml(section):popupHtml(event));}
    return units.length===1?units[0]:'<strong>近くの交通情報 '+events.length+'件</strong>'+units.map(content=>'<div class="traffic-shared-event">'+content+'</div>').join('');
  }
  function nearPath(point,path,limit){
    let a=map.latLngToContainerPoint(path[0]);
    for(let i=1;i<path.length;i++){
      const b=map.latLngToContainerPoint(path[i]);
      const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((point.x-a.x)*dx+(point.y-a.y)*dy)/(dx*dx+dy*dy||1)));
      if(Math.hypot(point.x-a.x-t*dx,point.y-a.y-t*dy)<=limit)return true;
      a=b;
    }
    return false;
  }
  function intervalsAt(road,latlng){
    const point=map.latLngToContainerPoint(latlng),limit=Math.max(16,intervalWidth(road)/2+6);
    return intervalRecords.filter(record=>record.event.road===road&&nearPath(point,record.path,limit));
  }
  function showIntervalDetails(record,click){
    if(click.originalEvent)L.DomEvent.stopPropagation(click.originalEvent);
    const latlng=click.latlng||record.event.mapPoint,road=record.event.road;
    const nearby=intervalsAt(road,latlng);
    if(!nearby.includes(record))nearby.push(record);
    const popup=L.popup({pane:'trafficPopupPane',maxWidth:340,maxHeight:Math.min(420,map.getSize().y*.65)}).setLatLng(latlng).setContent(sectionsHtml(nearby.map(item=>item.event)));
    intervalPopup={popup,road,nearby,records:intervalRecords};
    popup.on('remove',()=>{if(intervalPopup?.popup===popup)intervalPopup=null;});popup.openOn(map);
  }
  function refreshIntervalPopup(){
    if(!intervalPopup)return;
    // Keep the clicked position, not the original set of report IDs. A jam
    // can shrink past it, or another restriction can start at the same point.
    // Text-only updates reuse the records, so no extra path search is needed.
    if(intervalPopup.records!==intervalRecords){
      intervalPopup.records=intervalRecords;
      intervalPopup.nearby=intervalsAt(intervalPopup.road,intervalPopup.popup.getLatLng());
    }
    if(!intervalPopup.nearby.length){intervalPopup.popup.remove();return;}
    const content=sectionsHtml(intervalPopup.nearby.map(item=>item.event));
    if(intervalPopup.popup.getContent()!==content)intervalPopup.popup.setContent(content);
  }
  function scheduleIntervalMarkers(){
    if(!intervalRecords.length&&!intervalMarkers.size)return;
    if(!intervalMarkerFrame&&!document.hidden)intervalMarkerFrame=requestAnimationFrame(()=>{intervalMarkerFrame=0;renderIntervalMarkers();});
  }
  function renderIntervalMarkers(){
    if(document.hidden)return;
    if(!intervalMarkerLayer)intervalMarkerLayer=L.layerGroup().addTo(map);
    const bounds=map.getBounds().pad(.2),box={south:bounds.getSouth(),north:bounds.getNorth(),west:bounds.getWest(),east:bounds.getEast()},zoom=map.getZoom();
    const scale=(zoom<13?.75:zoom<15?.875:1)*(map.getSize().x<=700?.8:1),gap=Math.round(32*scale)+12;
    const anchors=[],pixels=new Map();
    let primary;
    for(const record of intervalRecords){
      if(!record.anchorIndex||record.anchorZoom!==zoom){
        record.anchorIndex=sectionCore.anchorIndex(record.path,point=>map.project(point,zoom));
        record.anchorZoom=zoom;
      }
      for(const anchor of record.anchorIndex(box)){
        primary??=[...new Set(trafficData.map(event=>event.mapMarker).filter(Boolean))].map(marker=>map.latLngToContainerPoint(marker.getLatLng()));
        const pixel=map.latLngToContainerPoint(anchor.point);
        if(primary.some(other=>Math.abs(other.x-pixel.x)<gap&&Math.abs(other.y-pixel.y)<gap))continue;
        pixels.set(anchor.point,pixel);
        anchors.push({...record.event,mapPoint:anchor.point,section:record.event,anchorKey:anchor.key});
      }
    }
    const groups=KPMAPTrafficPresentation.screenGroups(anchors,point=>pixels.get(point),gap),wanted=new Set();
    for(const group of groups){
      const key=JSON.stringify(group.map(item=>item.section.id+':'+item.anchorKey).sort());wanted.add(key);
      const sections=[...new Set(group.map(item=>item.section))],events=[...new Set(sections.flatMap(section=>section.events))].sort((a,b)=>mapRank(a)-mapRank(b));
      const event=events[0],pane='trafficPriority'+mapRank(event);
      if(!map.getPane(pane)){map.createPane(pane);map.getPane(pane).style.zIndex=String(660-mapRank(event));map.getPane('markerPane').parentElement.appendChild(map.getPane(pane));}
      const title=event.road+' '+event.categoryLabel+'（区間）';
      const signature=JSON.stringify([scale,title,...events.map(e=>[e.category,e.title,e.reason,e.detail,e.road])]);
      let entry=intervalMarkers.get(key);
      if(entry&&entry.marker.options.pane!==pane){intervalMarkerLayer.removeLayer(entry.marker);intervalMarkers.delete(key);entry=null;}
      if(!entry){
        const marker=L.marker(group[0].mapPoint,{pane,icon:makeIcon(events,scale,'traffic-interval-marker',false),zIndexOffset:5000,bubblingMouseEvents:false,
          title,keyboard:true}).addTo(intervalMarkerLayer);
        marker.bindPopup(sectionsHtml(sections),{pane:'trafficPopupPane'});entry={marker,signature,sectionId:sections[0].id};intervalMarkers.set(key,entry);
        marker.on('click',click=>{const record=intervalRecords.find(item=>item.event.id===entry.sectionId);if(record)showIntervalDetails(record,click);});
      }else{
        if(!entry.marker.getLatLng().equals(group[0].mapPoint))entry.marker.setLatLng(group[0].mapPoint);
        if(entry.signature!==signature){
          entry.marker.options.title=title;
          entry.marker.setIcon(makeIcon(events,scale,'traffic-interval-marker',false));
          entry.marker.getElement().title=title;
          entry.signature=signature;
        }
        const content=sectionsHtml(sections);if(entry.marker.getPopup().getContent()!==content)entry.marker.setPopupContent(content);
        entry.sectionId=sections[0].id;
      }
    }
    for(const [key,entry]of intervalMarkers)if(!wanted.has(key)){intervalMarkerLayer.removeLayer(entry.marker);intervalMarkers.delete(key);}
  }
  map.on('moveend rotate resize',scheduleIntervalMarkers);
  const isRestriction = event => ['oneLane', 'laneRestriction', 'underRegulation'].includes(event.category) ||
    (event.category !== 'closed' && /工事|作業/.test(event.reason || ''));

  function signFor(event) {
    const category = event.category;
    const snowTires = category === 'snowTires';
    // Lucide snowflake (ISC); see vendor/lucide-LICENSE.txt.
    const snowflake = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m10 20-1.25-2.5L6 18M10 4 8.75 6.5 6 6m8 14 1.25-2.5L18 18m-4-14 1.25 2.5L18 6m-1 15-3-6h-4m7-12-3 6 1.5 3M2 12h6.5L10 9m10 1-1.5 2 1.5 2M22 12h-6.5L14 15M4 10l1.5 2L4 14m3 7 3-6-1.5-3M7 3l3 6h4"/></svg>';
    const lane = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M7 27V18L15 10V5M24 5V27" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/><path d="M17 16V27" stroke="currentColor" stroke-width="2" stroke-dasharray="3 2"/><path d="M10 5h10l-5 6z" fill="currentColor"/></svg>';
    const alternating = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M9 27V6m-5 5 5-5 5 5M23 5v21m-5-5 5 5 5-5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const symbols = { closed: '×', ramp: '×', accident: '!', broken: '!', falling: '!', jam: KPMAPJamIcons[0].html };
    const warning = ['accident', 'broken', 'falling', 'closed', 'ramp'].includes(category);
    return { closure:isClosure(event), snowTires, html: isClosure(event)?'×':snowTires ? snowflake : category === 'oneLane' ? alternating : category === 'jam' ? symbols.jam : isRestriction(event) ? lane : symbols[category] || '!', warning };
  }
  function scheduleMap() {
    if (mapFrame) return;
    mapFrame = requestAnimationFrame(() => { mapFrame = 0; renderMap(); });
  }
  const badgeState = () => trafficData.map(event => newTracker.isNew(event)).join();
  function refreshBadges() {
    const badges = badgeState();
    if (badges !== renderedBadges) renderMap(badges);
  }
  // A list selection may be the second or later item in a cluster. Keep
  // that report selected while the map zooms in and separates the markers.
  function openEventPopup(event) {
    if (!event?.mapMarker) return;
    event.mapMarker.openPopup();
    selectedEvent = event;
  }
  function clearSelection() { selectedEvent = null; }
  map.on('popupclose', clearSelection);
  function makeIcon(events,scale,className='traffic-event-marker',showNew=true){
    const event=events[0];
      const sign = signFor(event);
      const visualScale=scale*(sign.closure||event.category==='jam'?1.2:1);
      const markerSize=Math.round((sign.closure?36:32)*visualScale);
      return L.divIcon({
        className, iconSize: [markerSize, markerSize], iconAnchor: [markerSize / 2, markerSize / 2],
          html: '<span class="traffic-pin' + (sign.warning ? ' warning' : '') + (sign.closure ? ' closure effect-color effect-wave' : event.category === 'jam' ? ' jam' : '') + (sign.snowTires ? ' snow-tires' + (event.road === '山陽道' ? ' snow-sanyo' : '') : '') +
          '" style="transform:scale(' + visualScale + ');transform-origin:top left" role="img" aria-label="' +
          escapeHtml(event.categoryLabel + (events.length > 1 ? '・交通情報' + events.length + '件' : '')) + '">' + (sign.closure?'<span class="closure-symbol">'+sign.html+'</span>':sign.html) + '<span class="traffic-icon-gloss" aria-hidden="true"><span class="traffic-icon-sheen"></span></span></span>' + (events.length > 1 ? '<span class="traffic-cluster-count">' + events.length + '</span>' : '') + (showNew&&events.some(e=>newTracker.isNew(e))?'<span class="traffic-map-new">NEW</span>':'')
      });
  }
  function renderMap(badges = badgeState()) {
    const scale = (map.getZoom() < 13 ? .75 : map.getZoom() < 15 ? .875 : 1) * (map.getSize().x <= 700 ? .8 : 1);
    const size = Math.round(32 * scale);
    const groups = KPMAPTrafficPresentation.screenGroups(trafficData,
      point => map.latLngToContainerPoint(point), size + 12);
    // Leaflet already moves existing geographic markers on pan/zoom/rotation.
    // Recreate icons only when grouping, scale, event objects or NEW badges
    // actually change; keep live popup/focus state during heading animation.
    if (renderedScale === scale && renderedBadges === badges && renderedGroups &&
        groups.length === renderedGroups.length && groups.every((group, i) =>
          group.length === renderedGroups[i].length && group.every((event,j) => event === renderedGroups[i][j]))) return;
    // A refreshed feed has new event objects; only the previous groups still
    // point to the open marker. Match by report identity, excluding its text.
    const openGroup = renderedGroups?.find(group => group[0].mapMarker?.isPopupOpen());
    const popupEvent = openGroup?.includes(selectedEvent) ? selectedEvent : openGroup?.[0];
    renderedGroups = groups; renderedScale = scale; renderedBadges = badges;
    const uprightPane = map.getPane('markerPane').parentElement;
    const kpPane = map.getPane('kpPane');
    if (kpPane && kpPane.parentElement !== uprightPane) uprightPane.appendChild(kpPane);
    if (!map.getPane('trafficPopupPane')) {
      map.createPane('trafficPopupPane');
      map.getPane('trafficPopupPane').style.zIndex = '750';
      uprightPane.appendChild(map.getPane('trafficPopupPane'));
    }
    if (trafficLayer) trafficLayer.clearLayers();
    else trafficLayer = L.layerGroup().addTo(map);
    if (!map.getPane('trafficPane')) {
      map.createPane('trafficPane');
      map.getPane('trafficPane').style.zIndex = '650';
    }
    if (!zoomHooked) {
      map.on('zoomend rotate resize', scheduleMap);
      zoomHooked = true;
    }
    // Group nearby screen anchors; zooming in naturally separates distinct locations.
    for (const event of trafficData) event.mapMarker = null;
    for (const events of groups) {
      const event = events[0];
      const rank = mapRank(event), pane = 'trafficPriority' + rank;
      if (!map.getPane(pane)) {
        map.createPane(pane);
        map.getPane(pane).style.zIndex = String(660 - rank);
        uprightPane.appendChild(map.getPane(pane));
      }
      const icon=makeIcon(events,scale);
      const marker = L.marker(event.mapPoint, { pane, icon, zIndexOffset: 5000, keyboard: true,
        title: event.road + ' ' + event.categoryLabel + ' ' + event.title + (events.length > 1 ? '（交通情報' + events.length + '件）' : '') });
      marker.bindPopup(detailsForEvents(events), { pane: 'trafficPopupPane' });
      marker.addTo(trafficLayer);
      events.forEach(e=>{e.mapMarker = marker;});
    }
    if (popupEvent) {
      const key = sectionCore.eventKey(popupEvent);
      openEventPopup(trafficData.find(event => sectionCore.eventKey(event) === key));
    }
    refreshIntervalPopup();
    scheduleIntervalMarkers();
    map.fire("trafficrendered");
  }
  function updateMapMeta() {
    const placed = trafficData.filter(e => e.mapPoint).length;
    meta.textContent = '地図 ' + placed + '件 ・ 一覧は現在地周辺' + (placed < trafficData.length ? ' ・ 位置未確認 ' + (trafficData.length - placed) + '件' : '');
  }

  function unresolvedHtml() {
    const unknown = trafficData.filter(e => !e.mapPoint).sort((a, b) => mapRank(a) - mapRank(b));
    if (!unknown.length) return '';
    return '<details class="traffic-unresolved"><summary>位置未確認 ' + unknown.length + '件（周辺かどうかは不明）</summary>' +
      unknown.map(event => '<article class="traffic-card"><div class="traffic-loc">' + escapeHtml(event.road) + '　' +
        escapeHtml(event.title) + '</div><div class="traffic-tags">' +
        [event.categoryLabel, directionLabel(event.direction), event.reason, event.detail].filter(Boolean).map(escapeHtml).join(' ・ ') +
        '</div><small>施設の位置を確認中です</small></article>').join('') + '</details>';
  }

  let listHtmlCache = null, listEvents = [];
  let listLayout = null;
  function updateListHtml(html) {
    if (html === listHtmlCache) return;
    list.innerHTML = html;
    listHtmlCache = html;
  }
  list.addEventListener('click', event => {
    const card = event.target.closest('[data-event]');
    if (!card || !list.contains(card)) return;
    const item = listEvents[Number(card.dataset.event)]?.event;
    if (!item?.mapPoint) return;
    window.dispatchEvent(new CustomEvent('kpmap-browse-map'));
    map.setView(item.mapPoint, Math.max(map.getZoom(), 14));
    openEventPopup(item);
  }, listeners);
  function renderList() {
    if (dataSignature === null) {
      if (updated.classList.contains('is-stale')) {
        count.textContent = '未取得';
        updateListHtml('<div class="traffic-empty">交通情報を取得できませんでした。通信状況を確認して更新してください。</div>');
      }
      return;
    }
    if (!userLocation) {
      count.textContent = '現在地待ち';
      listEvents = [];
      listLayout = null;
      updateListHtml('<div class="traffic-empty">周辺の詳細を見るには、地図の「現在地」ボタンを押してね📍 地図には位置を確認できた情報を表示中だよ。</div>' + unresolvedHtml());
      return;
    }
    const radius = Number(radiusSelect.value) || 20;
    const groups = nearbyGroups(trafficData, userLocation, radius);
    const countText = groups.count + '件（' + radius + 'km以内）';
    if (count.textContent !== countText) count.textContent = countText;
    const ordered = [...groups.priority, ...groups.regulation];
    const badgeKey = ordered.map(item => newTracker.isNew(item.event)).join();
    const now = Date.now();
    const ages = ordered.map(item => eventAge(item.event.occurredAt,now));
    const ageKey = ages.map(Boolean).join();
    // A moving GPS fix usually changes only the rounded distances. Reuse the
    // buttons so focus, open details and delegated event references survive.
    const sameLayout = listLayout && listLayout.source === trafficData && listLayout.radius === radius &&
      listLayout.priorityCount === groups.priority.length && listLayout.badgeKey === badgeKey &&
      listLayout.ageKey === ageKey &&
      ordered.length === listEvents.length && ordered.every((item, i) => item.event === listEvents[i].event);
    if (sameLayout) {
      listEvents = ordered;
      let changed = false;
      ordered.forEach((item, i) => {
        const distance = '約' + item.distance.toFixed(1) + 'km', node = listLayout.distances[i];
        if (node && node.textContent !== distance) { node.textContent = distance; changed = true; }
        const age = listLayout.ages[i], text = ages[i];
        if (age && age.textContent !== text) { age.textContent = text; changed = true; }
      });
      if (changed) listHtmlCache = null;
      return;
    }
    const card = ({ event, distance }, index) =>
      '<button type="button" class="traffic-card" data-event="' + index + '" style="border-left-color:' + colorFor(event.category) + '">' +
      '<span class="traffic-loc">' + newHtml(event) + escapeHtml(event.road) + '　' + escapeHtml(event.title) + '</span>' +
      '<span class="traffic-tags">' +
      [event.categoryLabel, directionLabel(event.direction), event.reason, event.detail].filter(Boolean)
        .map(tag => '<span class="traffic-tag">' + escapeHtml(tag) + '</span>').join('') +
      '<span class="traffic-distance">約' + distance.toFixed(1) + 'km</span></span>' + ageHtml(event,ages[index]) + '</button>';
    let index = 0;
    const groupHtml = (title, entries, css) => entries.length ?
      '<section class="traffic-group ' + css + '"><h3>' + title + '<small>' + entries.length + '件・近い順</small></h3><div class="traffic-group-cards">' +
      entries.map(item => card(item, index++)).join('') + '</div></section>' : '';
    listEvents = ordered;
    const nextHtml = groups.count ?
      groupHtml('通行止め・事故・故障車・落下物・その他', groups.priority, 'traffic-priority-group') +
      groupHtml('工事・交通規制', groups.regulation, 'traffic-regulation-group') :
      '<div class="traffic-empty">現在地から' + radius + 'km以内に交通情報はありません。</div>';
    updateListHtml(nextHtml + unresolvedHtml());
    listLayout = { source: trafficData, radius, priorityCount: groups.priority.length, badgeKey, ageKey,
      distances: Array.from(list.querySelectorAll('[data-event] .traffic-distance')),
      ages: Array.from(list.querySelectorAll('[data-event]')).map(card => card.querySelector('.traffic-age')) };
  }

  function ageHtml(event,text) {
    return text ? '<small class="traffic-age" data-occurred-at="' + escapeHtml(event.occurredAt) + '">' + text + '</small>' : '';
  }
  function showUpdateTime(timestamp) {
    const time = Date.parse(timestamp);
    const clock = new Intl.DateTimeFormat('ja-JP', { timeZone: 'Asia/Tokyo', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(time));
    updated.textContent = clock + ' 更新（取得時刻）';
    updated.dateTime = new Date(time).toISOString();
    updated.title = new Intl.DateTimeFormat('ja-JP', { timeZone: 'Asia/Tokyo', dateStyle: 'medium', timeStyle: 'short' }).format(new Date(time));
  }

  async function load() {
    if (pendingRequest || lifecycle.signal.aborted) return false;
    refresh.disabled = true;
    refresh.textContent = '取得中…';
    const controller = new AbortController();
    pendingRequest = controller;
    const timeout = setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch('/api/traffic?ts=' + Date.now(), { cache: 'no-store', signal: controller.signal });
      const data = await response.json();
      if (lifecycle.signal.aborted) return false;
      if (!response.ok) throw new Error(data?.error || '取得エラー');
      const events = readFeed(data, window.KPMAPTrafficLog?.lastFetch || updated.dateTime);
      const signature = JSON.stringify(events);
      const changed = signature !== dataSignature;
      if (changed) trafficData = events;
      window.KPMAPTrafficLog?.record(events,data.fetchedAt);
      newTracker.update(trafficData);try{sessionStorage.setItem('kpmap-traffic-new',JSON.stringify(newTracker.snapshot()));}catch{}
      lastSuccessfulFetch = Date.now();
      showUpdateTime(data.fetchedAt);
      updated.classList.remove('is-stale');
      if (changed) {
        locateEvents(trafficData);
        renderIntervals();
        renderMap();
        dataSignature = signature;
      } else refreshBadges();
      updateMapMeta();
      renderList();
      return true;
    } catch (error) {
      if (lifecycle.signal.aborted) return false;
      window.KPMAPTrafficLog?.failure();
      console.error('KPMAP traffic', error);
      updated.classList.add('is-stale');
      if (dataSignature === null) {
        updated.textContent = '更新時刻なし';
        meta.textContent = '交通情報の有無は確認できません。';
        renderList();
      } else meta.textContent = '更新に失敗しました。前回取得した情報を表示しています。';
      return false;
    } finally {
      clearTimeout(timeout);
      pendingRequest = null;
      refresh.disabled = false;
      refresh.textContent = '更新';
    }
  }

  window.addEventListener('kpmap-location', event => {
    userLocation = [event.detail.lat, event.detail.lng];
    renderList();
  }, listeners);
  window.addEventListener('kpmap-location-error', () => {
    userLocation = null;
    renderList();
  }, listeners);
  radiusSelect.addEventListener('change', renderList, listeners);
  refresh.addEventListener('click', load, listeners);
  load();
  const timer = setInterval(async () => {
    if (lifecycle.signal.aborted) return;
    if (document.hidden) {if(!pendingRequest)await window.KPMAPTrafficLog?.collect(lifecycle.signal);return;}
    const loaded = await load();
    if (lifecycle.signal.aborted) return;
    // Successful loads already update badges and the list. A failed or busy
    // load still needs local badge expiry, distance and occurrence-age upkeep.
    if (!loaded && trafficData.length) {
      refreshBadges();
      renderList();
    }
    document.querySelectorAll('.traffic-age[data-occurred-at]').forEach(el => {
      const text = eventAge(el.dataset.occurredAt);
      if (el.textContent !== text) el.textContent = text;
    });
  }, 60000);
  document.addEventListener('visibilitychange', () => {
    document.documentElement.classList.toggle('kpmap-traffic-motion-paused', document.hidden);
    if (!document.hidden) scheduleIntervalMarkers();
    if (!document.hidden && Date.now() - lastSuccessfulFetch >= 30000) load();
  }, listeners);
  document.documentElement.classList.toggle('kpmap-traffic-motion-paused', document.hidden);
  window.addEventListener('online', load, listeners);
  map.on('unload', () => {
    lifecycle.abort();
    pendingRequest?.abort();
    clearInterval(timer);
    if (mapFrame) cancelAnimationFrame(mapFrame);
    if (intervalMarkerFrame) cancelAnimationFrame(intervalMarkerFrame);
    intervalMarkers.clear();
    map.off('zoomend rotate resize', scheduleMap);
    map.off('moveend rotate resize', scheduleIntervalMarkers);
    map.off('zoomend', updateIntervalWidths);
    map.off('popupclose', clearSelection);
  });
})();
