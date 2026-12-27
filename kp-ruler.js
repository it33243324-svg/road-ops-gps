(function(root){
  'use strict';
  const round=value=>Math.round(value*10)/10;
  function viewFor(data,value,width,requestedSpan){
    const normalSpan=[3,5,7].includes(requestedSpan)?requestedSpan:5,length=data.max-data.min;
    const fitted=length<normalSpan*2;
    const pixels=fitted?(Math.max(1,width-32)/Math.max(.1,length)):width/(normalSpan*2);
    const span=fitted?width/(pixels*2):normalSpan;
    const viewCenter=fitted?(data.min+data.max)/2:value;
    const high=viewCenter+span;
    return {fitted,pixels,span,viewCenter,high,cursorX:data.key==='hiroshima_iwakuni'?width-(high-value)*pixels:(high-value)*pixels};
  }
  function nearestMark(marks,value){
    if(!marks?.length||!Number.isFinite(value))return null;
    let lo=0,hi=marks.length;
    while(lo<hi){const mid=(lo+hi)>>1;if(marks[mid][0]<value)lo=mid+1;else hi=mid;}
    const a=marks[Math.max(0,lo-1)],b=marks[Math.min(marks.length-1,lo)];
    return Math.abs(a[0]-value)<=Math.abs(b[0]-value)+1e-9?a:b;
  }
  function layoutFacilities(rows,pixels,reverse=false){
    const axis=reverse?-1:1;
    const ends=[-Infinity,-Infinity];
    return rows.slice().sort((a,b)=>axis*(b.kp-a.kp)).map(f=>{
      const width=Array.from(f.name).reduce((n,ch)=>n+(/[\x20-\x7e]/.test(ch)?9.5:17),0)+18;
      const anchor=-f.kp*pixels*axis,wanted=anchor-width/2;
      const lane=wanted>=ends[0]+7?0:wanted>=ends[1]+7?1:ends[0]<=ends[1]?0:1;
      const left=Math.max(wanted,ends[lane]+7);ends[lane]=left+width;
      return {...f,width,lane,offset:left-anchor};
    });
  }
  function selectionPosition(cursorX,width){
    const half=Math.min(94,(width-16)/2),x=Math.max(half+8,Math.min(width-half-8,cursorX));
    return {x,offset:cursorX-x};
  }
  function visibleFacilities(layout,high,pixels,width,reverse=false){
    const visible=[];
    for(const f of layout){
      const anchor=reverse?width-(high-f.kp)*pixels:(high-f.kp)*pixels;
      if(anchor>=0&&anchor<=width)visible.push({...f,anchor});
    }
    for(const lane of [0,1]){
      const rows=visible.filter(f=>f.lane===lane).sort((a,b)=>a.anchor-b.anchor);
      let edge=3;
      for(const f of rows){f.x=Math.max(edge,Math.min(width-f.width-3,f.anchor+f.offset));edge=f.x+f.width+7;}
      edge=width-3;
      for(let i=rows.length-1;i>=0;i--){const f=rows[i];f.x=Math.min(f.x,edge-f.width);edge=f.x-7;}
    }
    return visible;
  }
  const facilityLaneY=(f,single)=>single||f.lane===1?4:34;
  function edgeFacilities(layout,visible,high,pixels,width,reverse=false){
    const edges=[null,null],distances=[Infinity,Infinity],single=visible.every(f=>f.lane===visible[0].lane);
    for(const f of layout){
      const x=reverse?width-(high-f.kp)*pixels:(high-f.kp)*pixels;
      const side=x<-.001?0:x>width+.001?1:-1;if(side<0)continue;
      const distance=side?x-width:-x;
      if(distance<distances[side]){edges[side]=f;distances[side]=distance;}
    }
    for(const side of [0,1]){
      if(!edges[side])continue;
      const entry=edges[side]={...edges[side],distance:distances[side]};
      entry.width+=18;entry.x=side?width-entry.width-3:3;
      if(entry.x<3||entry.x+entry.width>width-3||visible.some(f=>facilityLaneY(f,single)===4&&
        entry.x<f.x+f.width+6&&entry.x+entry.width+6>f.x))edges[side]=null;
    }
    if(edges[0]&&edges[1]&&edges[0].x+edges[0].width+6>edges[1].x)edges[edges[0].distance<=edges[1].distance?1:0]=null;
    return edges;
  }
  const api={nearestMark,round,layoutFacilities,visibleFacilities,edgeFacilities,selectionPosition,viewFor};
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
  panel.innerHTML='<div class="kr-plot"><svg class="kr-scale" aria-hidden="true"></svg><input class="kr-range" type="range" step="0.1" aria-label="周辺のKPを選択" aria-describedby="kpRulerHelp"><div class="kr-selection" aria-hidden="true"><span class="kr-halo"></span><span class="kr-handle"></span><span class="kr-neck"></span><div class="kr-readout"><span class="kr-road"></span><span class="kr-value"><output>—</output><small>KP</small></span></div></div><span class="kr-flare"></span><span class="kr-empty">KPを選ぶと周辺の目盛りを表示します</span></div><span id="kpRulerHelp" class="kr-sr-only">赤い操作バーと下のKP表示は現在の選択を表します。目盛りを左右にスライド、またはタップして選択します。右が小さいKP、左が大きいKPです。左右の矢印キーは0.1KP、Shiftと矢印キーは0.5KP移動します。短い道路は全区間を表示し、操作バーを動かして選択します。</span><span class="kr-status kr-sr-only" role="status" aria-live="polite"></span>';
  traffic.before(panel);
  const plot=panel.querySelector('.kr-plot'),svg=panel.querySelector('.kr-scale'),range=panel.querySelector('.kr-range');
  const roadName=panel.querySelector('.kr-road'),output=panel.querySelector('output'),readout=panel.querySelector('.kr-readout');
  const help=panel.querySelector('#kpRulerHelp'),status=panel.querySelector('.kr-status');
  let selectedBase=null,active=null,center=0,width=0,span=5,view=null,chosenSpan=null;
  const controls=doc.createElement('div');controls.className='kr-controls';
  controls.innerHTML='<span class="kr-full-extent" hidden>全区間</span><label class="kr-span-label"><span class="kr-span-caption">スライダー倍率</span><select class="kr-span" aria-label="スライダー倍率"><option value="7">前後7km</option><option value="5">前後5km</option><option value="3">前後3km</option></select></label>';
  plot.prepend(controls);
  const spanSelect=controls.querySelector('select'),fullExtent=controls.querySelector('.kr-full-extent'),seven=spanSelect.querySelector('option[value="7"]');
  const directionWash=doc.createElement('div');directionWash.className='kr-motion-field';directionWash.setAttribute('aria-hidden','true');
  directionWash.innerHTML='<div class="kr-motion-origin"><div class="kr-motion-stream"><i></i>'+[0,1,2].map(()=>'<svg viewBox="0 0 18 24" aria-hidden="true"><path d="m5 4 8 8-8 8" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>').join('')+'</div></div>';plot.appendChild(directionWash);
  let drag=null,frame=0,motion=0,animationTarget=null,ownSelection=false,inView=true,disposed=false;
  let renderKey='',movingGroup=null,axisLayer=null,numericLabels=[],facilityNodes=[],track=null,lastValue='';
  let measurePlot=true,narrow=false,scaleAnchor=0,drawnHigh=null;
  let compactDock=false,axisShift=44;
  let wheelTimer=0,pulseTimer=0,directionTimer=0,effects=[];
  const showPinSections=root.KPMAPUiLayout?.pinSections!==false;
  let pinPlan=null,pinTrack=null,pinGeometryKey='',pinDrawKey='',pinSheen=null;
  const pinLeaders=make('svg',{class:'kr-pin-leaders','aria-hidden':'true'}),pinLabels=doc.createElement('div'),pinButtons=new Map(),pinSegments=new Map(),pinDots=new Map(),pinLinks=new Map(),pinStyles=new WeakMap();
  const edgeLayer=make('g',{'aria-hidden':'true',class:'kr-facility-edges'});
  const edgeNodes=['left','right'].map(side=>{
    const node=make('g',{'visibility':'hidden','data-side':side}),title=make('title'),rect=make('rect',{height:28,rx:6,class:'kr-facility-edge-bg'}),text=make('text',{y:20,'text-anchor':'middle',class:'kr-facility-edge-text'});
    node.append(title,rect,text);edgeLayer.append(node);return {node,title,rect,text};
  });
  function facilityTone(f){
    const name=f.name.normalize('NFKC').toUpperCase();
    return name.includes('SA')?'sa':name.includes('PA')?'pa':f.type.toLowerCase();
  }
  function drawEdges(facilities){
    const edges=edgeFacilities(active.facilityLayout,facilities,view.high,view.pixels,width,reversed());
    for(const [i,{node,title,rect,text}] of edgeNodes.entries()){
      const f=edges[i];pinAttr(node,'visibility',f?'visible':'hidden');if(!f)continue;
      pinAttr(node,'class','kr-facility-edge kr-facility-'+facilityTone(f));
      pinAttr(node,'transform','translate('+f.x.toFixed(2)+' 4)');
      pinAttr(rect,'width',f.width);pinAttr(text,'x',f.width/2);
      pinText(text,i?f.name+' →':'← '+f.name);pinText(title,f.name+' '+f.kp.toFixed(1)+' KP');
    }
  }
  const pinAttr=(node,key,value)=>{value=String(value);if(node.getAttribute(key)!==value)node.setAttribute(key,value);};
  const pinText=(node,value)=>{if(node.textContent!==value)node.textContent=value;};
  const pinStyle=(node,key,value)=>{let values=pinStyles.get(node);if(!values){values=new Map();pinStyles.set(node,values);}if(values.get(key)!==value){node.style.setProperty(key,value);values.set(key,value);}};
  const prunePins=(nodes,wanted)=>{for(const[key,node]of nodes)if(!wanted.has(key)){node.remove();nodes.delete(key);}};
  pinLabels.className='kr-pin-labels';plot.append(pinLeaders,pinLabels);
  const reduce=root.matchMedia?.('(prefers-reduced-motion: reduce)');
  const canAnimate=()=>!reduce?.matches&&!doc.hidden&&inView;
  function clearDirection(){clearTimeout(directionTimer);directionTimer=0;delete panel.dataset.navigation;}
  function showDirection(from,to,screenDelta){
    if(doc.hidden||!inView||Math.abs(to-from)<.000001)return;
    const delta=Number.isFinite(screenDelta)?screenDelta:(from-to)*axis();
    if(!delta)return;
    const direction=delta>0?'right':'left';
    if(panel.dataset.navigation!==direction)panel.dataset.navigation=direction;
    clearTimeout(directionTimer);directionTimer=root.setTimeout(clearDirection,450);
  }
  // Keep attribution on the map, sharing its bottom row with the scale.
  const mapElement=map.getContainer(),credit=map.attributionControl?.getContainer();
  let embedded=false,dockHeight=0;
  L.DomEvent.disableClickPropagation(panel);L.DomEvent.disableScrollPropagation(panel);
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
  const pinReference=()=>{
    if(!pinPlan?.points?.length||pinPlan.roadKey!==r.value)return null;
    const point=pinPlan.points.find(p=>p.key==='start')||pinPlan.points[0];
    return {key:pinPlan.roadKey,kp:point.kp};
  };
  const basis=()=>selectedBase||pinReference();
  const reversed=()=>active?.key==='hiroshima_iwakuni';
  const axis=()=>reversed()?-1:1;
  const position=(kp,high=view.high)=>reversed()?width-(high-kp)*view.pixels:(high-kp)*view.pixels;
  const pointerKp=(x,high,pixels,screenWidth)=>high-(reversed()?screenWidth-x:x)/pixels;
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
  // Keep a few extra kilometres on both sides so reversing near an integer
  // or crossing it during a drag does not replace the SVG and all PIN nodes.
  const scaleBuffer=3;
  function rebuild(anchor){
    scaleAnchor=anchor;
    const pixels=view.pixels,left=anchor-span,group=make('g'),paths=['','','',''];
    numericLabels=[];
    const lo=Math.max(Math.ceil(active.min*10-1e-7),Math.floor((left-scaleBuffer)*10));
    const hi=Math.min(Math.floor(active.max*10+1e-7),Math.ceil((anchor+span+scaleBuffer)*10));
    for(let i=lo;i<=hi;i++){
      if(!active.ticks.has(i))continue;
      const x=position(i/10,anchor+span),whole=i%10===0,half=i%5===0,kind=whole?3:half?2:i%2===0?1:0;
      paths[kind]+='M'+x.toFixed(2)+' 103v'+[4,7,11,15][kind];
      if(whole){
        const kp=i/10,emphasis=kp%10===0?'ten':kp%5===0?'five':'unit',fontSize=emphasis==='ten'?20:emphasis==='five'?17:14;
        const text=String(kp),node=make('text',{x,y:84,'text-anchor':'middle',class:'kr-number kr-number-'+emphasis},text);
        numericLabels.push({node,x,halfWidth:((text.match(/[0-9]/g)||[]).length*fontSize*.62+(text.includes('.')?fontSize*.31:0))/2,visible:null});
        group.appendChild(node);
      }
    }
    paths.forEach((d,i)=>{if(d)group.insertBefore(make('path',{d,fill:'none',class:'kr-tick kr-tick-'+i}),group.firstChild);});
    if(active.facilityLayoutScale!==pixels){
      active.facilityLayout=layoutFacilities(facilityRows(active),pixels,reversed());active.facilityLayoutScale=pixels;
    }
    const facilityLayer=make('g');facilityNodes=[];
    for(const f of active.facilityLayout){
      const x=position(f.kp,anchor+span);if(x<-pixels*scaleBuffer-160||x>width+pixels*scaleBuffer+160)continue;
      const tone=facilityTone(f);
      const label=make('g',{'aria-hidden':'true',class:'kr-facility kr-facility-'+tone,'data-type':f.type});
      label.appendChild(make('title',{},f.name+' '+f.kp.toFixed(1)+' KP'));
      label.appendChild(make('rect',{x:0,y:0,width:f.width,height:28,rx:6,class:'kr-facility-bg'}));
      label.appendChild(make('text',{x:f.width/2,y:20,'text-anchor':'middle',class:'kr-facility-text'},f.name));
      facilityLayer.appendChild(label);facilityNodes.push({facility:f,node:label});
    }
    axisLayer=make('g',{'transform':'translate(0 '+axisShift+')'});
    track=make('line',{y1:96,y2:96,class:'kr-track'});axisLayer.appendChild(track);
    pinSheen?.pause();pinTrack=make('g',{class:'kr-pin-sections'});pinSegments.clear();pinDots.clear();pinDrawKey='';axisLayer.appendChild(pinTrack);
    axisLayer.append(group);movingGroup=group;svg.replaceChildren(axisLayer,facilityLayer,edgeLayer);
  }
  function drawPinPlan(){
    if(!pinPlan?.points.length&&!pinPlan?.segments.length&&!pinButtons.size&&!pinSegments.size&&!pinDots.size)return;
    const drawKey=[pinGeometryKey,pinPlan?.active,active?.key,width,narrow,view?.high,view?.pixels].join('|');
    if(drawKey===pinDrawKey)return;pinDrawKey=drawKey;
    const visible=active&&view&&pinPlan?.roadKey===active.key;
    const labelWidth=Math.max(22,Math.min(narrow?58:65,Math.floor((width-40)/5))),labelHeight=33,laneHeight=36,bandTop=65;
    const points=visible?pinPlan.points.map(p=>({...p,width:labelWidth,x:position(p.kp)})):[];
    const core=root.KPMAPPinPlanCore;
    const labels=core?(view?.fitted?core.packLabels(points.filter(p=>p.x>=0&&p.x<=width),width,laneHeight,1).labels:core.movingLabels(points)):[];
    const show=labels.some(p=>p.x>=0&&p.x<=width||p.left<width&&p.left+p.width>0)||showPinSections&&visible&&pinPlan.segments.some(s=>Math.max(s.from,s.to)>=view.high-width/view.pixels&&Math.min(s.from,s.to)<=view.high);
    if(panel.classList.contains('has-pin-plan')!==!!show)panel.classList.toggle('has-pin-plan',!!show);
    const wantedSegments=new Set();
    if(showPinSections&&visible&&pinTrack)for(const s of pinPlan.segments){
      const a=Math.max(0,Math.min(width,position(s.from))),b=Math.max(0,Math.min(width,position(s.to)));
      if(Math.abs(a-b)<.001)continue;
      wantedSegments.add(s.type);let line=pinSegments.get(s.type);
      if(!line){
        line=make('line',{y1:96,y2:96,'stroke-width':8,'data-phase':s.type});
        // A section returning from offscreen must stay under retained PIN dots.
        pinTrack.insertBefore(line,pinTrack.querySelector('.kp-regulation-sheen,circle'));
        pinSegments.set(s.type,line);
      }
      pinAttr(line,'x1',a);pinAttr(line,'x2',b);pinAttr(line,'stroke',s.color);
    }
    prunePins(pinSegments,wantedSegments);
    if(showPinSections&&visible&&pinTrack&&pinSegments.size&&core?.sectionSheen){
      pinSheen??=core.sectionSheen(root);
      const guides=pinPlan.segments.map(s=>({node:pinSegments.get(s.type),x1:position(s.from),x2:position(s.to),y:96}));
      pinSheen.show(pinTrack,guides,pinPlan.roadColor,pinTrack.querySelector('circle'));
    }else pinSheen?.pause();
    const wanted=new Set();
    for(const p of labels){
      wanted.add(p.key);let button=pinButtons.get(p.key);
      if(!button){button=doc.createElement('button');button.type='button';button.className='kr-pin-label';button.dataset.pinPoint=p.key;button.innerHTML=root.KPMAPPinPointVisual(p.key)+'<small></small>';button.onclick=()=>root.dispatchEvent(new CustomEvent('kpmap-pin-point-selected',{detail:{roadKey:pinPlan.roadKey,key:p.key}}));pinLabels.appendChild(button);pinButtons.set(p.key,button);}
      const color=root.KPMAPPinPointBackground?.(p.key)||p.color;
      const onTrack=p.x>=0&&p.x<=width,showLabel=p.left<width&&p.left+p.width>0;
      if(button.hidden===showLabel)button.hidden=!showLabel;
      const top=bandTop+p.lane*laneHeight,x=(p.left+p.width/2).toFixed(2),anchor=p.x.toFixed(2);pinStyle(button,'left',x+'px');pinStyle(button,'top',top+'px');pinStyle(button,'width',p.width+'px');pinStyle(button,'--pin-color',color);
      pinText(button.lastElementChild,root.KPMAPPinPlanCore.format(p.kp)+' KP');pinAttr(button,'aria-label',p.label+' '+p.kp+' KP');pinAttr(button,'data-pin-name',p.label);pinAttr(button,'aria-pressed',pinPlan.active===p.key);
      let link=pinLinks.get(p.key);if(!link){link=make('path',{class:'kr-pin-link','data-annotation':p.key,fill:'none','stroke-width':1.5});pinLeaders.appendChild(link);pinLinks.set(p.key,link);}pinAttr(link,'d','M'+x+' '+(top+labelHeight)+'L'+anchor+' '+(axisShift+96));pinAttr(link,'stroke',color);pinAttr(link,'visibility',showLabel&&onTrack?'visible':'hidden');
      let dot=pinDots.get(p.key);if(!dot&&pinTrack){dot=make('circle',{'data-annotation':p.key,cy:96,r:5,stroke:'#21394b','stroke-width':1.3});pinTrack.appendChild(dot);pinDots.set(p.key,dot);}if(dot){pinAttr(dot,'cx',anchor);pinAttr(dot,'fill',color);pinAttr(dot,'visibility',onTrack?'visible':'hidden');}
    }
    prunePins(pinButtons,wanted);prunePins(pinLinks,wanted);prunePins(pinDots,wanted);
  }
  function updateAxisSpace(key){
    // Leave the annotation band in place throughout a PIN drag, even if
    // its points are momentarily outside the window.
    const planOnRoad=key&&pinPlan?.roadKey===key&&(pinPlan.points.length||pinPlan.segments.length);
    const next=compactDock&&!planOnRoad?0:44;
    if(axisShift!==next){axisShift=next;syncAxis();}
  }
  function syncAxis(){
    const shift=axisShift;
    pinStyle(panel,'--kr-axis-shift',shift+'px');
    pinAttr(svg,'viewBox','0 0 '+width+' '+(122+shift));
    pinAttr(pinLeaders,'viewBox','0 0 '+width+' '+(122+shift));
    if(axisLayer)pinAttr(axisLayer,'transform','translate(0 '+shift+')');
  }
  function drawScale(){
    const key=active.key+':'+width+':'+span;
    if(key!==renderKey||Math.abs(view.viewCenter-scaleAnchor)>scaleBuffer){
      rebuild(view.fitted?view.viewCenter:Math.round(center));
      renderKey=key;
      syncAxis();
    }else if(drawnHigh===view.high)return; // A fitted road only moves the handle.
    drawnHigh=view.high;
    const pixels=view.pixels,shift=(view.viewCenter-scaleAnchor)*pixels*axis();
    pinAttr(movingGroup,'transform','translate('+shift.toFixed(3)+' 0)');
    for(const label of numericLabels){
      const x=label.x+shift,visible=x>label.halfWidth+3&&x<width-label.halfWidth-3;
      if(visible!==label.visible){label.node.style.visibility=visible?'visible':'hidden';label.visible=visible;}
    }
    const start=position(active.min),end=position(active.max);
    pinAttr(track,'x1',Math.max(0,Math.min(start,end)));pinAttr(track,'x2',Math.min(width,Math.max(start,end)));
    const facilities=visibleFacilities(active.facilityLayout,view.high,pixels,width,reversed());
    const oneLane=facilities.every(f=>f.lane===facilities[0].lane);
    const positions=new Map(facilities.map(f=>[f.name+':'+f.kp,f]));
    for(const entry of facilityNodes){
      const f=positions.get(entry.facility.name+':'+entry.facility.kp);
      pinStyle(entry.node,'visibility',f?'visible':'hidden');
      if(f)pinAttr(entry.node,'transform','translate('+f.x.toFixed(2)+' '+facilityLaneY(f,oneLane)+')');
    }
    drawEdges(facilities);
  }
  function draw(){
    if(disposed)return;
    // Zoom scales the phone plot visually. Read its layout width only when
    // invalidated, before writing any SVG or control changes for this frame.
    if(measurePlot){
      width=plot.clientWidth||map.getSize().x;
      narrow=root.matchMedia?.('(max-width:700px)').matches??(mapElement.clientWidth<=700);
      measurePlot=false;
    }
    span=chosenSpan??5;
    if(spanSelect.value!==String(span))spanSelect.value=String(span);
    // The empty state only needs the name and colour. Build the tick index
    // lazily when a selection or a PIN actually requires this route.
    const ref=basis(),data=ref&&record(ref.key),waiting=!data,route=data?.route||D[r.value];
    updateAxisSpace(data?.key);
    panel.classList.toggle('is-unavailable',waiting);
    if(range.disabled!==waiting)range.disabled=waiting;
    pinStyle(panel,'--kr-road',route?.color||'#2385ff');
    pinText(roadName,route?.name||'');
    if(waiting){
      active=null;view=null;pinText(output,'—');lastValue='';if(svg.firstChild)svg.replaceChildren();renderKey='';
      if(!fullExtent.hidden)fullExtent.hidden=true;
      panel.classList.remove('is-fitted','kr-controls-left');axisLayer=null;syncAxis();drawPinPlan();
      return;
    }
    active=data;center=clamp(center);
    view=viewFor(active,center,width,chosenSpan);span=view.span;
    if(fullExtent.hidden!==!view.fitted)fullExtent.hidden=!view.fitted;
    panel.classList.toggle('is-fitted',view.fitted);
    const selection=selectionPosition(view.cursorX,width);
    // In a side-by-side dock the plot can be much narrower than the map.
    // Include the caption, the fitted-road label and the edge inset before
    // choosing the free side. Compact the controls only if neither side fits.
    const half=Math.min(94,(width-16)/2),reserve=narrow?(view.fitted?120:76):(view.fitted?232:192);
    const left=selection.x+half>width-reserve&&selection.x>width/2;
    const room=(left?selection.x:width-selection.x)-half;
    panel.classList.toggle('kr-controls-left',left);
    panel.classList.toggle('kr-short-controls',room<reserve);
    panel.classList.toggle('kr-split-controls',view.fitted&&room<130);
    pinStyle(panel,'--kr-selection-x',selection.x.toFixed(2)+'px');
    pinStyle(panel,'--kr-tip-offset',selection.offset.toFixed(2)+'px');
    drawScale();
    if(panel.dataset.road!==active.key){
      panel.dataset.road=active.key;
      range.style.direction=reversed()?'ltr':'rtl';
      help.textContent=(reversed()?'左が小さいKP、右が大きいKPです。':'右が小さいKP、左が大きいKPです。')+'左右キーで0.1KP、Shiftと左右キーで0.5KP移動します。';
      range.min=String(active.min);range.max=String(active.max);
      lastValue='';
    }
    const value=round(center).toFixed(1);
    if(value!==lastValue){
      output.textContent=value;range.setAttribute('aria-valuetext',active.route.name+' '+value+' KP');
      panel.dataset.selectedKp=value;lastValue=value;
    }
    if(range.value!==value)range.value=value;
    pinAttr(panel,'data-base-kp',ref.kp);pinAttr(panel,'data-span',span);
    drawPinPlan();
  }
  function schedule(){if(!frame&&!disposed)frame=root.requestAnimationFrame(()=>{frame=0;draw();});}
  function resizePlot(){measurePlot=true;schedule();}
  let liveTimer=0,slidePan=null,slideEnd=null,keyFollowing=false,keySettle=0,lastRangeKeyAt=-Infinity;
  function clearKeyMotion(){clearTimeout(keySettle);keySettle=0;keyFollowing=false;}
  function clearLiveTimer(){clearTimeout(liveTimer);liveTimer=0;clearKeyMotion();}
  function cancelSlide(){
    if(slidePan&&slideEnd)slidePan.off('end',slideEnd);
    slidePan=null;slideEnd=null;map.stop();
  }
  function retargetSlide(destination,duration){
    const pan=slidePan;if(!pan?._inProgress)return false;
    const pane=map.getPane('mapPane'),position=L.DomUtil.getPosition(pane);
    const offset=map.latLngToContainerPoint(destination).subtract(map.getSize().divideBy(2)).round().multiplyBy(-1);
    const now=+new Date(),t=Math.max(0,Math.min(1,(now-pan._startTime)/(pan._duration*1000)));
    const lo=Math.max(0,t-.001),hi=Math.min(1,t+.001);
    const speed=(pan._easeOut(hi)-pan._easeOut(lo))/Math.max(.000001,hi-lo)/pan._duration;
    const velocity=pan._offset.multiplyBy(speed),length=offset.x*offset.x+offset.y*offset.y;
    const slope=length>.25?Math.max(0,Math.min(2.5,(velocity.x*offset.x+velocity.y*offset.y)*duration/length)):0;
    // Retarget the same native pan without stop()/moveend or a fresh RAF.
    // A monotone Hermite curve preserves forward velocity and ends at rest.
    pan._startPos=position.clone();pan._offset=offset;pan._startTime=now;pan._duration=duration;
    pan._easeOut=t=>(slope-2)*t*t*t+(3-2*slope)*t*t+slope*t;
    return true;
  }
  function slideMap(destination,live=false,slider=false,facility=false){
    const size=map.getSize(),offset=map.latLngToContainerPoint(destination).subtract(size.divideBy(2));
    // Keep extreme jumps tile-friendly; ordinary slider travel can cross up to
    // four viewports without becoming an instantaneous snap on small screens.
    const nearby=size.contains([Math.abs(offset.x),Math.abs(offset.y)]);
    const withinSlider=slider&&Math.abs(offset.x)<=size.x*4&&Math.abs(offset.y)<=size.y*4;
    const animated=canAnimate()&&(facility||nearby||withinSlider),duration=live ? .45 : .95;
    if(animated&&(live||slider)&&retargetSlide(destination,duration))return;
    cancelSlide();
    map.panTo(destination,{animate:animated,duration,easeLinearity:.25});
    const pan=map._panAnim;
    if(animated&&pan?._inProgress){
      const original=pan._easeOut;
      pan._easeOut=t=>t*t*t*(t*(t*6-15)+10);
      pan.once('end',()=>{pan._easeOut=original;});
      slidePan=pan;
      slideEnd=()=>{slidePan=null;slideEnd=null;};pan.once('end',slideEnd);
    }
  }
  function queueLiveCommit(){
    if(liveTimer||doc.hidden||disposed)return;
    liveTimer=root.setTimeout(()=>{liveTimer=0;if(!disposed&&active&&(!drag||!drag.vertical)){if(drag)drag.previewed=true;commit(true);}},120);
  }
  function commit(live=false,slider=true){
    if(!active||!basis())return;
    const mark=nearestMark(active.marks,center);if(!mark)return;
    center=mark[0];selectedBase={key:active.key,kp:mark[0]};draw();
    ownSelection=true;
    try{
      root.dispatchEvent(new CustomEvent('kpmap-browse-map'));
      pickKp(mark[1],mark[2],mark[0],null,active.key);
      slideMap([mark[1],mark[2]],live,slider);
    }finally{ownSelection=false;}
    if(!live){pulse();announce();}
  }
  function finishKeyMove(){
    if(!keyFollowing)return;
    clearKeyMotion();if(!disposed&&readSelection())commit(false,false);
  }
  function keyboardMove(value,repeating=false){
    clearTimeout(keySettle);keySettle=0;
    clearTimeout(liveTimer);liveTimer=0;cancelMotion();
    if(repeating&&!keyFollowing){cancelSlide();keyFollowing=true;}
    if(!repeating)keyFollowing=false;
    const target=active&&nearestMark(active.marks,clamp(value));if(!target)return;
    showDirection(center,target[0]);center=target[0];commit(repeating,false);
    if(repeating)keySettle=root.setTimeout(finishKeyMove,180);
  }
  function settle(value,select){
    center=value;
    if(select)commit();else draw(); // commit draws after snapping to a recorded KP.
  }
  function moveTo(value,{select=false,smooth=true,feedback=false}={}){
    cancelMotion();if(!active)return;
    const target=nearestMark(active.marks,clamp(value));if(!target)return;
    if(feedback)showDirection(center,target[0]);
    if(!smooth||!canAnimate()||Math.abs(center-target[0])<.002){settle(target[0],select);return;}
    const start=center,at=root.performance.now(),duration=select?220:260;
    animationTarget={value:target[0],select};
    const step=now=>{
      const t=Math.min(1,(now-at)/duration),ease=1-Math.pow(1-t,3);
      if(t<1){center=start+(target[0]-start)*ease;draw();motion=root.requestAnimationFrame(step);}
      else{motion=0;animationTarget=null;settle(target[0],select);}
    };
    motion=root.requestAnimationFrame(step);
  }
  function adoptBasis(smooth=true){
    // A pending selection can otherwise finish against the next road's marks.
    const ref=basis();cancelMotion();cancelDrag();
    if(!ref){draw();return;}
    const data=record(ref.key);if(!data){draw();return;}
    const same=active?.key===ref.key;active=data;
    if(!same){center=ref.kp;renderKey='';draw();}
    else moveTo(ref.kp,{smooth});
  }
  function cancelDrag(restore=false){
    if(!drag)return;
    clearDirection();
    const cancelled=drag;drag=null;panel.classList.remove('is-dragging');
    if(range.hasPointerCapture?.(cancelled.id))range.releasePointerCapture(cancelled.id);
    clearLiveTimer();settle(cancelled.start,restore&&cancelled.previewed);if(!restore||!cancelled.previewed)cancelSlide();
  }
  // Only the hanging readout extends the hit area below the ruler. Keep the
  // transparent native input inside the frame so traffic controls stay usable.
  plot.addEventListener('pointerdown',event=>{
    if(event.target!==range&&!event.target.closest?.('.kr-readout'))return;
    if(range.disabled||event.button!==0)return;
    if(drag){event.preventDefault();return;}
    cancelMotion();clearLiveTimer();cancelSlide();clearTimeout(wheelTimer);stopEffects();clearDirection();
    range.focus({preventScroll:true});range.setPointerCapture?.(event.pointerId);
    const box=readout.getBoundingClientRect(),fromReadout=event.clientX>=box.left&&event.clientX<=box.right&&event.clientY>=box.top&&event.clientY<=box.bottom;
    // The phone plot is visually scaled, while its SVG positions and
    // pixels-per-KP still use the unscaled layout width.
    const plotBox=plot.getBoundingClientRect(),scaleX=plotBox.width>0&&width>0?plotBox.width/width:1;
    drag={fromReadout,id:event.pointerId,x:event.clientX,lastX:event.clientX,y:event.clientY,start:center,screenWidth:width*scaleX,left:plotBox.left,pixels:view.pixels*scaleX,high:view.high,fitted:view.fitted,distance:0,vertical:false};
    event.preventDefault();
  });
  plot.addEventListener('pointermove',event=>{
    if(!drag||event.pointerId!==drag.id)return;
    const dx=event.clientX-drag.x,dy=event.clientY-drag.y,screenDelta=event.clientX-drag.lastX;drag.lastX=event.clientX;
    if(Math.abs(dy)>Math.abs(dx)+8&&Math.abs(dx)<8){drag.vertical=true;return;}
    if(drag.vertical)return;
    drag.distance=Math.max(drag.distance,Math.abs(dx));
    if(drag.distance>3){
      if(!drag.started){panel.classList.add('is-dragging');drag.started=true;}
      const previous=center;
      center=clamp(drag.fitted?(drag.fromReadout?drag.start-dx/drag.pixels*axis():pointerKp(event.clientX-drag.left,drag.high,drag.pixels,drag.screenWidth)):drag.start+dx/drag.pixels*axis());
      showDirection(previous,center,screenDelta);schedule();queueLiveCommit();
    }
  });
  plot.addEventListener('pointerup',event=>{
    if(!drag||event.pointerId!==drag.id)return;
    clearLiveTimer();const done=drag;drag=null;panel.classList.remove('is-dragging');
    if(range.hasPointerCapture?.(event.pointerId))range.releasePointerCapture(event.pointerId);
    if(done.vertical){settle(done.start,done.previewed);return;}
    const target=done.distance<4?(done.fromReadout?done.start:pointerKp(event.clientX-done.left,done.high,done.pixels,done.screenWidth)):center;
    moveTo(target,{select:true,feedback:done.distance<4});event.preventDefault();
  });
  function cancelPointer(event){if(drag&&event.pointerId===drag.id)cancelDrag(true);}
  plot.addEventListener('pointercancel',cancelPointer);
  plot.addEventListener('lostpointercapture',cancelPointer);
  range.addEventListener('keydown',event=>{
    if(!active)return;
    const step=event.shiftKey ? .5 : .1,delta={ArrowRight:-step*axis(),ArrowUp:step,ArrowLeft:step*axis(),ArrowDown:-step,PageUp:1,PageDown:-1};
    if(event.key in delta){event.preventDefault();const now=root.performance.now(),repeating=event.repeat||now-lastRangeKeyAt<180;lastRangeKeyAt=now;keyboardMove(center+delta[event.key],repeating);}
    else if(event.key==='Home'){event.preventDefault();moveTo(active.min,{select:true,feedback:true});}
    else if(event.key==='End'){event.preventDefault();moveTo(active.max,{select:true,feedback:true});}
  });
  range.addEventListener('keyup',finishKeyMove);
  // Native accessibility actions can adjust the range without pointer events.
  range.addEventListener('input',()=>{if(!drag)moveTo(Number(range.value),{select:true,smooth:false,feedback:true});});
  range.addEventListener('wheel',event=>{
    if(!active||drag||Math.abs(event.deltaX)<Math.abs(event.deltaY)&&!event.shiftKey)return;
    const amount=event.deltaX||event.deltaY;if(!amount)return;
    event.preventDefault();cancelMotion();const previous=center;center=clamp(center-amount/view.pixels*axis());showDirection(previous,center,view.fitted?amount:-amount);schedule();queueLiveCommit();
    clearTimeout(wheelTimer);wheelTimer=root.setTimeout(()=>{clearLiveTimer();moveTo(center,{select:true});},180);
  },{passive:false});
  spanSelect.addEventListener('change',()=>{
    const value=Number(spanSelect.value);if(![3,5,7].includes(value))return;
    cancelDrag();cancelMotion();clearLiveTimer();stopEffects();clearDirection();clearTimeout(wheelTimer);chosenSpan=value;
    const ref=basis();if(ref)center=ref.kp;
    renderKey='';draw();status.textContent='スライダー倍率を前後'+value+'kmに変更しました';
  });
  function selectionChanged(){
    if(ownSelection)return;
    clearDirection();clearLiveTimer();clearTimeout(wheelTimer);cancelSlide();
    selectedBase=readSelection();
    adoptBasis();
  }
  map.on('dragstart zoomstart',()=>{clearLiveTimer();clearTimeout(wheelTimer);if(slidePan)cancelSlide();});
  root.addEventListener('kpmap-kp-selected',selectionChanged);
  q.addEventListener('input',selectionChanged);
  r.addEventListener('change',selectionChanged);
  doc.getElementById('legend')?.addEventListener('click',event=>{if(event.target.closest('.chip'))selectionChanged();});
  doc.addEventListener('visibilitychange',()=>{
    if(doc.hidden){clearLiveTimer();cancelDrag(true);cancelSlide();clearDirection();const target=animationTarget;cancelMotion();stopEffects();clearTimeout(wheelTimer);if(target)settle(target.value,target.select);}
    else schedule();
  });
  const observer=root.ResizeObserver?new root.ResizeObserver(resizePlot):null;
  observer?.observe(plot);
  root.addEventListener('resize',resizePlot);
  map.on('resize',resizePlot);
  let viewportFrame=0,blurTimer=0,lastMapHeight='',dockLeft=0;
  const nearestPanel=mapElement.querySelector('.location-panel');
  function syncSpanOptions(compact){
    if(compact){
      if(seven.parentElement)seven.remove();
      if(chosenSpan===7){chosenSpan=5;schedule();}
      if(!['3','5'].includes(spanSelect.value))spanSelect.value='5';
    }else if(!seven.parentElement)spanSelect.prepend(seven);
  }
  function syncCompactNearest(compact){
    if(!nearestPanel)return;
    if(embedded&&compact){
      if(nearestPanel.parentElement!==controls)controls.prepend(nearestPanel);
    }else if(nearestPanel.parentElement!==mapElement){
      mapElement.appendChild(nearestPanel);
    }
  }
  function measureDock(){
    const mapWidth=mapElement.clientWidth;
    // Match mobile-density.css. The map's content width excludes its borders.
    const compact=root.matchMedia?.('(max-width:700px), (pointer:coarse) and (max-width:1024px) and (max-height:500px)').matches??(mapWidth<=700);
    compactDock=embedded&&compact;
    updateAxisSpace(active?.key);
    syncSpanOptions(compact);
    syncCompactNearest(compact);
    const next=embedded?Math.ceil(panel.getBoundingClientRect().height):0;
    // In landscape the phone can be wide enough for the desktop gutter, but
    // measuring a child to position its own dock would trigger a resize loop.
    const nearest=embedded&&!compact&&nearestPanel?.getBoundingClientRect();
    const left=nearest?.width>0?Math.ceil(nearest.right-mapElement.getBoundingClientRect().left-mapElement.clientLeft)+12:0;
    const side=left>0&&mapWidth>=Math.max(720,left+376);
    if(next!==dockHeight){dockHeight=next;mapElement.style.setProperty('--kpmap-slider-dock-height',next+'px');}
    if(side!==mapElement.classList.contains('kpmap-slider-beside')){mapElement.classList.toggle('kpmap-slider-beside',side);resizePlot();}
    if(side&&left!==dockLeft){dockLeft=left;mapElement.style.setProperty('--kpmap-slider-dock-left',left+'px');resizePlot();}
    return compact;
  }
  function setEmbedded(value){
    value=!!value;
    if(value===embedded&&panel.parentElement===(value?mapElement:traffic.parentElement)){measureDock();return;}
    embedded=value;mapElement.classList.toggle('kpmap-slider-inside',embedded);
    if(embedded)mapElement.appendChild(panel);else traffic.before(panel);
    lastMapHeight='';measureDock();resizePlot();fitViewportSoon();
  }
  function fitViewport(force=false){
    if(force===true&&viewportFrame)root.cancelAnimationFrame(viewportFrame);
    viewportFrame=0;
    if(disposed||doc.hidden)return;
    const compactViewport=measureDock();
    if(mapElement.classList.contains('map-fullscreen')||doc.fullscreenElement===mapElement)return;
    if(doc.body.classList.contains('kp-pin-modal-open'))return;
    const visibleHeight=root.visualViewport?.height||root.innerHeight,keyboardViewport=visibleHeight<root.innerHeight-100;
    if(force!==true&&(doc.activeElement?.matches('input,textarea')||keyboardViewport))return;
    const mapBox=mapElement.getBoundingClientRect(),rulerBox=panel.getBoundingClientRect();
    if(!mapBox.height||!rulerBox.height)return;
    const viewportHeight=force===true&&keyboardViewport?root.innerHeight:visibleHeight;
    const mapTop=mapBox.top+(root.scrollY||0),gap=parseFloat(root.getComputedStyle(panel).marginTop)||0;
    const messageHeight=doc.getElementById('msg')?.getBoundingClientRect().height||0;
    // Preserve a usable map on unusually short windows; ordinary phone and PC
    // layouts fit the frame above the fold, including any visible PIN rows.
    // On phones the ruler is an overlay dock. Its compact layout should not
    // force a desktop-sized reserve and squeeze the map out of view.
    const minimum=embedded
      ? Math.max(compactViewport?240:320, rulerBox.height+(compactViewport?84:160))
      : 160;
    const height=Math.max(minimum,Math.floor(viewportHeight-mapTop-(embedded?0:rulerBox.height)-messageHeight-gap-16))+'px';
    if(height===lastMapHeight)return;lastMapHeight=height;
    mapElement.style.setProperty('--kpmap-overview-map-height',height);
    map.invalidateSize({animate:false,pan:true});
  }
  function fitViewportSoon(){if(!viewportFrame&&!disposed)viewportFrame=root.requestAnimationFrame(fitViewport);}
  const layoutObserver=root.ResizeObserver?new root.ResizeObserver(fitViewportSoon):null;
  if(layoutObserver)for(const node of [panel,nearestPanel,...doc.querySelectorAll('.kpmap-brand-header,.top,.mapactions')].filter(Boolean))layoutObserver.observe(node);
  const afterEditing=()=>{clearTimeout(blurTimer);blurTimer=root.setTimeout(fitViewportSoon,200);};
  root.addEventListener('resize',fitViewportSoon);root.visualViewport?.addEventListener('resize',fitViewportSoon);
  map.on('resize',fitViewportSoon);
  doc.addEventListener('fullscreenchange',fitViewportSoon);doc.addEventListener('focusout',afterEditing);
  doc.fonts?.ready.then(()=>{pinDrawKey='';schedule();fitViewportSoon();});fitViewportSoon();
  const visibility=root.IntersectionObserver?new root.IntersectionObserver(entries=>{
    inView=entries[0]?.isIntersecting!==false;
    if(!inView)clearDirection();
    if(!inView&&motion){const target=animationTarget;cancelMotion();if(target)settle(target.value,target.select);}
  }):null;
  visibility?.observe(panel);
  map.on('unload',()=>{disposed=true;clearLiveTimer();cancelSlide();cancelMotion();stopEffects();clearDirection();clearTimeout(wheelTimer);clearTimeout(blurTimer);if(frame)root.cancelAnimationFrame(frame);if(viewportFrame)root.cancelAnimationFrame(viewportFrame);observer?.disconnect();visibility?.disconnect();creditObserver?.disconnect();layoutObserver?.disconnect();map.off('resize',resizePlot);root.removeEventListener('resize',resizePlot);map.off('resize',fitViewportSoon);root.removeEventListener('resize',fitViewportSoon);root.visualViewport?.removeEventListener('resize',fitViewportSoon);doc.removeEventListener('fullscreenchange',fitViewportSoon);doc.removeEventListener('focusout',afterEditing);});
  selectedBase=readSelection();
  if(selectedBase){active=record(selectedBase.key);center=selectedBase.kp;}
  api.getState=()=>({mode:'selected',roadKey:active?.key||null,kp:active?round(center):null,baseKp:basis()?.kp??null,span,requestedSpan:chosenSpan??5,fitted:!!view?.fitted,available:!!active,dragging:!!drag,embedded});
  api.fitViewport=()=>fitViewport(true);
  api.setEmbedded=setEmbedded;
  api.moveSelected=(direction,repeating=false)=>{const ref=readSelection();if(!ref)return false;active=record(ref.key);center=ref.kp;keyboardMove(center-direction*.1*axis(),repeating);return true;};
  api.finishKeyMove=finishKeyMove;
  api.slideToFacility=point=>{clearLiveTimer();slideMap(point,false,false,true);};
  api.setPlan=plan=>{
    const key=JSON.stringify(plan?[plan.roadKey,plan.roadColor,plan.points.map(p=>[p.key,p.kp,p.color]),plan.segments.map(s=>[s.type,s.from,s.to,s.color])]:null);
    const same=key===pinGeometryKey,activeChanged=plan?.active!==pinPlan?.active;
    pinPlan=plan;pinGeometryKey=key;
    if(same){if(activeChanged)drawPinPlan();return;}
    const ref=pinReference();
    if(!selectedBase&&ref&&!drag){const data=record(ref.key);if(data){active=data;center=nearestMark(data.marks,ref.kp)[0];}}
    draw();fitViewportSoon();
  };
  root.KPMAPKpRuler=api;
  draw();
  setEmbedded(root.KPMAPUiLayout?.sliderInMap===true);
})(typeof window!=='undefined'?window:globalThis);
