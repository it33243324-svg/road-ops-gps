(function(root){
  'use strict';
  const round=value=>Math.round(value*10)/10;
  function viewFor(data,value,width){
    const normalSpan=width<=700?5:7,length=data.max-data.min;
    const fitted=length<normalSpan*2;
    const pixels=fitted?(Math.max(1,width-32)/Math.max(.1,length)):width/(normalSpan*2);
    const span=fitted?width/(pixels*2):normalSpan;
    const viewCenter=fitted?(data.min+data.max)/2:value;
    const high=viewCenter+span;
    return {fitted,pixels,span,viewCenter,high,cursorX:(high-value)*pixels};
  }
  function nearestMark(marks,value){
    if(!marks?.length||!Number.isFinite(value))return null;
    let lo=0,hi=marks.length;
    while(lo<hi){const mid=(lo+hi)>>1;if(marks[mid][0]<value)lo=mid+1;else hi=mid;}
    const a=marks[Math.max(0,lo-1)],b=marks[Math.min(marks.length-1,lo)];
    return Math.abs(a[0]-value)<=Math.abs(b[0]-value)+1e-9?a:b;
  }
  function layoutFacilities(rows,pixels){
    const ends=[-Infinity,-Infinity];
    return rows.slice().sort((a,b)=>b.kp-a.kp).map(f=>{
      const width=Array.from(f.name).reduce((n,ch)=>n+(/[\x20-\x7e]/.test(ch)?6.5:11),0)+12;
      const anchor=-f.kp*pixels,wanted=anchor-width/2;
      const lane=wanted>=ends[0]+4?0:wanted>=ends[1]+4?1:ends[0]<=ends[1]?0:1;
      const left=Math.max(wanted,ends[lane]+4);ends[lane]=left+width;
      return {...f,width,lane,offset:left-anchor};
    });
  }
  const api={nearestMark,round,layoutFacilities,viewFor};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(!root.document)return;
  const doc=root.document,traffic=doc.querySelector('section.traffic');
  if(!traffic||typeof D==='undefined'||typeof map==='undefined')return;
  const svgNS='http://www.w3.org/2000/svg',cache=new Map();
  const make=(name,attrs={},text)=>{
    const node=doc.createElementNS(svgNS,name);
    for(const [key,value]of Object.entries(attrs))node.setAttribute(key,String(value));
    if(text!==undefined)node.textContent=text;
    return node;
  };
  const panel=doc.createElement('section');
  panel.id='kpmapKpRuler';panel.className='kpmap-kp-ruler';panel.setAttribute('aria-label','周辺KPのスライダー');
  panel.innerHTML='<div class="kr-toolbar"><label class="kr-mode-label"><span class="kr-sr-only">スライダーの基準</span><span class="kr-mode-display" aria-hidden="true">選択KP</span><select class="kr-mode"><option value="selected">現在選択中のKP基準</option><option value="gps">現在地のKP基準</option></select></label><div class="kr-readout"><span class="kr-road"></span><span class="kr-value"><output>—</output><small>KP</small></span></div><button class="kr-reset" type="button" aria-label="基準KPへ戻る" title="基準KPへ戻る">基準へ</button></div><div class="kr-plot"><svg class="kr-scale" aria-hidden="true"></svg><input class="kr-range" type="range" step="0.1" aria-label="周辺のKPを選択" aria-describedby="kpRulerHelp"><span class="kr-guide"></span><span class="kr-halo"></span><span class="kr-handle"></span><span class="kr-flare"></span><span class="kr-empty">KPを選ぶと周辺の目盛りを表示します</span></div><span id="kpRulerHelp" class="kr-sr-only">目盛りを左右にスライド、またはタップして選択します。右が小さいKP、左が大きいKPです。左右の矢印キーは0.1KP、Shiftと矢印キーは0.5KP移動します。短い道路は全区間を表示し、操作バーを動かして選択します。</span><span class="kr-status kr-sr-only" role="status" aria-live="polite"></span>';
  traffic.before(panel);
  const plot=panel.querySelector('.kr-plot'),svg=panel.querySelector('.kr-scale'),range=panel.querySelector('.kr-range');
  const roadName=panel.querySelector('.kr-road'),output=panel.querySelector('output'),modeSelect=panel.querySelector('.kr-mode');
  const reset=panel.querySelector('.kr-reset'),empty=panel.querySelector('.kr-empty'),status=panel.querySelector('.kr-status');
  let mode='selected',selectedBase=null,gps=null,gpsFailed=false,active=null,center=0,width=0,span=7,view=null;
  let drag=null,frame=0,motion=0,animationTarget=null,ownSelection=false,inView=true,disposed=false;
  let renderKey='',movingGroup=null,numericLabels=[],referenceLine=null,referenceDot=null,track=null,lastValue='';
  let gpsExpiry=0,wheelTimer=0,pulseTimer=0,effects=[];
  const reduce=root.matchMedia?.('(prefers-reduced-motion: reduce)');
  const canAnimate=()=>!reduce?.matches&&!doc.hidden&&inView;
  // Keep attribution on the map, sharing its bottom row with the scale.
  const mapElement=map.getContainer(),credit=map.attributionControl?.getContainer();
  let creditObserver=null;
  if(credit){
    credit.classList.add('kpmap-inline-credit');mapElement.appendChild(credit);
    doc.querySelector('.kpmap-map-credit')?.remove();mapElement.classList.add('kpmap-credit-inside');
    const measureCredit=()=>mapElement.style.setProperty('--kpmap-credit-width',Math.ceil(credit.getBoundingClientRect().width||155)+'px');
    measureCredit();map.on('resize',measureCredit);
    if(root.ResizeObserver){creditObserver=new root.ResizeObserver(measureCredit);creditObserver.observe(credit);}
  }
  function record(key){
    const route=D[key];if(!route?.marks?.length)return null;
    if(!cache.has(key)){
      const marks=route.marks;
      cache.set(key,{key,route,marks,min:marks[0][0],max:marks[marks.length-1][0],ticks:new Set(marks.map(mark=>Math.round(mark[0]*10))),facilities:null});
    }
    return cache.get(key);
  }
  function facilityRows(data){
    if(data.facilities===null){
      const projected=root.KPMAPNextFacilities?.facilityProjections(data.route)||[];
      const names=new Set();
      data.facilities=projected.filter(x=>['IC','SIC','JCT','PA','SA'].includes(x.facility.type)).map(x=>({name:x.facility.name,type:x.facility.type,kp:x.projection.kp})).filter(x=>{
        const id=x.name+':'+round(x.kp);if(names.has(id))return false;names.add(id);return true;
      }).sort((a,b)=>a.kp-b.kp);
    }
    return data.facilities;
  }
  function readSelection(){
    if(typeof pickedKp==='undefined'||!pickedKp)return null;
    const data=record(r.value),mark=data&&nearestMark(data.marks,pickedKp[2]);
    return mark&&Math.abs(mark[0]-pickedKp[2])<1e-6&&Math.abs(mark[1]-pickedKp[0])<1e-6&&Math.abs(mark[2]-pickedKp[1])<1e-6?{key:r.value,kp:mark[0]}:null;
  }
  const freshGps=()=>gps&&Date.now()-gps.timestamp<=60000?gps:null;
  const basis=()=>mode==='gps'?freshGps():selectedBase;
  function clamp(value){return active?Math.max(active.min,Math.min(active.max,value)):value;}
  function cancelMotion(){
    if(motion)root.cancelAnimationFrame(motion);
    motion=0;animationTarget=null;
  }
  function stopEffects(){effects.forEach(effect=>effect.cancel());effects=[];clearTimeout(pulseTimer);panel.classList.remove('is-committing');}
  function pulse(){
    stopEffects();if(!canAnimate())return;
    panel.classList.add('is-committing');
    const flare=panel.querySelector('.kr-flare'),halo=panel.querySelector('.kr-halo');
    if(flare.animate){
      effects.push(flare.animate([{transform:'translateX(-120%)',opacity:0},{opacity:.95,offset:.25},{transform:'translateX(400%)',opacity:0}],{duration:560,easing:'cubic-bezier(.2,.6,.3,1)'}));
      effects.push(halo.animate([{transform:'translateX(-50%) scale(.55)',opacity:.8},{transform:'translateX(-50%) scale(1.8)',opacity:0}],{duration:520,easing:'ease-out'}));
    }
    pulseTimer=root.setTimeout(()=>{panel.classList.remove('is-committing');effects=[];},600);
  }
  function announce(){if(active)status.textContent=active.route.name+' '+round(center).toFixed(1)+' KPを選択しました';}
  function rebuild(anchor){
    renderKey=[active.key,width,span,anchor].join(':');
    const pixels=view.pixels,left=anchor-span,group=make('g'),paths=['','','',''];
    numericLabels=[];
    const lo=Math.max(Math.ceil(active.min*10-1e-7),Math.floor((left-1)*10));
    const hi=Math.min(Math.floor(active.max*10+1e-7),Math.ceil((anchor+span+1)*10));
    for(let i=lo;i<=hi;i++){
      if(!active.ticks.has(i))continue;
      const x=(anchor+span-i/10)*pixels,whole=i%10===0,half=i%5===0,kind=whole?3:half?2:i%2===0?1:0;
      paths[kind]+='M'+x.toFixed(2)+' 35v'+[3,4.5,7,10][kind];
      if(whole){
        const text=String(i/10),node=make('text',{x,y:55,'text-anchor':'middle',class:'kr-number'},text);
        numericLabels.push({node,x,halfWidth:((text.match(/[0-9]/g)||[]).length*6.6+(text.includes('.')?3.3:0))/2,visible:null});
        group.appendChild(node);
      }
    }
    paths.forEach((d,i)=>{if(d)group.insertBefore(make('path',{d,fill:'none',class:'kr-tick kr-tick-'+i}),group.firstChild);});
    if(active.facilityLayoutScale!==pixels){
      active.facilityLayout=layoutFacilities(facilityRows(active),pixels);active.facilityLayoutScale=pixels;
    }
    for(const f of active.facilityLayout){
      const x=(anchor+span-f.kp)*pixels;if(x<-120||x>width+120)continue;
      // Stable rows are computed for the entire road, so labels do not jump
      // between rows as a neighbour enters the visible window.
      const labelWidth=f.width,boxX=view.fitted?Math.max(3,Math.min(width-labelWidth-3,x+f.offset)):x+f.offset,y=f.lane?15:0;
      const name=f.name.normalize('NFKC').toUpperCase();
      const tone=name.includes('SA')?'sa':name.includes('PA')?'pa':f.type.toLowerCase();
      const label=make('g',{'aria-hidden':'true',class:'kr-facility kr-facility-'+tone,'data-type':f.type});
      label.appendChild(make('title',{},f.name+' '+f.kp.toFixed(1)+' KP'));
      label.appendChild(make('rect',{x:boxX,y,width:labelWidth,height:14,rx:4,class:'kr-facility-bg'}));
      label.appendChild(make('text',{x:boxX+labelWidth/2,y:y+10.7,'text-anchor':'middle',class:'kr-facility-text'},f.name));
      group.appendChild(label);
    }
    const fragment=doc.createDocumentFragment();
    track=make('line',{y1:32,y2:32,class:'kr-track'});fragment.appendChild(track);
    fragment.appendChild(group);movingGroup=group;
    referenceLine=make('line',{y1:28,y2:42,class:'kr-reference'});
    referenceDot=make('circle',{cy:32,r:3,class:'kr-reference-dot'});
    fragment.append(referenceLine,referenceDot);svg.replaceChildren(fragment);
  }
  function draw(){
    if(disposed)return;
    width=plot.clientWidth||map.getSize().x;span=width<=700?5:7;
    const modeText=width<=700?(mode==='gps'?'現在地KP':'選択KP'):modeSelect.options[modeSelect.selectedIndex].textContent;
    const modeDisplay=panel.querySelector('.kr-mode-display');
    if(modeDisplay.textContent!==modeText)modeDisplay.textContent=modeText;
    const ref=basis(),data=ref&&record(ref.key),waiting=!data;
    panel.classList.toggle('is-unavailable',waiting);
    range.disabled=waiting;reset.disabled=waiting;
    panel.style.setProperty('--kr-road',(data||record(r.value))?.route.color||'#2385ff');
    roadName.textContent=(data||record(r.value))?.route.name||'';
    if(waiting){
      active=null;view=null;output.textContent='—';lastValue='';svg.replaceChildren();renderKey='';
      empty.textContent=mode==='gps'?(gpsFailed?'現在地のKPを取得できません':'現在地のKPを取得すると表示します'):'KPを選ぶと周辺の目盛りを表示します';
      return;
    }
    active=data;center=clamp(center);
    view=viewFor(active,center,width);span=view.span;
    panel.classList.toggle('is-fitted',view.fitted);
    panel.style.setProperty('--kr-cursor-x',view.cursorX.toFixed(2)+'px');
    const anchor=view.fitted?view.viewCenter:Math.floor(center),key=[active.key,width,span,anchor].join(':');
    svg.setAttribute('viewBox','0 0 '+width+' 58');
    if(key!==renderKey)rebuild(anchor);
    const pixels=view.pixels,shift=(view.viewCenter-anchor)*pixels;
    movingGroup.setAttribute('transform','translate('+shift.toFixed(3)+' 0)');
    for(const label of numericLabels){
      const x=label.x+shift,visible=x>label.halfWidth+3&&x<width-label.halfWidth-3;
      if(visible!==label.visible){label.node.style.visibility=visible?'visible':'hidden';label.visible=visible;}
    }
    track.setAttribute('x1',Math.max(0,(view.high-active.max)*pixels));track.setAttribute('x2',Math.min(width,(view.high-active.min)*pixels));
    const refX=(view.high-ref.kp)*pixels,refVisible=refX>=0&&refX<=width;
    referenceLine.setAttribute('x1',refX);referenceLine.setAttribute('x2',refX);referenceDot.setAttribute('cx',refX);
    referenceLine.style.visibility=referenceDot.style.visibility=refVisible?'visible':'hidden';
    panel.classList.toggle('is-gps',mode==='gps');
    const value=round(center).toFixed(1);
    if(value!==lastValue){output.textContent=value;range.value=value;range.setAttribute('aria-valuetext',active.route.name+' '+value+' KP');lastValue=value;}
    range.min=String(active.min);range.max=String(active.max);range.value=value;
    reset.title='基準 '+ref.kp.toFixed(1)+' KPへ戻る';
    panel.dataset.road=active.key;panel.dataset.selectedKp=value;panel.dataset.baseKp=String(ref.kp);panel.dataset.span=String(span);
  }
  function schedule(){if(!frame&&!disposed)frame=root.requestAnimationFrame(()=>{frame=0;draw();});}
  function commit(){
    if(!active||!basis())return;
    const mark=nearestMark(active.marks,center);if(!mark)return;
    center=mark[0];draw();
    // Use the same selection path as KP labels/dots. The emitted selection
    // event must not reset this ruler's exploration anchor to every new tick.
    ownSelection=true;
    try{
      root.dispatchEvent(new CustomEvent('kpmap-browse-map'));
      pickKp(mark[1],mark[2],mark[0],null,active.key);
      map.stop().panTo([mark[1],mark[2]],{animate:canAnimate(),duration:.35,easeLinearity:.25});
    }finally{ownSelection=false;}
    pulse();announce();
  }
  function moveTo(value,{select=false,smooth=true}={}){
    cancelMotion();if(!active)return;
    const target=nearestMark(active.marks,clamp(value));if(!target)return;
    if(!smooth||!canAnimate()||Math.abs(center-target[0])<.002){center=target[0];draw();if(select)commit();return;}
    const start=center,at=root.performance.now(),duration=select?220:260;
    animationTarget={value:target[0],select};
    const step=now=>{
      const t=Math.min(1,(now-at)/duration),ease=1-Math.pow(1-t,3);
      center=start+(target[0]-start)*ease;draw();
      if(t<1)motion=root.requestAnimationFrame(step);
      else{motion=0;animationTarget=null;center=target[0];draw();if(select)commit();}
    };
    motion=root.requestAnimationFrame(step);
  }
  function adoptBasis(smooth=true){
    const ref=basis();cancelDrag();
    if(!ref){cancelMotion();draw();return;}
    const data=record(ref.key);if(!data){draw();return;}
    const same=active?.key===ref.key;active=data;
    if(!same){center=ref.kp;renderKey='';draw();}
    else moveTo(ref.kp,{smooth});
  }
  function cancelDrag(){
    if(!drag)return;
    const cancelled=drag;drag=null;panel.classList.remove('is-dragging');
    if(range.hasPointerCapture?.(cancelled.id))range.releasePointerCapture(cancelled.id);
    center=cancelled.start;draw();
  }
  range.addEventListener('pointerdown',event=>{
    if(range.disabled||event.button!==0)return;
    cancelMotion();clearTimeout(wheelTimer);stopEffects();
    range.focus({preventScroll:true});range.setPointerCapture?.(event.pointerId);
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,start:center,width,left:plot.getBoundingClientRect().left,pixels:view.pixels,high:view.high,fitted:view.fitted,distance:0,vertical:false};
    event.preventDefault();
  });
  range.addEventListener('pointermove',event=>{
    if(!drag||event.pointerId!==drag.id)return;
    const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
    if(Math.abs(dy)>Math.abs(dx)+8&&Math.abs(dx)<8){drag.vertical=true;return;}
    if(drag.vertical)return;
    drag.distance=Math.max(drag.distance,Math.abs(dx));
    if(drag.distance>3){panel.classList.add('is-dragging');center=clamp(drag.fitted?drag.high-(event.clientX-drag.left)/drag.pixels:drag.start+dx/drag.pixels);schedule();}
  });
  range.addEventListener('pointerup',event=>{
    if(!drag||event.pointerId!==drag.id)return;
    const done=drag;drag=null;panel.classList.remove('is-dragging');
    if(range.hasPointerCapture?.(event.pointerId))range.releasePointerCapture(event.pointerId);
    if(done.vertical){center=done.start;draw();return;}
    const target=done.distance<4?done.high-(event.clientX-done.left)/done.pixels:center;
    moveTo(target,{select:true});event.preventDefault();
  });
  range.addEventListener('pointercancel',cancelDrag);
  range.addEventListener('lostpointercapture',cancelDrag);
  range.addEventListener('keydown',event=>{
    if(!active)return;
    const step=event.shiftKey ? .5 : .1,delta={ArrowRight:-step,ArrowUp:step,ArrowLeft:step,ArrowDown:-step,PageUp:1,PageDown:-1};
    if(event.key in delta){event.preventDefault();moveTo(center+delta[event.key],{select:true,smooth:false});}
    else if(event.key==='Home'){event.preventDefault();moveTo(active.min,{select:true});}
    else if(event.key==='End'){event.preventDefault();moveTo(active.max,{select:true});}
  });
  // Native accessibility actions can adjust the range without pointer events.
  range.addEventListener('input',()=>{if(!drag)moveTo(Number(range.value),{select:true,smooth:false});});
  range.addEventListener('wheel',event=>{
    if(!active||drag||Math.abs(event.deltaX)<Math.abs(event.deltaY)&&!event.shiftKey)return;
    const amount=event.deltaX||event.deltaY;if(!amount)return;
    event.preventDefault();cancelMotion();center=clamp(center-amount/view.pixels);schedule();
    clearTimeout(wheelTimer);wheelTimer=root.setTimeout(()=>moveTo(center,{select:true}),130);
  },{passive:false});
  modeSelect.addEventListener('change',()=>{
    mode=modeSelect.value;clearTimeout(wheelTimer);cancelMotion();
    panel.querySelector('.kr-mode-display').textContent=mode==='gps'?'現在地KP':'選択KP';
    if(mode==='selected')selectedBase=readSelection();
    adoptBasis();
    if(mode==='gps'&&!freshGps())root.KPMAPLocation?.request(false);
  });
  reset.addEventListener('click',()=>{const ref=basis();if(ref)moveTo(ref.kp,{select:true});});
  function selectionChanged(){
    if(ownSelection)return;
    selectedBase=readSelection();
    if(mode==='selected')adoptBasis();
  }
  root.addEventListener('kpmap-kp-selected',selectionChanged);
  q.addEventListener('input',selectionChanged);
  r.addEventListener('change',selectionChanged);
  doc.getElementById('legend')?.addEventListener('click',event=>{if(event.target.closest('.chip'))selectionChanged();});
  root.addEventListener('kpmap-road-location',event=>{
    const d=event.detail||{},data=record(d.routeKey);
    const previous=gps;
    const mark=data&&Number.isFinite(d.kp)&&Number.isFinite(d.roadDistance)&&d.roadDistance<=.5&&nearestMark(data.marks,d.kp);
    clearTimeout(gpsExpiry);
    gps=mark?{key:data.key,kp:mark[0],timestamp:Date.now()}:null;gpsFailed=!gps;
    if(gps)gpsExpiry=root.setTimeout(()=>{if(mode==='gps')adoptBasis(false);},60010);
    if(mode!=='gps')return;
    // Follow the reference only while the user is still at it. GPS fixes may
    // update the red reference marker without undoing manual exploration.
    if(!drag&&(!previous||!active||previous.key!==gps?.key||Math.abs(center-previous.kp)<.151))adoptBasis();
    else if(!gps)adoptBasis(false);else schedule();
  });
  root.addEventListener('kpmap-location-error',()=>{
    gps=null;gpsFailed=true;clearTimeout(gpsExpiry);
    if(mode==='gps'){cancelMotion();adoptBasis(false);}
  });
  doc.addEventListener('visibilitychange',()=>{
    if(doc.hidden){cancelDrag();const target=animationTarget;cancelMotion();stopEffects();clearTimeout(wheelTimer);if(target){center=target.value;draw();if(target.select)commit();}}
    else{if(mode==='gps'&&!freshGps())adoptBasis(false);else schedule();}
  });
  const observer=root.ResizeObserver?new root.ResizeObserver(schedule):null;
  if(observer)observer.observe(plot);else root.addEventListener('resize',schedule);
  const visibility=root.IntersectionObserver?new root.IntersectionObserver(entries=>{
    inView=entries[0]?.isIntersecting!==false;
    if(!inView&&motion){const target=animationTarget;cancelMotion();if(target){center=target.value;draw();if(target.select)commit();}}
  }):null;
  visibility?.observe(panel);
  map.on('unload',()=>{disposed=true;cancelMotion();stopEffects();clearTimeout(gpsExpiry);clearTimeout(wheelTimer);if(frame)root.cancelAnimationFrame(frame);observer?.disconnect();visibility?.disconnect();creditObserver?.disconnect();});
  selectedBase=readSelection();
  if(selectedBase){active=record(selectedBase.key);center=selectedBase.kp;}
  api.getState=()=>({mode,roadKey:active?.key||null,kp:active?round(center):null,baseKp:basis()?.kp??null,span,fitted:!!view?.fitted,available:!!active,dragging:!!drag});
  root.KPMAPKpRuler=api;
  draw();
})(typeof window!=='undefined'?window:globalThis);
