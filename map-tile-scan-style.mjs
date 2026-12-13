// Pre-render the monochrome S01 frames. Runtime uses one CSS sprite per tile.
const size=256, frames=14, radius=58, pitch=Math.sqrt(3)*radius;
const gray='#d4d9dd', grid='#b8c0c6';
const fmt=n=>Number(n.toFixed(2));
const shape=(x,y)=>Array.from({length:6},(_,i)=>{
  const a=(60*i-90)*Math.PI/180;
  return fmt(x+radius*Math.cos(a))+','+fmt(y+radius*Math.sin(a));
}).join(' ');
const pattern='<pattern id="hex" width="'+pitch+'" height="'+(3*radius)+'" patternUnits="userSpaceOnUse"><path d="M0 '+fmt(radius/2)+'L'+fmt(pitch/2)+' 0L'+fmt(pitch)+' '+fmt(radius/2)+'V'+fmt(1.5*radius)+'L'+fmt(pitch/2)+' '+fmt(2*radius)+'L0 '+fmt(1.5*radius)+'ZM'+fmt(pitch/2)+' '+fmt(2*radius)+'V'+fmt(3*radius)+'" fill="none" stroke="'+grid+'" stroke-opacity=".57" stroke-width="1"/></pattern>';
const paper='<rect width="256" height="256" fill="'+gray+'"/><rect width="256" height="256" fill="url(#hex)"/>';
const svg=(w,h,content)=>'<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'+content+'</svg>';
const data=value=>'url("data:image/svg+xml,'+encodeURIComponent(value)+'")';
const cells=[];
const clamp=x=>Math.min(1,Math.max(0,x));
for(let row=-1;row<=4;row++)for(let col=-1;col<=3;col++){
  const x=col*pitch+(row%2===0?pitch/2:0), y=row*1.5*radius+radius;
  if(x+pitch/2<=0||x-pitch/2>=size||y+radius<=0||y-radius>=size)continue;
  cells.push({points:shape(x,y),rank:.66*clamp((x+pitch/2)/(size+pitch))+.34*clamp((y+radius)/(size+radius*2))});
}
let masks='', strips='';
for(let i=0;i<frames;i++){
  const p=i/(frames-1);
  let openings='', edges='';
  if(i!==frames-1)for(const cell of cells){
    const q=clamp((p-.69*cell.rank)/.31),z=clamp(q*1.5);
    const cover=fmt(z*z*(3-2*z));
    const light=fmt(Math.max(0,1-Math.abs(q-.29)/.24));
    if(cover)openings+='<polygon points="'+cell.points+'" opacity="'+cover+'"/>';
    if(light)edges+='<polygon points="'+cell.points+'" fill="none" stroke="#292c30" stroke-width="3.1" opacity="'+fmt(light*.32)+'"/><polygon points="'+cell.points+'" fill="none" stroke="#fff" stroke-width="1.15" opacity="'+fmt(light*.92)+'"/>';
  }
  if(i===frames-1)continue; // transparent end frame
  masks+='<mask id="m'+i+'" maskUnits="userSpaceOnUse" x="0" y="0" width="256" height="256"><rect width="256" height="256" fill="white"/>'+openings+'</mask>';
  strips+='<g transform="translate('+i*size+' 0)" clip-path="url(#tile)"><g mask="url(#m'+i+')">'+paper+'</g>'+edges+'</g>';
}
const background=data(svg(pitch,3*radius,'<defs>'+pattern+'</defs><rect width="100%" height="100%" fill="url(#hex)"/>'));
const sprite=data(svg(size*frames,size,'<defs>'+pattern+'<clipPath id="tile"><rect width="256" height="256"/></clipPath>'+masks+'</defs>'+strips));
export const tileScanCSS=`
#m.kpmap-tile-scan{background-color:${gray};background-image:${background};background-size:${fmt(pitch)}px ${3*radius}px}
.kpmap-tile-scan-overlay{position:absolute;top:0;left:0;pointer-events:none;z-index:1;background-image:${sprite};background-size:${frames*100}% 100%;background-repeat:no-repeat;animation:kpmap-tile-scan-in 400ms steps(${frames-1},end) both}
@keyframes kpmap-tile-scan-in{to{background-position:100% 0}}
@media(prefers-reduced-motion:reduce){.kpmap-tile-scan-overlay{display:none}}
`;
