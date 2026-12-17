(()=>{
  'use strict';
  if(typeof map==='undefined'||typeof D==='undefined'||!window.KPMAPPinPlanCore)return;
  const core=KPMAPPinPlanCore,container=map.getContainer(),positionCache=new Map();
  const showSections=window.KPMAPUiLayout?.pinSections!==false;
  const colors={phone:'#8752bf',stand:'#d99a10',taper:'#ed6543',parallel:'#189777'};
  const phases={phone:'phone',stand:'stand',start:'taper',finish:'parallel',end:'parallel'};
  const launches=[],launchGroups=[],markers=new Map(),svgNS='http://www.w3.org/2000/svg';
  let roadKey=r.value,open=false,modal=false,nativeModal=false,savedFocus=null,locked=[],frame=0,disposed=false,lastGeometry='',shape=null;
  let lastPinView='',layoutVersion=0,blockedDirty=true,blockedRect=null,pinInView=true,pinZooming=false,pinPanning=false;
  const invalidateLayout=()=>{layoutVersion++;blockedDirty=true;};
  // Road selection changes interpretation and geometry, never the entered values.
  const planInputs={phone:null,stand:null,start:null,end:null,distance:300,custom:false,active:'start'};
  const data=()=>planInputs;
  const storageKeys={draft:'kpmap.pin.draft.v1',slots:'kpmap.pin.slots.v1'},roadKeys=Object.keys(D);
  let storageIssue=false,lastDraft='',selectedSlot=1,enabled=false;
  function readStorage(key){
    let raw;try{raw=localStorage.getItem(key);}catch(_){storageIssue=true;return null;}
    try{return raw?JSON.parse(raw):null;}catch(_){return null;}
  }
  function writeStorage(key,value){try{localStorage.setItem(key,value);storageIssue=false;return true;}catch(_){storageIssue=true;return false;}}
  const storedDraft=readStorage(storageKeys.draft),storedSlots=readStorage(storageKeys.slots);
  const slots=Array.from({length:3},(_,i)=>storedSlots?.version===1&&Array.isArray(storedSlots.items)?core.savedPlan(storedSlots.items[i],roadKeys):null);
  const restored=storedDraft?.version===1?core.savedPlan(storedDraft.plan,roadKeys):null;
  if(restored){
    Object.assign(planInputs,restored.values);roadKey=restored.roadKey;
    if(typeof storedDraft.enabled==='boolean')enabled=storedDraft.enabled;
    if([1,2,3].includes(storedDraft.slot))selectedSlot=storedDraft.slot;
  }
  const snapshot=()=>({version:1,roadKey,values:Object.fromEntries(['phone','stand','start','end','distance','custom'].map(key=>[key,data()[key]]))});
  function persistDraft(){
    const value=JSON.stringify({version:1,plan:snapshot(),enabled,slot:selectedSlot});
    if(value!==lastDraft&&writeStorage(storageKeys.draft,value))lastDraft=value;
  }
  const svg=(tag,attrs={})=>{const e=document.createElementNS(svgNS,tag);for(const[k,v]of Object.entries(attrs))e.setAttribute(k,v);return e;};
  const text=(node,value)=>{value=String(value);if(node.textContent===value)return false;node.textContent=value;return true;};
  const attr=(node,key,value)=>{value=String(value);if(node.getAttribute(key)!==value)node.setAttribute(key,value);};
  const styleValues=new WeakMap();
  const style=(node,key,value)=>{let values=styleValues.get(node);if(!values){values=new Map();styleValues.set(node,values);}if(values.get(key)!==value){node.style.setProperty(key,value);values.set(key,value);}};
  const dialog=document.createElement('dialog');dialog.id='kpmapPinWindow';dialog.className='kp-pin-window';dialog.setAttribute('role','dialog');dialog.setAttribute('aria-labelledby','kpmapPinTitle');dialog.setAttribute('aria-modal','false');dialog.dataset.modal='false';
  const field=(key,readonly=false)=>'<label class="kp-pin-field '+(key==='end'?'kp-pin-end':'')+'" data-field="'+key+'"><span class="kp-pin-caption">'+core.names[key]+(readonly?'<small>自動</small>':'')+'</span><span class="kp-pin-input"><input type="number" step="0.001" inputmode="decimal" data-pin-value="'+key+'" aria-label="'+core.names[key]+'" aria-describedby="kpmapPinError" '+(readonly?'readonly':'')+'><span>KP</span></span></label>';
  dialog.innerHTML='<div class="kp-pin-head"><span id="kpmapPinTitle" class="kp-pin-title">規制補助</span><button type="button" class="kp-pin-close" aria-label="規制操作画面を閉じる">×</button></div><div class="kp-pin-summary"><div class="kp-pin-road-line"><select class="kp-pin-road-select" aria-label="規制の道路"></select><output class="kp-pin-road-direction" aria-label="規制の上下線" aria-live="polite"></output></div><div class="kp-pin-total-row"><span>規制距離</span><output class="kp-pin-total" aria-label="規制距離">—<small>km</small></output></div></div><div class="kp-pin-form">'+field('phone')+field('stand')+field('start')+field('finish',true)+'<div class="kp-pin-distance"><span class="kp-pin-caption">テーパー距離</span><div class="kp-pin-presets" role="group" aria-label="テーパー距離"><button type="button" data-distance="300" aria-pressed="true">300 m</button><button type="button" data-distance="200" aria-pressed="false">200 m</button><button type="button" data-distance="custom" aria-pressed="false">自由入力</button></div><label class="kp-pin-custom" hidden><span class="kp-pin-input"><input type="number" min="1" step="1" inputmode="numeric" data-pin-value="distance" aria-label="自由入力のテーパー距離" aria-describedby="kpmapPinError"><span>m</span></span></label></div>'+field('end')+'</div><p class="kp-pin-error" id="kpmapPinError" role="alert"></p><div class="kp-pin-key"><span style="--pin-color:'+colors.stand+'"><i></i>立標区間</span><span style="--pin-color:'+colors.taper+'"><i></i>テーパー</span><span style="--pin-color:'+colors.parallel+'"><i></i>平行部</span></div><div class="kp-pin-foot"><button type="button" class="kp-pin-view" disabled>規制区間を見る</button></div>';
  const sectionKey=dialog.querySelector('.kp-pin-key');
  sectionKey.innerHTML='<span><i></i>規制区間</span>';
  sectionKey.hidden=!showSections;
  const form=dialog.querySelector('.kp-pin-form'),phoneField=form.querySelector('[data-field="phone"]'),distanceField=form.querySelector('.kp-pin-distance');
  const routeFlow=document.createElement('div');routeFlow.className='kp-pin-route';
  const phaseRows=[];
  for(const item of [
    {from:'stand',to:'start',type:'stand',name:'立標区間'},
    {from:'start',to:'finish',type:'taper',name:'テーパー'},
    {from:'finish',to:'end',type:'parallel',name:'平行部'}
  ]){
    routeFlow.appendChild(form.querySelector('[data-field="'+item.from+'"]'));
    const row=document.createElement('div');row.className='kp-pin-phase kp-pin-phase-'+item.type;
    row.innerHTML='<span>'+item.name+'</span><output aria-label="'+item.name+'の距離">—</output>';
    routeFlow.appendChild(row);phaseRows.push({...item,output:row.querySelector('output')});
  }
  routeFlow.appendChild(form.querySelector('[data-field="end"]'));form.replaceChildren(phoneField,routeFlow,distanceField);
  const slotGroup=document.createElement('div');slotGroup.className='kp-pin-slots';slotGroup.setAttribute('role','group');slotGroup.setAttribute('aria-label','規制の保存枠');
  slotGroup.innerHTML=[1,2,3].map(n=>'<button type="button" data-pin-slot="'+n+'">'+n+'</button>').join('');
  dialog.querySelector('.kp-pin-close').before(slotGroup);
  const storageRow=document.createElement('div');storageRow.className='kp-pin-storage';
  storageRow.innerHTML='<span class="kp-pin-storage-status" role="status" aria-live="polite"></span>';
  dialog.querySelector('.kp-pin-head').after(storageRow);
  const slotButtons=Array.from(slotGroup.children),storageStatus=storageRow.querySelector('span');
  const savedRoadName=saved=>saved?D[saved.roadKey]?.name||'':'';
  function storageUI(message){
    for(const button of slotButtons){
      const n=Number(button.dataset.pinSlot),saved=slots[n-1],name=savedRoadName(saved);
      attr(button,'aria-pressed',n===selectedSlot);attr(button,'data-saved',!!saved);
      attr(button,'aria-label',saved?'保存'+n+'（'+name+'）を読み込む':'保存'+n+'（未保存）を選択');
      attr(button,'title',saved?'保存'+n+'：'+name+'を読み込む':'保存'+n+'：入力すると自動保存');
    }
    const saved=slots[selectedSlot-1],same=saved&&JSON.stringify(saved)===JSON.stringify(snapshot());
    text(storageStatus,storageIssue?'このブラウザでは保存できません':message||('枠'+selectedSlot+(saved?'：'+savedRoadName(saved)+(same?' · 自動保存済み':' · 入力すると上書き'):' · 入力すると自動保存')));
  }
  slotGroup.addEventListener('click',event=>{
    const button=event.target.closest('[data-pin-slot]');if(!button)return;
    selectedSlot=Number(button.dataset.pinSlot);const saved=slots[selectedSlot-1];
    if(saved){
      Object.assign(data(),saved.values);data().active='start';roadKey=saved.roadKey;lastGeometry='';invalidateLayout();
      if(r.value!==roadKey){r.value=roadKey;r.dispatchEvent(new Event('change',{bubbles:true}));}
    }
    update();
    if(saved)revealPlan();
    storageUI(saved?'枠'+selectedSlot+'：'+savedRoadName(saved)+'を読み込み':undefined);
  });
  function saveActiveSlot(){
    const i=selectedSlot-1,plan=snapshot();
    if(JSON.stringify(slots[i])===JSON.stringify(plan))return;
    const next=slots.slice();next[i]=plan;
    if(writeStorage(storageKeys.slots,JSON.stringify({version:1,items:next})))slots[i]=plan;
    storageUI();
  }
  container.appendChild(dialog);L.DomEvent.disableClickPropagation(dialog);L.DomEvent.disableScrollPropagation(dialog);
  const roadSelect=dialog.querySelector('.kp-pin-road-select');
  const inputNodes=Array.from(dialog.querySelectorAll('[data-pin-value]'));
  const fieldNodes=Array.from(dialog.querySelectorAll('[data-field]'));
  const presetButtons=Array.from(dialog.querySelectorAll('[data-distance]'));
  const directionOutput=dialog.querySelector('.kp-pin-road-direction'),totalOutput=dialog.querySelector('.kp-pin-total'),errorOutput=dialog.querySelector('.kp-pin-error'),customInput=dialog.querySelector('.kp-pin-custom'),viewButton=dialog.querySelector('.kp-pin-view');
  const totalNumber=document.createElement('span');totalNumber.textContent='—';totalOutput.firstChild.replaceWith(totalNumber);
  inputNodes.forEach(input=>{if(!input.readOnly)input.placeholder='未入力';});
  for(const option of r.options)roadSelect.add(new Option(option.text,option.value));
  roadSelect.addEventListener('change',()=>{if(!D[roadSelect.value])return;window.dispatchEvent(new CustomEvent('kpmap-browse-map'));r.value=roadSelect.value;r.dispatchEvent(new Event('change',{bubbles:true}));saveActiveSlot();});
  const backdrop=document.createElement('div');backdrop.className='kp-pin-backdrop';backdrop.hidden=true;document.body.appendChild(backdrop);
  const overlay=document.createElement('div');overlay.className='kp-pin-map-overlay';overlay.setAttribute('aria-label','規制補助の地点');
  const leaders=svg('svg',{class:'kp-pin-leaders','aria-hidden':'true'}),pinDots=svg('g',{});leaders.appendChild(pinDots);overlay.appendChild(leaders);container.appendChild(overlay);L.DomEvent.disableClickPropagation(overlay);
  map.createPane('pinPlanPane');map.getPane('pinPlanPane').style.zIndex='450';map.getPane('pinPlanPane').style.pointerEvents='none';
  const renderer=L.svg({pane:'pinPlanPane',padding:.4}),lines=L.layerGroup(),sectionLayers=new Map(),sectionSheen=core.sectionSheen(window);
  function addLaunch(after){
    if(!after)return;
    const group=document.createElement('span');group.className='kp-pin-launch-group';
    const button=document.createElement('button');button.type='button';button.className='kp-pin-launch';button.textContent='規制';button.setAttribute('aria-controls',dialog.id);button.setAttribute('aria-expanded','false');button.setAttribute('aria-haspopup','dialog');button.onclick=()=>{if(open){setEnabled(false);closeWindow({reveal:false});}else openWindow(button);};
    group.append(button);after.after(group);launches.push(button);launchGroups.push(group);
  }
  addLaunch(document.getElementById('gmap'));addLaunch(document.querySelector('.map-fullscreen-google'));
  function syncLaunches(){
    launches.forEach(button=>{button.classList.toggle('is-enabled',enabled);attr(button,'aria-expanded',open);attr(button,'aria-label','規制補助を'+(open?'閉じる':'開く')+'（'+(enabled?'地図表示中':'地図非表示')+'）');});
  }
  function syncEnabled(){
    syncLaunches();
    overlay.hidden=!enabled||pinZooming;
  }
  function setEnabled(value){
    value=!!value;if(value===enabled)return;enabled=value;lastGeometry='';lastPinView='';
    if(enabled){if(showSections)lines.addTo(map);}else{cancelPins();sectionSheen.pause();lines.remove();}
    syncEnabled();update();
  }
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
    hidePresentation();invalidateLayout();modal=nextModal;dialog.dataset.modal=String(modal);dialog.setAttribute('aria-modal',String(modal));dialog.style.left='';dialog.style.top='';dialog.style.right='';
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
    if(disposed)return;savedFocus=source||document.activeElement;open=true;setEnabled(true);syncRoad();syncLaunches();present();update();dialog.querySelector('.kp-pin-close').focus({preventScroll:true});
  }
  function closeWindow(options={}){
    if(!open)return;const wasModal=modal;open=false;hidePresentation();invalidateLayout();dialog.dataset.modal='false';dialog.setAttribute('aria-modal','false');modal=false;container.appendChild(dialog);syncLaunches();savedFocus?.focus?.({preventScroll:true});schedule();if(wasModal&&!disposed&&options.reveal!==false)revealPlan();
  }
  dialog.querySelector('.kp-pin-close').onclick=closeWindow;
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
  function placement(kp){
    const id=roadKey+':'+kp;if(positionCache.has(id))return positionCache.get(id);
    const route=D[roadKey],raw=core.coordinate(route,kp);if(!raw)return null;
    const foot=window.KPMAPSpatial?.nearestOnRoute(route,raw,true);
    const result={point:foot&&foot.distance<=.15?foot.point:raw,segment:foot?.segment};
    if(positionCache.size>500)positionCache.clear();positionCache.set(id,result);return result;
  }
  function position(kp){return placement(kp)?.point;}
  function model(){
    const state=data(),plan=core.calculate(state,roadKey),points=[];let error=plan.error;
    for(const key of core.keys)if(Number.isFinite(plan[key])){
      const place=placement(plan[key]);if(place)points.push({key,label:core.names[key],kp:plan[key],...place,color:colors[phases[key]]});
      else if(!error)error=core.names[key]+'のKPはこの道路に未収録です';
    }
    return {...plan,error,points,active:state.active,roadKey,roadName:D[roadKey].name,roadColor:D[roadKey].color,segments:error?[]:core.sections(plan).filter(s=>position(s.from)&&position(s.to)).map(s=>({...s,color:core.sectionColors[roadKey]||D[roadKey].color}))};
  }
  function update(editing){
    const state=data(),plan=model();
    inputNodes.forEach(input=>{
      const key=input.dataset.pinValue,value=core.format(plan[key]);if(input!==editing&&input.value!==value)input.value=value;
      if(key!=='distance'){const marks=D[roadKey].marks;attr(input,'min',marks[0][0]);attr(input,'max',marks.at(-1)[0]);}
      attr(input,'aria-invalid',Number.isFinite(plan[key])&&key!=='distance'&&!position(plan[key]));
      const empty=!input.readOnly&&input.value.trim()==='';if(input.parentElement.classList.contains('is-empty')!==empty)input.parentElement.classList.toggle('is-empty',empty);
    });
    if(roadSelect.value!==roadKey)roadSelect.value=roadKey;style(roadSelect,'color',D[roadKey].color);style(sectionKey,'--pin-color',core.sectionColors[roadKey]||D[roadKey].color);text(directionOutput,plan.directionText);text(totalNumber,Number.isFinite(plan.total)?core.format(plan.total):'—');
    phaseRows.forEach(row=>{const valid=Number.isFinite(plan[row.from])&&Number.isFinite(plan[row.to]);text(row.output,valid?row.type==='taper'?core.format(Math.abs(plan[row.to]-plan[row.from])*1000)+' m':core.format(Math.abs(plan[row.to]-plan[row.from]))+' km':'—');});
    const errorChanged=text(errorOutput,plan.error),customChanged=customInput.hidden!==!state.custom;
    if(customChanged)customInput.hidden=!state.custom;if(errorChanged||customChanged)invalidateLayout();
    presetButtons.forEach(b=>attr(b,'aria-pressed',state.custom?b.dataset.distance==='custom':Number(b.dataset.distance)===state.distance));
    fieldNodes.forEach(e=>attr(e,'data-focus',e.dataset.field===state.active));
    const signature=JSON.stringify([roadKey,...core.keys.map(k=>plan[k]),plan.distance,plan.error]);
    if(signature!==lastGeometry){lastGeometry=signature;shape=plan;if(enabled)drawLines(plan);}else shape={...shape,active:plan.active};
    const disabled=!!plan.error||!Number.isFinite(plan.start)||!Number.isFinite(plan.end)||!(enabled?sectionLayers.size:plan.segments.length);
    if(viewButton.disabled!==disabled)viewButton.disabled=disabled;
    window.KPMAPKpRuler?.setPlan(enabled?plan:null);schedule();persistDraft();storageUI();
  }
  dialog.addEventListener('input',e=>{const key=e.target.dataset.pinValue;if(!key||e.target.readOnly||e.target.validity.badInput)return;data()[key]=core.number(e.target.value);update(e.target);saveActiveSlot();});
  dialog.addEventListener('focusin',e=>{const key=e.target.dataset.pinValue;if(core.keys.includes(key)&&data().active!==key){data().active=key;update(e.target);}});
  dialog.addEventListener('click',e=>{const b=e.target.closest('[data-distance]');if(!b)return;const state=data();state.custom=b.dataset.distance==='custom';if(!state.custom)state.distance=Number(b.dataset.distance);update();saveActiveSlot();});
  dialog.addEventListener('focusout',e=>{const key=e.target.dataset.pinValue;if(!key||!open||!enabled)return;const plan=model(),point=plan.points.find(p=>p.key===key);if(point&&!map.getBounds().contains(point.point))navigate(point);});
  function drawLines(plan){
    const wanted=new Set();
    for(const section of plan.segments){
      const key=roadKey+':'+section.from+':'+section.to,previous=sectionLayers.get(section.type);
      if(previous?.key===key){wanted.add(section.type);continue;}
      const a=position(section.from),b=position(section.to),path=window.KPMAPTrafficLocation?.intervalPath(D[roadKey],a,b);
      if(!path?.length)continue;
      wanted.add(section.type);
      if(previous){previous.layers.forEach(line=>line.setLatLngs(path));previous.key=key;continue;}
      const opts={renderer,pane:'pinPlanPane',interactive:false,lineCap:'butt',lineJoin:'round'};
      const layers=[L.polyline(path,{...opts,color:section.color,weight:18,opacity:1,noClip:true,className:'kp-pin-section',pinPhase:section.type}).addTo(lines)];
      sectionLayers.set(section.type,{key,layers});
    }
    for(const[type,entry]of sectionLayers)if(!wanted.has(type)){entry.layers.forEach(line=>lines.removeLayer(line));sectionLayers.delete(type);}
    drawSectionSheen(plan);
  }
  function drawSectionSheen(plan=shape){
    if(disposed||!showSections||!enabled||pinZooming||!pinInView||document.hidden||!plan){sectionSheen.pause();return;}
    const paths=plan.segments.map(s=>sectionLayers.get(s.type)?.layers[0].getElement()).filter(Boolean);
    sectionSheen.show(paths[0]?.parentNode,paths.map(node=>({node})),plan.roadColor);
  }
  function navigate(point){
    data().active=point.key;window.dispatchEvent(new CustomEvent('kpmap-browse-map'));map.stop();map.panTo(point.point,{animate:false});update();
  }
  function revealPlan(){
    if(!enabled||!shape?.points.length)return;const points=shape.points.map(p=>p.point),bounds=map.getBounds().pad(-.1);if(points.every(p=>bounds.contains(p)))return;
    window.dispatchEvent(new CustomEvent('kpmap-browse-map'));map.stop();if(points.length===1)map.panTo(points[0],{animate:false});else map.fitBounds(L.latLngBounds(points),{padding:[55,65],maxZoom:map.getZoom(),animate:false});
  }
  function viewRegulation(){
    const plan=model();if(plan.error||!Number.isFinite(plan.start)||!Number.isFinite(plan.end))return;
    if(!enabled)setEnabled(true);
    const bounds=L.latLngBounds([]);lines.eachLayer(line=>{if(line.options.pinPhase)bounds.extend(line.getBounds());});
    if(!bounds.isValid())return;
    // Mobile closes its modal; desktop keeps the input window available.
    if(modal)closeWindow({reveal:false});
    window.dispatchEvent(new CustomEvent('kpmap-browse-map'));map.stop();
    window.KPMAPKpRuler?.fitViewport?.();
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
    const paddingTopLeft=L.point(left,45),paddingBottomRight=L.point(right,65);
    const fittedZoom=Math.min(17,map.getBoundsZoom(bounds,false,paddingTopLeft.add(paddingBottomRight)));
    // Leave one additional full zoom level around the fitted section. Compute
    // the target before moving so this needs only one destination tile load.
    const overviewZoom=Math.max(map.getMinZoom(),fittedZoom-1);
    map.fitBounds(bounds,{paddingTopLeft,paddingBottomRight,maxZoom:overviewZoom,animate:false});
    container.scrollIntoView?.({block:'start',behavior:'auto'});schedule();
  }
  function marker(point){
    let record=markers.get(point.key);if(record)return record;
    const anchor=document.createElement('button');anchor.type='button';anchor.className='kp-pin-map-anchor';anchor.dataset.pinPoint=point.key;anchor.innerHTML=window.KPMAPPinPointVisual(point.key);
    const label=document.createElement('button');label.type='button';label.className='kp-pin-map-label';label.dataset.pinPoint=point.key;label.innerHTML='<small></small>';
    anchor.onclick=label.onclick=e=>{e.preventDefault();e.stopPropagation();const p=shape?.points.find(p=>p.key===point.key);if(p)navigate(p);};
    const color=window.KPMAPPinPointBackground(point.key);
    const leader=svg('line',{class:'kp-pin-map-leader','data-pin-point':point.key,stroke:color,'stroke-linecap':'round'});
    const dot=svg('circle',{class:'kp-pin-map-dot','data-pin-point':point.key,fill:color,stroke:'#21394b','stroke-width':1.3});
    leaders.insertBefore(leader,pinDots);pinDots.appendChild(dot);
    overlay.append(anchor,label);record={anchor,label,leader,dot,color,value:label.firstElementChild};markers.set(point.key,record);return record;
  }
  function perpendicular(segment){
    if(!segment)return {x:0,y:-1};
    // Keep subpixel precision on short segments, even at overview zoom.
    const project=point=>map.layerPointToContainerPoint(map.project(point).subtract(map.getPixelOrigin()));
    const a=project(segment[0]),b=project(segment[1]);
    const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);
    if(length<1e-8)return {x:0,y:-1};
    const sign=dx>=0?1:-1;return {x:sign*dy/length,y:-sign*dx/length};
  }
  function annotation(p,normal,dimensions,limits,occupied,blocked,previous){
    const {iconHalf,labelHalfWidth,labelHalfHeight,scale}=dimensions,{w,h}=limits;
    // First distance at which the upright icon and label boxes no longer overlap.
    const sizeAlongNormal=Math.min((iconHalf+labelHalfWidth)/Math.abs(normal.x),(iconHalf+labelHalfHeight)/Math.abs(normal.y));
    const place=(d,hw,hh)=>{const x=p.x+normal.x*d,y=p.y+normal.y*d;return {x,y,left:x-hw,right:x+hw,top:y-hh,bottom:y+hh};};
    const inside=box=>box.left>=3&&box.right<=w-3&&box.top>=3&&box.bottom<=h-3;
    const intersects=(a,b)=>a.left<b.right+4&&a.right>b.left-4&&a.top<b.bottom+4&&a.bottom>b.top-4;
    let best=null;
    const candidates=[26,40,54].flatMap(distance=>[distance,-distance]);
    if(previous)candidates.unshift(previous);
    // Keep the icon on the same side during a pan. The map clips it at the edge.
    for(const distance of candidates){
      const icon=place(distance*scale,iconHalf,iconHalf);
      const label=place(distance*scale+Math.sign(distance)*(sizeAlongNormal+3*scale),labelHalfWidth,labelHalfHeight);
      if(pinPanning&&distance===previous)return {icon,label,distance,score:0};
      if(!inside(icon)||!inside(label))continue;
      let score=0;
      if(blocked&&(intersects(icon,blocked)||intersects(label,blocked)))score+=10;
      for(const b of occupied)score+=Number(intersects(icon,b))+Number(intersects(label,b));
      if(!score)return {icon,label,distance,score};
      if(!best||score<best.score)best={icon,label,distance,score};
    }
    return best;
  }
  function drawPins(){
    frame=0;if(disposed||!enabled||pinZooming||document.hidden||!pinInView)return;
    const plan=shape||model(),size=map.getSize(),center=map.getCenter(),w=size.x,h=size.y;
    const view=[lastGeometry,plan.active,w,h,center.lat,center.lng,map.getZoom(),map.getBearing?.()||0,open,modal,layoutVersion].join('|');
    if(view===lastPinView)return;lastPinView=view;
    // Scale the visible markers with zoom; use the same dimensions for collision
    // layout so zooming out actually frees space rather than leaving large gaps.
    const pinScale=Math.max(.58,Math.min(1.12,.62+(map.getZoom()-10)*.095));
    const occupied=[],wanted=new Set();
    const small=compact(),dimensions={iconHalf:(small?17:22)*pinScale,labelHalfWidth:(small?31.5:37.5)*pinScale,labelHalfHeight:(small?13:15)*pinScale,scale:pinScale};
    style(overlay,'--pin-scale',pinScale.toFixed(3));attr(leaders,'viewBox','0 0 '+w+' '+h);
    if(blockedDirty){
      const box=open&&!modal?dialog.getBoundingClientRect():null,host=box?container.getBoundingClientRect():null;
      blockedRect=box&&box.width?{left:box.left-host.left,top:box.top-host.top,right:box.right-host.left,bottom:box.bottom-host.top}:null;blockedDirty=false;
    }
    const blocked=blockedRect;
    for(const point of plan.points){
      wanted.add(point.key);const record=marker(point),p=map.latLngToContainerPoint(point.point);
      const onScreen=p.x>=0&&p.y>=0&&p.x<=w&&p.y<=h;
      const placementKey=plan.roadKey+':'+point.kp;
      const chosen=onScreen?annotation(p,perpendicular(point.segment),dimensions,{w,h},occupied,blocked,record.placementKey===placementKey?record.distance:null):null;
      if(chosen){record.placementKey=placementKey;record.distance=chosen.distance;}
      for(const e of [record.anchor,record.label]){if(e.hidden!==!chosen)e.hidden=!chosen;style(e,'--pin-color',record.color);attr(e,'aria-pressed',plan.active===point.key);attr(e,'aria-label',point.label+' '+core.format(point.kp)+' KP');attr(e,'data-pin-name',point.label);}
      attr(record.dot,'visibility',onScreen?'visible':'hidden');
      if(onScreen){attr(record.dot,'cx',p.x);attr(record.dot,'cy',p.y);attr(record.dot,'r',8*pinScale);}
      attr(record.leader,'visibility',chosen?'visible':'hidden');text(record.value,core.format(point.kp)+' KP');if(!chosen)continue;
      const {icon,label}=chosen;occupied.push(icon,label);
      const move=(element,at)=>style(element,'transform','translate3d('+at.x.toFixed(2)+'px,'+at.y.toFixed(2)+'px,0) translate(-50%,-50%) scale(var(--pin-scale))');
      move(record.anchor,icon);move(record.label,label);
      for(const[key,value]of Object.entries({x1:p.x,y1:p.y,x2:icon.x,y2:icon.y,'stroke-width':2.5*pinScale}))attr(record.leader,key,value);
    }
    for(const[key,record]of markers)if(!wanted.has(key)){record.anchor.remove();record.label.remove();record.leader.remove();record.dot.remove();markers.delete(key);}
  }
  function cancelPins(){if(frame)cancelAnimationFrame(frame);frame=0;}
  function schedule(){if(!frame&&!disposed&&enabled&&!pinZooming&&!document.hidden&&pinInView&&(shape?.points.length||markers.size))frame=requestAnimationFrame(drawPins);}
  function moveStart(){pinPanning=true;}
  function movePins(){
    if(pinZooming||!enabled||document.hidden||!pinInView||!(shape?.points.length||markers.size))return;
    cancelPins();drawPins();
  }
  function moveEnd(){pinPanning=false;lastPinView='';schedule();}
  function zoomStart(){pinZooming=true;sectionSheen.pause();overlay.hidden=true;cancelPins();}
  function zoomEnd(){pinZooming=false;overlay.hidden=!enabled;lastPinView='';schedule();queueMicrotask(()=>drawSectionSheen());}
  function visibility(){if(document.hidden)cancelPins();else schedule();drawSectionSheen();}
  function syncRoad(){
    if(D[r.value]&&roadKey!==r.value){roadKey=r.value;lastGeometry='';if(open){dialog.style.left='';dialog.style.top='';dialog.style.right='';}update();}
  }
  function resize(){invalidateLayout();if(open)present();schedule();}
  r.addEventListener('change',syncRoad);window.addEventListener('kpmap-kp-selected',syncRoad);
  const legendChanged=e=>{if(e.target.closest('.chip'))syncRoad();};document.getElementById('legend')?.addEventListener('click',legendChanged);
  const choose=e=>{if(e.detail?.roadKey!==roadKey)return;const point=shape?.points.find(p=>p.key===e.detail.key);if(point)navigate(point);};window.addEventListener('kpmap-pin-point-selected',choose);
  map.on('movestart',moveStart);map.on('move',movePins);map.on('moveend',moveEnd);map.on('rotate',schedule);map.on('resize',resize);map.on('zoomstart',zoomStart);map.on('zoomend',zoomEnd);window.addEventListener('resize',resize);document.addEventListener('fullscreenchange',resize);document.addEventListener('visibilitychange',visibility);
  const resizeObserver=window.ResizeObserver?new ResizeObserver(resize):null;resizeObserver?.observe(container);
  const visibilityObserver=window.IntersectionObserver?new IntersectionObserver(entries=>{pinInView=entries[0]?.isIntersecting!==false;if(pinInView)schedule();else cancelPins();drawSectionSheen();},{rootMargin:'100px'}):null;visibilityObserver?.observe(container);
  let drag=null;const head=dialog.querySelector('.kp-pin-head');
  head.addEventListener('pointerdown',e=>{if(modal||e.target.closest('button'))return;const box=dialog.getBoundingClientRect(),host=container.getBoundingClientRect();drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:box.left-host.left,top:box.top-host.top};head.setPointerCapture?.(e.pointerId);e.preventDefault();e.stopPropagation();});
  head.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;dialog.style.right='auto';dialog.style.left=Math.max(4,Math.min(container.clientWidth-dialog.offsetWidth-4,drag.left+e.clientX-drag.x))+'px';dialog.style.top=Math.max(4,Math.min(container.clientHeight-dialog.offsetHeight-4,drag.top+e.clientY-drag.y))+'px';invalidateLayout();schedule();});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])head.addEventListener(event,()=>{drag=null;});
  window.KPMAPPinPlan={getState:()=>({...model(),open,modal,enabled,selectedSlot}),open:()=>openWindow(launches[0]),close:closeWindow,setEnabled};
  map.on('unload',()=>{disposed=true;closeWindow();cancelPins();sectionSheen.pause();lines.remove();sectionLayers.clear();renderer.remove();overlay.remove();dialog.remove();backdrop.remove();launchGroups.forEach(e=>e.remove());resizeObserver?.disconnect();visibilityObserver?.disconnect();map.off('movestart',moveStart);map.off('move',movePins);map.off('moveend',moveEnd);map.off('rotate',schedule);map.off('resize',resize);map.off('zoomstart',zoomStart);map.off('zoomend',zoomEnd);document.removeEventListener('keydown',keydown,true);document.removeEventListener('focusin',keepFocus,true);document.removeEventListener('visibilitychange',visibility);window.removeEventListener('resize',resize);document.removeEventListener('fullscreenchange',resize);r.removeEventListener('change',syncRoad);window.removeEventListener('kpmap-kp-selected',syncRoad);window.removeEventListener('kpmap-pin-point-selected',choose);document.getElementById('legend')?.removeEventListener('click',legendChanged);window.KPMAPKpRuler?.setPlan(null);});
  if(restored&&r.value!==roadKey){r.value=roadKey;r.dispatchEvent(new Event('change',{bubbles:true}));}
  if(enabled&&showSections)lines.addTo(map);syncEnabled();update();
})();
