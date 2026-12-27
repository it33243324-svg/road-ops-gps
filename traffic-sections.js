(function(root,factory){
  const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.KPMAPTrafficSections=api;
})(typeof window==='undefined'?globalThis:window,function(){
  'use strict';
  const valid=p=>Array.isArray(p)&&p.length>=2&&p.slice(0,2).every(Number.isFinite);
  const direction=e=>/^上り/.test(e.direction)?'up':/^下り/.test(e.direction)?'down':'';
  const eventKey=e=>JSON.stringify([e.road,e.category,e.title,e.direction]);
  function speedLimit(e){
    if(Number.isFinite(e.speedLimitKph)&&e.speedLimitKph>0&&e.speedLimitKph<=160)return e.speedLimitKph;
    const text=[e.categoryLabel,e.detail,e.title].filter(Boolean).join('\n').normalize('NFKC');
    // Allow a bare 区間50 field, but never read a work length (区間50m),
    // KP reference or the first digits of a longer number as a speed.
    const match=text.match(/(?:^|[^\d.])(\d{1,3})\s*(?:キロ(?:規制|制限)|km\s*\/\s*h)/i)||
      text.match(/速度(?:規制|制限)?\s*:?\s*(\d{1,3})\s*(?:キロ|km)/i)||
      text.match(/(?:区間|速度(?:規制|制限)?)\s*:?\s*(\d{1,3})(?=\s*(?:規制|制限|$))/m);
    const value=match?Number(match[1]):e.category==='speed'&&/^\d{1,3}$/.test(String(e.detail||'').normalize('NFKC').trim())?Number(e.detail):null;
    return value>0&&value<=160?value:null;
  }
  function kind(e){
    if(e.category==='closed')return 'closed';if(e.category==='jam')return 'jam';if(e.category==='snowTires')return 'snow';
    return e.category==='speed'||speedLimit(e)!==null?'speed':null;
  }
  const positionCache=new WeakMap();
  function station(route,point){
    if(!route?.marks||!valid(point))return null;
    let cache=positionCache.get(route.marks);if(!cache){cache=new Map();positionCache.set(route.marks,cache);}
    const key=point[0]+':'+point[1];if(cache.has(key))return cache.get(key);
    let best=null;const cos=Math.cos(point[0]*Math.PI/180),marks=route.marks;
    for(let i=1;i<marks.length;i++){
      const a=marks[i-1],b=marks[i];if(!(b[0]>a[0])||b[0]-a[0]>1)continue;
      const dx=(b[2]-a[2])*cos,dy=b[1]-a[1],px=(point[1]-a[2])*cos,py=point[0]-a[1];
      const t=Math.max(0,Math.min(1,(px*dx+py*dy)/(dx*dx+dy*dy||1))),error=(px-t*dx)**2+(py-t*dy)**2;
      if(!best||error<best.error)best={kp:a[0]+(b[0]-a[0])*t,error};
    }
    const result=best&&Math.sqrt(best.error)*111.2<=.75?best.kp:null;
    if(cache.size>=512)cache.delete(cache.keys().next().value);cache.set(key,result);return result;
  }
  function build(events,routes,byName,locate,distance){
    const buckets=new Map(),output=[];
    for(const event of events){
      const type=kind(event),route=routes[byName[event.road]];if(!type||!route||!valid(event.mapPoint))continue;
      const path=Array.isArray(event.mapPath)&&event.mapPath.length>1&&event.mapPath.every(valid)?event.mapPath:null;
      const a=path&&station(route,path[0]),b=path&&station(route,path.at(-1));
      const hasRange=Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)>.005;
      const parts=String(event.title||'').split(/→|〜|～/).map(x=>x.trim());
      const labels=parts.length===2?parts:[parts[0],Number.isFinite(b)?b.toFixed(1)+'KP付近':parts[0]];
      const lowPoint=hasRange?(a<=b?path[0]:path.at(-1)):event.mapPoint,highPoint=hasRange?(a<=b?path.at(-1):path[0]):event.mapPoint;
      const section={...event,kind:type,events:[event],hasRange,low:hasRange?Math.min(a,b):null,high:hasRange?Math.max(a,b):null,
        lowPoint,highPoint,lowLabel:hasRange&&a>b?labels[1]:labels[0],highLabel:hasRange&&a>b?labels[0]:labels[1]};
      const key=JSON.stringify([event.road,direction(event),type,type==='speed'?speedLimit(event):null]);
      if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(section);
    }
    for(const rows of buckets.values()){
      rows.sort((a,b)=>(a.low??Infinity)-(b.low??Infinity));let current=null;
      for(const next of rows){
        const overlap=current&&current.hasRange&&next.hasRange&&direction(next)&&next.low<=current.high+.15;
        const touches=overlap&&(next.low<=current.high||distance(current.highPoint,next.lowPoint)<=.35);
        const route=routes[byName[next.road]],lo=current?.lowPoint,hi=current&&next.high>current.high?next.highPoint:current?.highPoint;
        const merged=touches?locate.intervalPath(route,lo,hi):null;
        if(merged){
          current.events.push(...next.events);
          if(next.high>current.high){current.high=next.high;current.highPoint=next.highPoint;current.highLabel=next.highLabel;}
          current.mapPath=merged;current.mapPoint=locate.midpoint(merged);current.mapPathSource='connected-reports';current.mapPathApproximate=true;
        }else{current=next;output.push(current);}
      }
    }
    for(const section of output){
      section.id=JSON.stringify(section.events.map(eventKey).sort());
      section.rangeTitle=section.hasRange?(direction(section)==='up'?[section.highLabel,section.lowLabel]:[section.lowLabel,section.highLabel]).join('→'):section.title;
    }
    return output;
  }
  const outside=(box,bounds)=>bounds&&(box.north<bounds.south||box.south>bounds.north||box.east<bounds.west||box.west>bounds.east);
  // One index per displayed path and zoom. Pan/rotation only change the query
  // box, never the distance along the projected road. Defer that measurement
  // until the road first intersects the viewport, then retain only the lengths.
  function anchorIndex(path,project){
    if(!Array.isArray(path)||path.length<2)return ()=>[];
    const blocks=[];
    for(let first=1;first<path.length;first+=64){
      const end=Math.min(path.length,first+64);
      let [south,west]=path[first-1],north=south,east=west;
      for(let i=first;i<end;i++){
        const p=path[i];south=Math.min(south,p[0]);north=Math.max(north,p[0]);west=Math.min(west,p[1]);east=Math.max(east,p[1]);
      }
      blocks.push({first,end,south,north,west,east});
    }
    let cumulative=null;
    return (bounds,threshold=150,spacing=260)=>{
      if(!blocks.some(block=>!outside(block,bounds)))return [];
      if(!cumulative){
        cumulative=new Float64Array(path.length);
        let a=project(path[0]);
        for(let i=1;i<path.length;i++){
          const b=project(path[i]);cumulative[i]=cumulative[i-1]+Math.hypot(b.x-a.x,b.y-a.y);a=b;
        }
      }
      const total=cumulative.at(-1);if(total<threshold)return [];
      const inside=p=>!bounds||(p[0]>=bounds.south&&p[0]<=bounds.north&&p[1]>=bounds.west&&p[1]<=bounds.east);
      const result=[],seen=new Set();
      function add(key,point){if(!seen.has(key)&&inside(point)){seen.add(key);result.push({key,point});}}
      add('start',path[0]);add('end',path.at(-1));
      if(total<spacing*1.8)return result;
      for(const block of blocks){
        if(outside(block,bounds))continue;
        for(let i=block.first;i<block.end;i++){
          const a=path[i-1],b=path[i];
          if(bounds&&(Math.max(a[0],b[0])<bounds.south||Math.min(a[0],b[0])>bounds.north||Math.max(a[1],b[1])<bounds.west||Math.min(a[1],b[1])>bounds.east))continue;
          const span=cumulative[i]-cumulative[i-1];if(!span)continue;
          for(let n=Math.max(1,Math.ceil(cumulative[i-1]/spacing));n*spacing<cumulative[i]&&n*spacing<total-spacing*.35;n++){
            const t=(n*spacing-cumulative[i-1])/span;add('mid'+n,[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);
          }
        }
      }
      return result;
    };
  }
  function anchors(path,project,bounds,threshold,spacing){
    return anchorIndex(path,project)(bounds,threshold,spacing);
  }
  return {speedLimit,kind,station,build,anchorIndex,anchors,eventKey,direction};
});
