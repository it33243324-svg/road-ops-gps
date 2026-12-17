(function(root){
  'use strict';
  const names={phone:'非常電話',stand:'立標開始',start:'テーパー開始',finish:'テーパー終了',end:'エンド'};
  const keys=Object.keys(names),round=n=>Math.round(n*1000)/1000;
  const number=value=>value===null||value===undefined||String(value).trim()===''?null:Number.isFinite(Number(value))?round(Number(value)):null;
  const format=n=>Number.isFinite(n)?String(round(n)):'';
  // Store only entered values. Coordinates, direction and calculated values
  // are rebuilt from the current road data when the plan is restored.
  function savedPlan(value,roads){
    if(!value||value.version!==1||!roads.includes(value.roadKey)||!value.values)return null;
    const values={};
    for(const key of ['phone','stand','start','end','distance']){
      const n=value.values[key];
      if(n!==null&&(typeof n!=='number'||!Number.isFinite(n)))return null;
      values[key]=n===null?null:round(n);
      if(n!==null&&!Number.isFinite(values[key]))return null;
    }
    if(typeof value.values.custom!=='boolean')return null;
    values.custom=value.values.custom;
    return {version:1,roadKey:value.roadKey,values};
  }
  function calculate(input,roadKey){
    const values={};for(const key of ['phone','stand','start','end','distance'])values[key]=number(input[key]);
    let direction=0;
    for(const[a,b]of [['start','end'],['stand','start']]){
      if(Number.isFinite(values[a])&&Number.isFinite(values[b])&&values[a]!==values[b]){direction=Math.sign(values[b]-values[a]);break;}
    }
    // All four supported routes use increasing KP for 下り, as in location-client.js.
    const supported=['sanyo','chugoku','hiroshima','hiroshima_iwakuni'].includes(roadKey);
    const finish=direction&&Number.isFinite(values.start)&&values.distance>=1?round(values.start+direction*values.distance/1000):null;
    const total=Number.isFinite(values.start)&&Number.isFinite(values.end)?round(Math.abs(values.end-values.start)):null;
    let error='';
    if(!Number.isFinite(values.distance)||values.distance<1)error='テーパー距離を1m以上で入力してください';
    else if(Number.isFinite(total)&&total===0)error='テーパー開始とエンドを別のKPにしてください';
    else if(Number.isFinite(finish)&&Number.isFinite(values.end)&&(values.end-finish)*direction<-.000001)error='テーパー終了がエンドを越えています';
    else if(direction&&Number.isFinite(values.stand)&&Number.isFinite(values.start)&&(values.start-values.stand)*direction<-.000001)error='立標開始とテーパー開始の順序を確認してください';
    return {...values,finish,total,direction,error,directionText:supported&&direction?(direction===1?'下り':'上り'):'上下線未判定'};
  }
  function coordinate(route,kp){
    const marks=route?.marks;if(!marks?.length||!Number.isFinite(kp)||kp<marks[0][0]||kp>marks[marks.length-1][0])return null;
    let lo=0,hi=marks.length;while(lo<hi){const mid=(lo+hi)>>1;if(marks[mid][0]<kp)lo=mid+1;else hi=mid;}
    const b=marks[Math.min(lo,marks.length-1)];if(Math.abs(b[0]-kp)<1e-8)return b.slice(1,3);
    const a=marks[lo-1];if(!a||b[0]-a[0]>.150001)return null;
    const t=(kp-a[0])/(b[0]-a[0]);return[a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
  }
  function sections(plan){return[{type:'stand',name:'立標区間',from:plan.stand,to:plan.start},{type:'taper',name:'テーパー',from:plan.start,to:plan.finish},{type:'parallel',name:'平行部',from:plan.finish,to:plan.end}].filter(s=>Number.isFinite(s.from)&&Number.isFinite(s.to)&&s.from!==s.to);}
  function packLabels(points,width,laneHeight=53,minLanes=width<440?3:width<720?2:1){
    const labelWidth=Math.min(128,width-16),gap=7;
    let lanes=minLanes;
    const sorted=points.slice().sort((a,b)=>a.x-b.x).map(p=>({...p,width:Math.min(width-16,Number.isFinite(p.width)&&p.width>0?p.width:labelWidth)}));
    while(lanes<sorted.length){
      const sizes=Array(lanes).fill(0);sorted.forEach((p,i)=>{const lane=i%lanes;sizes[lane]+=(sizes[lane]?gap:0)+p.width;});
      if(sizes.every(size=>size<=width-12))break;lanes++;
    }
    const result=sorted.map((p,i)=>({...p,lane:i%lanes}));
    for(let lane=0;lane<lanes;lane++){
      const list=result.filter(p=>p.lane===lane);let edge=6;
      for(const p of list){p.left=Math.max(edge,Math.min(width-p.width-6,p.x-p.width/2));edge=p.left+p.width+gap;}
      edge=width-6;for(let i=list.length-1;i>=0;i--){const p=list[i];p.left=Math.min(p.left,edge-p.width);edge=p.left-gap;}
    }
    return {labels:result,space:result.length?lanes*laneHeight+8:0};
  }
  function movingLabels(points){
    const gap=7,groups=[];let offset=0;
    const sorted=points.slice().sort((a,b)=>a.x-b.x).map(p=>{
      const row={...p,lane:0,offset};offset+=p.width+gap;return row;
    });
    // Pack the entire plan around its anchors, independent of viewport edges.
    // Pool overlapping intervals, keeping the whole group centered on its points.
    const target=g=>g.weight?g.sum/g.weight:g.solo;
    for(const p of sorted){
      const desired=p.x-p.width/2-p.offset,weight=p.key==='phone'?0:1;
      let group={rows:[p],sum:desired*weight,weight,solo:desired};
      while(groups.length&&target(groups.at(-1))>target(group)){
        const previous=groups.pop();group={rows:[...previous.rows,...group.rows],sum:previous.sum+group.sum,weight:previous.weight+group.weight,solo:previous.solo};
      }
      groups.push(group);
    }
    // Editing the optional phone point does not pull a packed regulation group.
    return groups.flatMap(g=>g.rows.map(p=>({...p,left:p.offset+target(g)})));
  }
  // One pass across the full ordered regulation range, shared by map and ruler.
  let sheenId=0;
  function sectionSheen(win){
    const doc=win.document, svg=(tag,attrs={})=>{
      const node=doc.createElementNS('http://www.w3.org/2000/svg',tag);
      for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);
      return node;
    };
    const id='kp-regulation-sheen-'+(++sheenId);
    const group=svg('g',{class:'kp-regulation-sheen','pointer-events':'none','aria-hidden':'true'});
    const defs=svg('defs'),gradient=svg('linearGradient',{id:id+'-light',x2:'100%',y2:'0%'});
    const stops=[[0,0,.45],[.14,.65,.45],[.32,.98,.28],[.5,1,0],[.68,.98,.28],[.86,.65,.45],[1,0,.45]]
      .map(([offset,opacity,tint])=>({tint,node:svg('stop',{offset,'stop-opacity':opacity,'stop-color':'#fff'})}));
    gradient.append(...stops.map(s=>s.node));
    const mask=svg('mask',{id:id+'-mask',style:'mask-type:alpha'});
    defs.append(gradient,mask);
    const lit=svg('g',{mask:'url(#'+id+'-mask)'});
    const beams=[0,1].map(()=>{
      const beam=svg('g'),tilt=svg('g',{transform:'skewX(-34)'}),fill='url(#'+id+'-light)';
      tilt.append(svg('rect',{x:-28,y:-24,width:56,height:48,opacity:.8,style:'filter:blur(2px)',fill}),
        svg('rect',{x:-21,y:-23,width:42,height:46,opacity:.97,fill}));
      beam.appendChild(tilt);lit.appendChild(beam);return beam;
    });
    group.append(defs,lit);
    let tracks=[],total=0,frame=0,lastColor,oldSources=[];
    const reduced=win.matchMedia?.('(prefers-reduced-motion: reduce)');
    const setColor=color=>{
      if(color===lastColor)return;
      const hex=(/^#[0-9a-f]{6}$/i.test(color)?color:'#ffffff').slice(1);
      const rgb=[0,2,4].map(i=>Number.parseInt(hex.slice(i,i+2),16));
      for(const {node,tint} of stops)node.setAttribute('stop-color','rgb('+rgb.map(c=>Math.round(255+(c-255)*tint)).join(',')+')');
      lastColor=color;
    };
    function pause(){
      if(frame)win.cancelAnimationFrame(frame);
      frame=0;group.remove();
    }
    function tick(now){
      frame=0;
      if(!group.isConnected||reduced?.matches){pause();return;}
      const phase=((now/3400+.27)%1),wrapped=phase+(phase<.5?1:-1);
      beams.forEach((beam,i)=>{
        const distance=(i?wrapped:phase)*total;
        if(distance < -46 || distance > total+46){if(!beam.hasAttribute('display'))beam.setAttribute('display','none');return;}
        if(beam.hasAttribute('display'))beam.removeAttribute('display');
        const track=tracks.find(t=>distance<=t.end)||tracks.at(-1);
        const at=distance-track.start,d=Math.max(0,Math.min(track.length,at)),p=track.point(d);
        const a=track.point(Math.max(0,d-1)),b=track.point(Math.min(track.length,d+1));
        const angle=Math.atan2(b.y-a.y,b.x-a.x),over=at-d;
        beam.setAttribute('transform','translate('+(p.x+over*Math.cos(angle)).toFixed(2)+' '+(p.y+over*Math.sin(angle)).toFixed(2)+') rotate('+(angle*180/Math.PI).toFixed(2)+')');
      });
      frame=win.requestAnimationFrame(tick);
    }
    function show(parent,segments,color,before=null){
      if(!parent?.isConnected||reduced?.matches){pause();return;}
      total=0;tracks=[];
      for(const {node,x1,x2,y} of segments){
        const length=x1===undefined?node?.getTotalLength?.():Math.abs(x2-x1);
        if(!(length>.01))continue;
        const point=x1===undefined?d=>node.getPointAtLength(d):d=>({x:x1+Math.sign(x2-x1)*d,y});
        tracks.push({start:total,end:total+length,length,point});total+=length;
      }
      const sources=segments.map(s=>s.node).filter(Boolean);
      if(!total||!sources.length){pause();return;}
      if(sources.length!==oldSources.length||sources.some((node,i)=>node!==oldSources[i])){
        mask.replaceChildren(...sources.map(node=>{
          if(!node.id)node.id=id+'-source-'+(++sheenId);
          const use=svg('use',{href:'#'+node.id});
          use.setAttributeNS('http://www.w3.org/1999/xlink','xlink:href','#'+node.id);
          return use;
        }));
        oldSources=sources;
      }
      setColor(color);
      if(group.parentNode!==parent||group.nextSibling!==before)parent.insertBefore(group,before);
      if(!frame)tick(win.performance.now());
    }
    return {show,pause};
  }
  const sectionColors=Object.freeze({sanyo:'#1254b3',chugoku:'#a42a76',hiroshima:'#643486',hiroshima_iwakuni:'#ac5100'});
  const api={names,keys,number,format,round,savedPlan,calculate,coordinate,sections,packLabels,movingLabels,sectionColors,sectionSheen};
  root.KPMAPPinPlanCore=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
