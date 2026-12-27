(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else{root.KPMAPFacilitySearch=api;api.mount(root);}
})(typeof window==='undefined'?globalThis:window,function(){
  'use strict';
  const labels={tunnel:'TN',bridge:'橋',bus_stop:'バス停',services:'施設',motorway_junction:'IC'};
  function normalize(value){
    return String(value||'').normalize('NFKC').toLowerCase()
      .replace(/スマートインターチェンジ/g,'sic').replace(/インターチェンジ/g,'ic')
      .replace(/ジャンクション/g,'jct').replace(/サービスエリア/g,'sa')
      .replace(/パーキングエリア/g,'pa').replace(/トンネル/g,'tn')
      .replace(/[\s・;／/‐‑–—ー\-_()（）]/g,'');
  }
  function isKpQuery(value){
    return /^(?:kp\s*|キロポスト\s*)?\d+(?:\.\d+)?(?:\s*(?:kp|キロポスト))?$/i.test(String(value).normalize('NFKC').trim());
  }
  function near(a,b){
    const lat=(a[0]-b[0])*111.2,lng=(a[1]-b[1])*111.2*Math.cos(a[0]*Math.PI/180);
    return lat*lat+lng*lng<.36;
  }
  function buildIndex(routes,catalogue){
    const entries=[];
    for(const [roadKey,road]of Object.entries(routes||{})){
      const seen=new Map();
      function add(record,point){
        if(!Array.isArray(point)||!point.every(Number.isFinite)||Math.abs(point[0])>90||Math.abs(point[1])>180)return;
        const name=String(record.name||'').split(';').at(-1).trim();if(!name)return;
        const key=normalize(name),group=seen.get(key)||[];
        const smart=name.match(/^(.*?)(SA|PA|BS)?\/?SIC$/i);
        const smartNames=smart?[smart[1]+'スマートIC',...(smart[2]&&smart[2]!=='BS'?[smart[1]+smart[2]+'スマートIC']:[])]:[];
        const names=[name,record.name,...smartNames,...(Array.isArray(record.aliases)?record.aliases:[])].map(normalize).filter(Boolean);
        const duplicate=group.find(x=>near(x.point,point));
        if(duplicate){duplicate.terms=[...new Set([...duplicate.terms,...names])];return;}
        const type=labels[record.type]||record.type||'施設';
        const entry={id:entries.length,record,name,roadKey,roadName:road.name,color:road.color,type,point:[point[0],point[1]],terms:[...new Set(names)],roadTerm:normalize(road.name)};
        entries.push(entry);group.push(entry);seen.set(key,group);
      }
      for(const record of road.facilities||[])add(record,[record.lat,record.lng]);
      for(const record of catalogue?.routes?.[roadKey]||[]){
        if(['tunnel','bridge','bus_stop','services','motorway_junction','IC','JCT','SA','PA','SIC'].includes(record.type))add(record,record.point);
      }
    }
    return entries;
  }
  function search(index,value,limit=20){
    const raw=String(value||'').normalize('NFKC').trim();
    if(!raw||isKpQuery(raw))return {items:[],total:0,kpOnly:isKpQuery(raw)};
    const tokens=raw.split(/\s+/).map(normalize).filter(Boolean),whole=normalize(raw);
    if(!tokens.length)return {items:[],total:0,kpOnly:false};
    const matched=index.filter(x=>tokens.every(t=>x.roadTerm.includes(t)||x.terms.some(n=>n.includes(t))));
    const rank=x=>x.terms.includes(whole)?0:x.terms.some(n=>n.startsWith(whole))?1:2;
    matched.sort((a,b)=>rank(a)-rank(b)||a.name.localeCompare(b.name,'ja')||a.roadName.localeCompare(b.roadName,'ja'));
    return {items:matched.slice(0,limit),total:matched.length,kpOnly:false};
  }
  function mount(root){
    const doc=root.document,toolbar=doc?.querySelector('.kpmap-toolbar');
    if(!toolbar||doc.getElementById('facilitySearch'))return;
    const routes=typeof D==='undefined'?null:D,mapInstance=typeof map==='undefined'?null:map;
    if(!routes||!mapInstance||!root.L)return;
    // Most sessions only need KP navigation. Build the search index once
    // on the first facility query, avoiding startup work and retained objects.
    let index=null;
    const box=doc.createElement('div');box.className='kp-facility-search';box.setAttribute('role','search');box.setAttribute('aria-label','施設名検索');
    box.innerHTML='<div class="kp-facility-search-field"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><circle cx="10.5" cy="10.5" r="6.5"></circle><path d="m15.5 15.5 5 5"></path></svg><input id="facilitySearch" type="search" placeholder="施設名・TN・橋を検索" aria-label="施設名・TN・橋を検索" role="combobox" aria-autocomplete="list" aria-controls="facilitySearchResults" aria-expanded="false" autocomplete="off" spellcheck="false" enterkeyhint="search"><button type="button" class="kp-facility-search-clear" aria-label="施設検索をクリア" hidden>×</button></div><div class="kp-facility-search-dropdown" hidden><div id="facilitySearchResults" role="listbox" aria-label="施設の検索結果"></div><div class="kp-facility-search-status" role="status" aria-live="polite"></div></div>';
    toolbar.querySelector('.kpmap-toolbar-secondary').prepend(box);
    const input=box.querySelector('input'),clear=box.querySelector('button'),dropdown=box.querySelector('.kp-facility-search-dropdown'),list=box.querySelector('[role=listbox]'),status=box.querySelector('[role=status]');
    let rows=[],active=-1,composing=false,marker=null,disposed=false;
    let selectedPopup=null,selectedName='';
    function close(){dropdown.hidden=true;input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');active=-1;for(const option of list.children)option.setAttribute('aria-selected','false');}
    function activate(position){
      if(!rows.length)return;active=(position+rows.length)%rows.length;
      for(const [i,option]of [...list.children].entries())option.setAttribute('aria-selected',String(i===active));
      const option=list.children[active];input.setAttribute('aria-activedescendant',option.id);option.scrollIntoView?.({block:'nearest'});
    }
    function removeMarker(){if(marker){marker.remove();marker=null;}}
    function popupOpened(event){
      const detail=event.popup.getElement()?.querySelector('.kp-facility-detail');
      if(!detail)return;
      selectedPopup=event.popup;selectedName=detail.dataset.facilityName||'';
      input.value=selectedName;clear.hidden=!selectedName;close();
    }
    function popupClosed(event){
      if(event.popup!==selectedPopup)return;
      selectedPopup=null;
      // A newly typed search belongs to the user, not the closed selection.
      if(input.value===selectedName&&!composing){input.value='';clear.hidden=true;close();status.textContent='';}
      selectedName='';
    }
    mapInstance.on('popupopen',popupOpened);mapInstance.on('popupclose',popupClosed);
    function choose(item){
      if(disposed||!item)return;
      input.value=item.name;clear.hidden=false;close();input.blur();removeMarker();
      root.dispatchEvent(new root.CustomEvent('kpmap-browse-map'));
      mapInstance.stop();
      root.KPMAPKpRuler?.fitViewport?.();
      const ruler=root.KPMAPKpRuler;
      if(ruler?.slideToFacility)ruler.slideToFacility(item.point);
      else mapInstance.panTo(item.point,{animate:!root.matchMedia?.('(prefers-reduced-motion: reduce)').matches,duration:.95});
      const label=doc.createElement('div');label.className='kp-facility-search-map-label';
      const title=doc.createElement('strong');title.textContent=item.name;
      const subtitle=doc.createElement('span');subtitle.textContent=item.roadName+' · '+item.type;label.append(title,subtitle);
      // Keep the exact facility/structure coordinate. Searching never creates a
      // guessed KP or overwrites an existing KP/PIN selection.
      const icon=root.L.divIcon({className:'kp-facility-search-pin',html:'<span></span>',iconSize:[20,20],iconAnchor:[10,10]});
      marker=root.L.marker(item.point,{icon,keyboard:true,zIndexOffset:2000,title:item.name}).addTo(mapInstance).bindPopup(()=>root.KPMAPFacilityDetails?.content(item.roadKey,item.record)||label,{className:'kp-facility-search-popup',autoPan:false,preserveZoom:true});
      marker.openPopup();
    }
    function render(){
      if(disposed)return;
      if(!index&&input.value.trim()&&!isKpQuery(input.value))index=buildIndex(routes,root.KPMAP_TRAFFIC_LANDMARKS);
      clear.hidden=!input.value;const result=search(index,input.value);rows=result.items;active=-1;list.replaceChildren();input.removeAttribute('aria-activedescendant');
      if(!input.value.trim()){close();status.textContent='';return;}
      for(const [i,item]of rows.entries()){
        const option=doc.createElement('div');option.id='facilitySearchResult'+i;option.className='kp-facility-search-result';option.setAttribute('role','option');option.setAttribute('aria-selected','false');option.dataset.index=i;
        const type=doc.createElement('span');type.className='kp-facility-search-type';type.textContent=item.type;type.style.setProperty('--facility-road-color',item.color||'#338ed1');
        const text=doc.createElement('span');text.className='kp-facility-search-name';
        const name=doc.createElement('strong');name.textContent=item.name;const road=doc.createElement('small');road.textContent=item.roadName;text.append(name,road);option.append(type,text);list.append(option);
      }
      status.textContent=result.kpOnly?'KPは上のKP入力欄から指定してください。':!rows.length?'該当する施設がありません。名前の一部でも検索できます。':result.total>rows.length?result.total+'件中 '+rows.length+'件を表示 · 文字を追加して絞り込み':'検索結果 '+result.total+'件';
      dropdown.hidden=false;input.setAttribute('aria-expanded','true');
    }
    input.addEventListener('input',()=>{selectedName='';if(!composing)render();});
    input.addEventListener('compositionstart',()=>{composing=true;});input.addEventListener('compositionend',()=>{composing=false;render();});
    input.addEventListener('focus',()=>{if(!composing&&input.value.trim())render();});
    input.addEventListener('keydown',event=>{
      if(composing||event.isComposing||event.keyCode===229)return;
      if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close();return;}
      if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();if(dropdown.hidden)render();activate(active<0?(event.key==='ArrowDown'?0:rows.length-1):active+(event.key==='ArrowDown'?1:-1));}
      if(event.key==='Enter'){event.preventDefault();if(event.repeat)return;if(dropdown.hidden){render();return;}choose(rows[active<0?0:active]);}
    });
    list.addEventListener('mousedown',event=>event.preventDefault());
    list.addEventListener('click',event=>{const option=event.target.closest('[role=option]');if(option)choose(rows[Number(option.dataset.index)]);});
    clear.addEventListener('click',()=>{if(selectedPopup)mapInstance.closePopup(selectedPopup);input.value='';removeMarker();render();input.focus({preventScroll:true});});
    const outside=event=>{if(!box.contains(event.target))close();};doc.addEventListener('pointerdown',outside);
    const focusOut=event=>{if(!box.contains(event.relatedTarget))close();};box.addEventListener('focusout',focusOut);
    // Ruler viewport fitting also observes existing toolbar children; include
    // this row so phone layout and resized desktop wrapping keep their space.
    let frame=root.requestAnimationFrame(()=>{frame=0;root.KPMAPKpRuler?.fitViewport?.();});
    const observer=root.ResizeObserver?new root.ResizeObserver(()=>{if(!frame&&!disposed)frame=root.requestAnimationFrame(()=>{frame=0;root.KPMAPKpRuler?.fitViewport?.();});}):null;observer?.observe(box);
    mapInstance.on('unload',()=>{disposed=true;mapInstance.off('popupopen',popupOpened);mapInstance.off('popupclose',popupClosed);observer?.disconnect();if(frame)root.cancelAnimationFrame(frame);doc.removeEventListener('pointerdown',outside);box.remove();marker=null;});
  }
  return {normalize,isKpQuery,buildIndex,search,mount};
});
