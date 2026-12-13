// Pre-render the monochrome S01 frames. Runtime uses one CSS sprite per tile.
const size=256, frames=24, radius=58, pitch=Math.sqrt(3)*radius;
const gray='#d4d9dd';
const grid=[184,192,198];
const fmt=n=>Number(n.toFixed(2));
const shape=(x,y)=>Array.from({length:6},(_,i)=>{
  const a=(60*i-90)*Math.PI/180;
  return fmt(x+radius*Math.cos(a))+','+fmt(y+radius*Math.sin(a));
}).join(' ');
const svg=(w,h,content)=>'<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'+content+'</svg>';
const data=value=>'url("data:image/svg+xml,'+encodeURIComponent(value)+'")';
const cells=[];
const clamp=x=>Math.min(1,Math.max(0,x));
for(let row=-1;row<=4;row++)for(let col=-1;col<=3;col++){
  const x=col*pitch+(row%2===0?pitch/2:0), y=row*1.5*radius+radius;
  if(x+pitch/2<=0||x-pitch/2>=size||y+radius<=0||y-radius>=size)continue;
  cells.push({points:shape(x,y),rank:clamp((x-pitch/2)/(size-pitch/2))});
}
// A shared edge belongs to two cells but is drawn just once. The scan
// light replaces the waiting line rather than drawing another line over it.
const uniqueEdges=new Map();
for(const [index,cell] of cells.entries()){
  const vertices=cell.points.split(' ');
  for(const [i,a] of vertices.entries()){
    const b=vertices[(i+1)%vertices.length],key=[a,b].sort().join(' ');
    if(!uniqueEdges.has(key))uniqueEdges.set(key,{d:'M'+a+'L'+b,owners:[]});
    uniqueEdges.get(key).owners.push(index);
  }
}
const paper='<rect width="256" height="256" fill="'+gray+'"/>';
let masks='', strips='';
for(let i=0;i<frames-1;i++){
  const p=i/(frames-1);
  const states=cells.map(cell=>{
    const q=clamp((p-.78*cell.rank)/.22);
    // Open each cell in a short sweep, so opaque gray doesn't linger on the map.
    const z=clamp((q-.085)/.34);
    return {open:z*z*(3-2*z),light:.72*Math.max(0,1-Math.abs(q-.31)/.23)};
  });
  const openings=cells.map((cell,k)=>{
    const open=states[k].open;
    if(!open)return '';
    // A small mask overlap removes gray anti-alias seams when adjacent cells
    // open fully. The visible outline remains at its original coordinates.
    return '<polygon points="'+cell.points+'" opacity="'+fmt(open)+'"'+(open>.9?' stroke="black" stroke-width="1.25" stroke-linejoin="round"':'')+'/>';
  }).join('');
  const edgePaths=new Map();
  for(const {d,owners} of uniqueEdges.values()){
    let light=0,waiting=0;
    for(const k of owners){
      light=Math.max(light,states[k].light);
      waiting=Math.max(waiting,1-states[k].open);
    }
    const opacity=fmt(Math.max(.57*waiting,.88*light));
    if(!opacity)continue;
    const color=grid.map(c=>Math.round(c+(255-c)*light)).join(',');
    const width=fmt(1+.15*light);
    const style='stroke="rgb('+color+')" stroke-opacity="'+opacity+'" stroke-width="'+width+'"';
    edgePaths.set(style,(edgePaths.get(style)||'')+d);
  }
  const edges=[...edgePaths].map(([style,d])=>'<path d="'+d+'" '+style+'/>').join('');
  masks+='<mask id="m'+i+'" maskUnits="userSpaceOnUse" x="0" y="0" width="256" height="256"><rect width="256" height="256" fill="white"/>'+openings+'</mask>';
  strips+='<g transform="translate('+i*size+' 0)" clip-path="url(#tile)"><g mask="url(#m'+i+')">'+paper+'</g><g fill="none" stroke-linecap="round">'+edges+'</g></g>';
}
const sprite=data(svg(size*frames,size,'<defs><clipPath id="tile"><rect width="256" height="256"/></clipPath>'+masks+'</defs>'+strips));
export const tileScanCSS=`
#m.kpmap-tile-scan{background:${gray}}
.kpmap-tile-scan-overlay{position:absolute;top:0;left:0;pointer-events:none;z-index:1;background-image:${sprite};background-size:${frames*100}% 100%;background-repeat:no-repeat;background-position:0 0}
.kpmap-tile-scan-overlay.is-revealing{animation:kpmap-tile-scan-in 560ms steps(${frames-1},end) both}
@keyframes kpmap-tile-scan-in{to{background-position:100% 0}}
@media(prefers-reduced-motion:reduce){.kpmap-tile-scan-overlay.is-revealing{display:none}}
`;
