import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
const valid=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
const km=(a,b)=>{const c=Math.cos((a[0]+b[0])*Math.PI/360);return Math.hypot((b[0]-a[0])*111.195,(b[1]-a[1])*111.195*c);};
function length(path){let n=0;for(let i=1;i<path.length;i++)n+=km(path[i-1],path[i]);return n;}
function project(path,p){
 let best=null;const c=Math.cos(p[0]*Math.PI/180);
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],dx=(b[1]-a[1])*c,dy=b[0]-a[0],t=Math.max(0,Math.min(1,((p[1]-a[1])*c*dx+(p[0]-a[0])*dy)/(dx*dx+dy*dy||1)));
  const point=[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])],error=km(p,point);
  if(!best||error<best.error)best={point,error,at:i-1+t};
 }
 return best;
}
function chains(route){
 const out=[];
 for(const seg of route.segs||[]){if(seg.length<2||!seg.every(valid))continue;const last=out.at(-1);
  if(last&&km(last.at(-1),seg[0])<.001)last.push(...seg.slice(1));else out.push(seg.slice());
 }
 return out;
}
export function buildTunnelRanges(routes,catalogue){
 const ranges=[],skipped=[];
 for(const roadKey of ['sanyo','chugoku','hiroshima','hiroshima_iwakuni']){
  const road=routes[roadKey];if(!road)continue;const lines=chains(road),seen=[];
  for(const item of catalogue.routes?.[roadKey]||[]){
   if(item.type!=='tunnel')continue;
   const name=item.name.split(';').at(-1),candidates=(item.variants||[]).filter(v=>v.path?.length>1&&v.path.every(valid));
   if(item.path?.length>1&&item.path.every(valid))candidates.push({path:item.path});
   if(!candidates.length){skipped.push({roadKey,name,reason:'no-portals'});continue;}
   let best=null;
   for(const variant of candidates){
    const start=valid(variant.entry)?variant.entry:variant.path[0],end=valid(variant.exit)?variant.exit:variant.path.at(-1),original=length(variant.path);
    for(const line of lines){
     let a=project(line,start),b=project(line,end);if(!a||!b||a.error>.2||b.error>.2)continue;
     if(a.at>b.at)[a,b]=[b,a];
     const path=[a.point];for(let i=Math.floor(a.at)+1;i<b.at;i++)path.push(line[i]);path.push(b.point);
     const extent=length(path);if(extent<.005||extent<original*.55||extent>original*1.8)continue;
     const error=a.error+b.error;if(!best||error<best.error)best={path,error,direction:variant.direction||'',extent};
    }
   }
   if(!best){skipped.push({roadKey,name,reason:'mainline-unmatched'});continue;}
   if(valid(item.point)&&seen.some(x=>x.name===name&&km(x.point,item.point)<.6))continue;
   seen.push({name,point:item.point});
   const lats=best.path.map(p=>p[0]),lngs=best.path.map(p=>p[1]);
   ranges.push({roadKey,name,path:best.path,bounds:[Math.min(...lats),Math.min(...lngs),Math.max(...lats),Math.max(...lngs)],sourceDirection:best.direction});
  }
 }
 return {ranges,skipped};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 let html=fs.readFileSync('dist/index.html','utf8');const match=html.match(/const D=(\{.*?\}),\$=x=>/s);if(!match)throw Error('Missing built route data');
 const built=buildTunnelRanges(JSON.parse(match[1]),JSON.parse(fs.readFileSync('traffic-landmarks.json','utf8')));
 fs.writeFileSync('dist/tunnel-ranges-data.js','window.KPMAPTunnelRanges='+JSON.stringify(built.ranges)+';');
 fs.copyFileSync('tunnel-ranges.js','dist/tunnel-ranges.js');fs.copyFileSync('tunnel-hatching.js','dist/tunnel-hatching.js');
 html=html.replace('</body>','<script src="/tunnel-ranges-data.js"></script><script src="/tunnel-hatching.js"></script><script src="/tunnel-ranges.js"></script></body>');fs.writeFileSync('dist/index.html',html);
 console.log('Single-mainline TN ranges:',built.ranges.length,'; skipped without safe extents:',built.skipped.length,'; bytes:',fs.statSync('dist/tunnel-ranges-data.js').size);
}
