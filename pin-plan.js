(()=>{
  'use strict';
  if(typeof map==='undefined'||typeof D==='undefined'||!window.KPMAPPinPlanCore)return;
  const core=KPMAPPinPlanCore,container=map.getContainer(),positionCache=new Map();
  const colors={phone:'#8752bf',stand:'#d99a10',taper:'#ed6543',parallel:'#189777'};
  const phases={phone:'phone',stand:'stand',start:'taper',finish:'parallel',end:'parallel'};
  const launches=[],markers=new Map(),svgNS='http://www.w3.org/2000/svg';
  let roadKey=r.value,open=false,modal=false,nativeModal=false,savedFocus=null,locked=[],frame=0,disposed=false,lastGeometry='',shape=null;
  // Road selection changes interpretation and geometry, never the entered values.
  const planInputs={phone:null,stand:null,start:null,end:null,distance:300,custom:false,active:'start'};
  const data=()=>planInputs;
  const svg=(tag,attrs={})=>{const e=document.createElementNS(svgNS,tag);for(const[k,v]of Object.entries(attrs))e.setAttribute(k,v);return e;};
  const dialog=document.createElement('dialog');dialog.id='kpmapPinWindow';dialog.className='kp-pin-window';dialog.setAttribute('role','dialog');dialog.setAttribute('aria-labelledby','kpmapPinTitle');dialog.setAttribute('aria-modal','false');dialog.dataset.modal='false';
  const field=(key,readonly=false)=>'<label class="kp-pin-field '+(key==='end'?'kp-pin-end':'')+'" data-field="'+key+'"><span class="kp-pin-caption">'+core.names[key]+(readonly?'<small>自動</small>':'')+'</span><span class="kp-pin-input"><input type="number" step="0.001" inputmode="decimal" data-pin-value="'+key+'" aria-label="'+core.names[key]+'" aria-describedby="kpmapPinError" '+(readonly?'readonly':'')+'><span>KP</span></span></label>';
  dialog.innerHTML='<div class="kp-pin-head"><span id="kpmapPinTitle" class="kp-pin-title"><b>PIN</b>規制補助</span><button type="button" class="kp-pin-close" aria-label="PIN操作画面を閉じる">×</button></div><div class="kp-pin-summary"><div class="kp-pin-road-line"><select class="kp-pin-road-select" aria-label="PINの道路"></select><output class="kp-pin-road-direction" aria-label="PINの上下線" aria-live="polite"></output></div><div class="kp-pin-total-row"><span>規制距離</span><output class="kp-pin-total" aria-label="規制距離">—<small>km</small></output></div></div><div class="kp-pin-form">'+field('phone')+field('stand')+field('start')+field('finish',true)+'<div class="kp-pin-distance"><span class="kp-pin-caption">テーパー距離</span><div class="kp-pin-presets" role="group" aria-label="テーパー距離"><button type="button" data-distance="300" aria-pressed="true">300 m</button><button type="button" data-distance="200" aria-pressed="false">200 m</button><button type="button" data-distance="custom" aria-pressed="false">自由入力</button></div><label class="kp-pin-custom" hidden><span class="kp-pin-input"><input type="number" min="1" step="1" inputmode="numeric" data-pin-value="distance" aria-label="自由入力のテーパー距離" aria-describedby="kpmapPinError"><span>m</span></span></label></div>'+field('end')+'</div><p class="kp-pin-error" id="kpmapPinError" role="alert"></p><div class="kp-pin-key"><span style="--pin-color:'+colors.stand+'"><i></i>立標区間</span><span style="--pin-color:'+colors.taper+'"><i></i>テーパー</span><span style="--pin-color:'+colors.parallel+'"><i></i>平行部</span></div><div class="kp-pin-foot"><button type="button" class="kp-pin-done">閉じて地図を見る</button><button type="button" class="kp-pin-view" disabled>規制区間を見る</button></div>';
  container.appendChild(dialog);L.DomEvent.disableClickPropagation(dialog);L.DomEvent.disableScrollPropagation(dialog);
  const roadSelect=dialog.querySelector('.kp-pin-road-select');
  for(const option of r.options)roadSelect.add(new Option(option.text,option.value));
  roadSelect.addEventListener('change',()=>{if(!D[roadSelect.value])return;window.dispatchEvent(new CustomEvent('kpmap-browse-map'));r.value=roadSelect.value;r.dispatchEvent(new Event('change',{bubbles:true}));});
  const backdrop=document.createElement('div');backdrop.className='kp-pin-backdrop';backdrop.hidden=true;document.body.appendChild(backdrop);
  const overlay=document.createElement('div');overlay.className='kp-pin-map-overlay';overlay.setAttribute('aria-label','規制補助の地点');
  const leaders=svg('svg',{class:'kp-pin-leaders','aria-hidden':'true'});overlay.appendChild(leaders);container.appendChild(overlay);L.DomEvent.disableClickPropagation(overlay);
  map.createPane('pinPlanPane');map.getPane('pinPlanPane').style.zIndex='450';map.getPane('pinPlanPane').style.pointerEvents='none';
  const renderer=L.svg({pane:'pinPlanPane',padding:.4}),lines=L.layerGroup().addTo(map);
  function addLaunch(after){
    if(!after)return;const button=document.createElement('button');button.type='button';button.className='kp-pin-launch';button.textContent='PIN';button.setAttribute('aria-label','PIN 規制補助を開く');button.setAttribute('aria-controls',dialog.id);button.setAttribute('aria-expanded','false');after.after(button);button.onclick=()=>open?closeWindow():openWindow(button);launches.push(button);
  }
  addLaunch(document.getElementById('gmap'));addLaunch(document.querySelector('.map-fullscreen-google'));
  const compact=()=>window.innerWidth<=700;
  function releaseLocks(){for(const e of locked){if(!e.wasInert){e.node.inert=false;e.node.removeAttribute('inert');}}locked=[];document.body.classList.remove('kp-pin-modal-open');backdrop.hidden=true;}
  function lockBackground(){
    releaseLocks();let branch=dialog;
    while(branch.parentElement){for(const node of branch.parentElement.children){if(node===branch||node===backdrop||node.id==='kpmap-environment'||['SCRIPT','STYLE','LINK'].includes(node.tagName))continue;const wasInert=node.hasAttribute('inert');locked.push({node,wasInert});node.inert=true;node.setAttribute('inert','');}if(branch.parentElement===document.body)break;branch=branch.parentElement;}
    document.body.classList.add('kp-pin-modal-open');
    if(!nativeModal){(document.fullscreenElement||document.body).appendChild(backdrop);backdrop.hidden=false;}
  }
  function hidePresentation(){try{if(dialog.open&&dialog.close)dialog.close();}catch(_){}dialog.removeAttribute('open');releaseLocks();nativeModal=false;}
  function present(){
    const nextModal=compact();if(dialog.hasAttribute('open')&&modal===nextModal){if(modal)lockBackground();return;}
    hidePresentation();modal=nextModal;dialog.dataset.modal=String(modal);dialog.setAttribute('aria-modal',String(modal));dialog.style.left='';dialog.style.top='';dialog.style.right='';
    container.appendChild(dialog);
    if(modal&&typeof dialog.showModal==='function'){try{dialog.showModal();nativeModal=true;}catch(_){}}
    if(!dialog.hasAttribute('open')){
      if(modal)(document.fullscreenElement||document.body).appendChild(dialog);
      if(!modal&&typeof dialog.show==='function'){try{dialog.show();}catch(_){}}
      if(!dialog.hasAttribute('open'))dialog.setAttribute('open','');
    }
    if(modal)lockBackground();
  }
  function openWindow(source){
    if(disposed)return;savedFocus=source||document.activeElement;open=true;syncRoad();launches.forEach(b=>b.setAttribute('aria-expanded','true'));present();update();dialog.querySelector('.kp-pin-close').focus({preventScroll:true});
  }
  function closeWindow(options={}){
    if(!open)return;const wasModal=modal;open=false;hidePresentation();dialog.dataset.modal='false';dialog.setAttribute('aria-modal','false');modal=false;container.appendChild(dialog);launches.forEach(b=>b.setAttribute('aria-expanded','false'));savedFocus?.focus?.({preventScroll:true});schedule();if(wasModal&&!disposed&&options.reveal!==false)revealPlan();
  }
  dialog.querySelector('.kp-pin-close').onclick=closeWindow;dialog.querySelector('.kp-pin-done').onclick=closeWindow;
  dialog.querySelector('.kp-pin-view').onclick=viewRegulation;
  dialog.addEventListener('cancel',e=>{e.preventDefault();closeWindow();});
  dialog.addEventListener('close',()=>{if(open&&!dialog.hasAttribute('open'))closeWindow();});
  function keydown(e){
    if(!open)return;
    if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();closeWindow();return;}
    if(e.key==='Enter'&&!e.isComposing&&e.keyCode!==229&&!e.repeat&&dialog.contains(e.target)){
      const fields=['phone','stand','start','end'],index=fields.indexOf(e.target.dataset.pinValue);
      if(index>=0){
        e.preventDefault();e.stopPropagation();
        const view=dialog.querySelector('.kp-pin-view');
        const next=fields[index+1]?dialog.querySelector('[data-pin-value="'+fields[index+1]+'"]'):!view.disabled?view:null;
        next?.focus();return;
      }
    }
    if(!modal||e.key!=='Tab')return;
    const controls=[...dialog.querySelectorAll('button,input,select')].filter(e=>!e.disabled&&!e.closest('[hidden]')),first=controls[0],last=controls.at(-1);
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
  }
  document.addEventListener('keydown',keydown,true);
  function keepFocus(e){if(open&&modal&&!dialog.contains(e.target))dialog.querySelector('.kp-pin-close').focus({preventScroll:true});}
  document.addEventListener('focusin',keepFocus,true);
  function position(kp){
    const id=roadKey+':'+kp;if(positionCache.has(id))return positionCache.get(id);
    const raw=core.coordinate(D[roadKey],kp);if(!raw)return null;
    const foot=window.KPMAPSpatial?.nearestOnRoute(D[roadKey],raw),point=foot&&foot.distance<=.15?foot.point:raw;
    if(positionCache.size>500)positionCache.clear();positionCache.set(id,point);return point;
  }
  function model(){
    const state=data(),plan=core.calculate(state,roadKey),points=[];let error=plan.error;
    for(const key of core.keys)if(Number.isFinite(plan[key])){
      const point=position(plan[key]);if(point)points.push({key,label:core.names[key],kp:plan[key],point,color:colors[phases[key]]});
      else if(!error)error=core.names[key]+'のKPはこの道路に未収録です';
    }
    return {...plan,error,points,active:state.active,roadKey,roadName:D[roadKey].name,segments:error?[]:core.sections(plan).filter(s=>position(s.from)&&position(s.to)).map(s=>({...s,color:colors[s.type]}))};
  }
  function update(editing){
    const state=data(),plan=model();
    dialog.querySelectorAll('[data-pin-value]').forEach(input=>{const key=input.dataset.pinValue;if(input!==editing)input.value=core.format(plan[key]);if(key!=='distance'){const marks=D[roadKey].marks;input.min=String(marks[0][0]);input.max=String(marks.at(-1)[0]);}input.setAttribute('aria-invalid',String(Number.isFinite(plan[key])&&key!=='distance'&&!position(plan[key])));});
    roadSelect.value=roadKey;roadSelect.style.color=D[roadKey].color;dialog.querySelector('.kp-pin-road-direction').textContent=plan.directionText;dialog.querySelector('.kp-pin-total').innerHTML=(Number.isFinite(plan.total)?core.format(plan.total):'—')+'<small>km</small>';
    dialog.querySelector('.kp-pin-error').textContent=plan.error;dialog.querySelector('.kp-pin-custom').hidden=!state.custom;
    dialog.querySelectorAll('[data-distance]').forEach(b=>b.setAttribute('aria-pressed',String(state.custom?b.dataset.distance==='custom':Number(b.dataset.distance)===state.distance)));
    dialog.querySelectorAll('[data-field]').forEach(e=>e.dataset.focus=String(e.dataset.field===state.active));
    const signature=JSON.stringify([roadKey,...core.keys.map(k=>plan[k]),plan.distance,plan.error]);
    if(signature!==lastGeometry){lastGeometry=signature;shape=plan;drawLines(plan);}else shape={...shape,active:plan.active};
    dialog.querySelector('.kp-pin-view').disabled=!!plan.error||!Number.isFinite(plan.start)||!Number.isFinite(plan.end)||!lines.getLayers().some(line=>line.options.pinPhase);
    window.KPMAPKpRuler?.setPlan(plan);schedule();
  }
  dialog.addEventListener('input',e=>{const key=e.target.dataset.pinValue;if(!key||e.target.readOnly)return;data()[key]=core.number(e.target.value);update(e.target);});
  dialog.addEventListener('focusin',e=>{const key=e.target.dataset.pinValue;if(core.keys.includes(key)&&data().active!==key){data().active=key;update(e.target);}});
  dialog.addEventListener('click',e=>{const b=e.target.closest('[data-distance]');if(!b)return;const state=data();state.custom=b.dataset.distance==='custom';if(!state.custom)state.distance=Number(b.dataset.distance);update();});
  dialog.addEventListener('focusout',e=>{const key=e.target.dataset.pinValue;if(!key||!open)return;const plan=model(),point=plan.points.find(p=>p.key===key);if(point&&!map.getBounds().contains(point.point))navigate(point);});
  function drawLines(plan){
    lines.clearLayers();
    for(const section of plan.segments){
      const a=position(section.from),b=position(section.to),path=window.KPMAPTrafficLocation?.intervalPath(D[roadKey],a,b);
      if(!path?.length)continue;
      const opts={renderer,pane:'pinPlanPane',interactive:false,lineCap:'butt',lineJoin:'round'};
      L.polyline(path,{...opts,color:'#fff',weight:23,opacity:.9}).addTo(lines);
      L.polyline(path,{...opts,color:section.color,weight:18,opacity:1,className:'kp-pin-section',pinPhase:section.type}).addTo(lines);
      if(section.type!=='parallel')L.polyline(path,{...opts,color:'#fff',weight:2,opacity:.75,dashArray:section.type==='stand'?'2 10':'9 7'}).addTo(lines);
    }
  }
  function navigate(point){
    data().active=point.key;window.dispatchEvent(new CustomEvent('kpmap-browse-map'));map.stop();map.panTo(point.point,{animate:false});update();
  }
  function revealPlan(){
    if(!shape?.points.length)return;const points=shape.points.map(p=>p.point),bounds=map.getBounds().pad(-.1);if(points.every(p=>bounds.contains(p)))return;
    window.dispatchEvent(new CustomEvent('kpmap-browse-map'));map.stop();if(points.length===1)map.panTo(points[0],{animate:false});else map.fitBounds(L.latLngBounds(points),{padding:[55,65],maxZoom:map.getZoom(),animate:false});
  }
  function viewRegulation(){
    const plan=model();if(plan.error||!Number.isFinite(plan.start)||!Number.isFinite(plan.end))return;
    const bounds=L.latLngBounds([]);lines.eachLayer(line=>{if(line.options.pinPhase)bounds.extend(line.getBounds());});
    if(!bounds.isValid())return;
    // Mobile closes its modal; desktop keeps the input window available.
    if(modal)closeWindow({reveal:false});
    window.dispatchEvent(new CustomEvent('kpmap-browse-map'));map.stop();
    const size=map.getSize();let left=60,right=55;
    if(open){
      const box=dialog.getBoundingClientRect(),host=container.getBoundingClientRect();
      if(box.width){
        const freeLeft=box.left-host.left,freeRight=size.x-(box.right-host.left);
        if(freeLeft>=freeRight)right=Math.max(right,size.x-freeLeft+24);
        else left=Math.max(left,box.right-host.left+24);
      }else right=352;
      left=Math.min(left,Math.max(60,size.x-140));right=Math.min(right,Math.max(55,size.x-left-80));
    }
    map.fitBounds(bounds,{paddingTopLeft:[left,45],paddingBottomRight:[right,65],maxZoom:17,animate:false});
    container.scrollIntoView?.({block:'start',behavior:'auto'});schedule();
  }
  function marker(point,index){
    let record=markers.get(point.key);if(record)return record;
    const anchor=document.createElement('button');anchor.type='button';anchor.className='kp-pin-map-anchor';anchor.dataset.pinPoint=point.key;anchor.innerHTML='<span class="kp-pin-drop"><b>'+(index+1)+'</b></span>';
    const label=document.createElement('button');label.type='button';label.className='kp-pin-map-label';label.dataset.pinPoint=point.key;label.innerHTML='<span></span><small></small>';
    anchor.onclick=label.onclick=e=>{e.preventDefault();e.stopPropagation();const p=shape?.points.find(p=>p.key===point.key);if(p)navigate(p);};
    overlay.append(anchor,label);record={anchor,label};markers.set(point.key,record);return record;
  }
  function drawPins(){
    frame=0;if(disposed)return;const plan=shape||model(),size=map.getSize(),w=size.x,h=size.y,occupied=[],wanted=new Set(),labelWidth=compact()?122:132;
    leaders.setAttribute('viewBox','0 0 '+w+' '+h);leaders.replaceChildren();
    const windowBox=open&&!modal?dialog.getBoundingClientRect():null,mapBox=windowBox?container.getBoundingClientRect():null;
    const blocked=windowBox&&windowBox.width?{left:windowBox.left-mapBox.left,top:windowBox.top-mapBox.top,right:windowBox.right-mapBox.left,bottom:windowBox.bottom-mapBox.top}:null;
    for(const point of plan.points){
      wanted.add(point.key);const record=marker(point,core.keys.indexOf(point.key)),p=map.latLngToContainerPoint(point.point),onScreen=p.x>=-24&&p.y>=-24&&p.x<=w+24&&p.y<=h+24;
      for(const e of [record.anchor,record.label]){e.hidden=!onScreen;e.style.setProperty('--pin-color',point.color);e.setAttribute('aria-pressed',String(plan.active===point.key));e.setAttribute('aria-label',point.label+' '+core.format(point.kp)+' KP');}
      record.label.querySelector('span').textContent=point.label;record.label.querySelector('small').textContent=core.format(point.kp)+' KP';if(!onScreen)continue;
      record.anchor.style.left=p.x+'px';record.anchor.style.top=p.y+'px';
      const candidates=[];
      for(const dx of [90,-90,145,-145,0])for(const dy of [0,-65,65,-125,125])candidates.push({x:Math.max(labelWidth/2+5,Math.min(w-labelWidth/2-5,p.x+dx)),y:Math.max(28,Math.min(h-48,p.y+dy))});
      let chosen;
      for(const at of candidates){const box={left:at.x-labelWidth/2,right:at.x+labelWidth/2,top:at.y-25,bottom:at.y+25};if([...occupied,...(blocked?[blocked]:[])].some(b=>box.left<b.right+6&&box.right>b.left-6&&box.top<b.bottom+6&&box.bottom>b.top-6))continue;chosen={...at,...box};break;}
      if(!chosen){const index=core.keys.indexOf(point.key),x=index%2?w-labelWidth/2-5:labelWidth/2+5,y=32+index*(h-90)/4;chosen={x,y,left:x-labelWidth/2,right:x+labelWidth/2,top:y-25,bottom:y+25};}
      occupied.push(chosen);record.label.style.left=chosen.x+'px';record.label.style.top=chosen.y+'px';leaders.appendChild(svg('line',{x1:p.x,y1:p.y-10,x2:chosen.x,y2:chosen.y,stroke:point.color,'stroke-width':1.7,opacity:.85}));
    }
    for(const[key,record]of markers)if(!wanted.has(key)){record.anchor.remove();record.label.remove();markers.delete(key);}
  }
  function schedule(){if(!frame&&!disposed)frame=requestAnimationFrame(drawPins);}
  function syncRoad(){
    if(D[r.value]&&roadKey!==r.value){roadKey=r.value;lastGeometry='';if(open){dialog.style.left='';dialog.style.top='';dialog.style.right='';}update();}
  }
  function resize(){if(open)present();schedule();}
  r.addEventListener('change',syncRoad);window.addEventListener('kpmap-kp-selected',syncRoad);
  const legendChanged=e=>{if(e.target.closest('.chip'))syncRoad();};document.getElementById('legend')?.addEventListener('click',legendChanged);
  const choose=e=>{if(e.detail?.roadKey!==roadKey)return;const point=shape?.points.find(p=>p.key===e.detail.key);if(point)navigate(point);};window.addEventListener('kpmap-pin-point-selected',choose);
  map.on('move zoom rotate resize',schedule);window.addEventListener('resize',resize);document.addEventListener('fullscreenchange',resize);
  const resizeObserver=window.ResizeObserver?new ResizeObserver(resize):null;resizeObserver?.observe(container);
  let drag=null;const head=dialog.querySelector('.kp-pin-head');
  head.addEventListener('pointerdown',e=>{if(modal||e.target.closest('button'))return;const box=dialog.getBoundingClientRect(),host=container.getBoundingClientRect();drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:box.left-host.left,top:box.top-host.top};head.setPointerCapture?.(e.pointerId);e.preventDefault();e.stopPropagation();});
  head.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;dialog.style.right='auto';dialog.style.left=Math.max(4,Math.min(container.clientWidth-dialog.offsetWidth-4,drag.left+e.clientX-drag.x))+'px';dialog.style.top=Math.max(4,Math.min(container.clientHeight-dialog.offsetHeight-4,drag.top+e.clientY-drag.y))+'px';schedule();});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])head.addEventListener(event,()=>{drag=null;});
  window.KPMAPPinPlan={getState:()=>({...model(),open,modal}),open:()=>openWindow(launches[0]),close:closeWindow};
  map.on('unload',()=>{disposed=true;closeWindow();if(frame)cancelAnimationFrame(frame);lines.remove();renderer.remove();overlay.remove();dialog.remove();backdrop.remove();launches.forEach(e=>e.remove());resizeObserver?.disconnect();map.off('move zoom rotate resize',schedule);document.removeEventListener('keydown',keydown,true);document.removeEventListener('focusin',keepFocus,true);window.removeEventListener('resize',resize);document.removeEventListener('fullscreenchange',resize);r.removeEventListener('change',syncRoad);window.removeEventListener('kpmap-kp-selected',syncRoad);window.removeEventListener('kpmap-pin-point-selected',choose);document.getElementById('legend')?.removeEventListener('click',legendChanged);window.KPMAPKpRuler?.setPlan(null);});
  update();
})();
