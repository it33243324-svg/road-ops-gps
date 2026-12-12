(()=>{
  'use strict';
  // Fixed SVG markup: the same signs are used on both map and KP ruler.
  const square=(fill,edge,inside)=>'<rect x="1" y="1" width="34" height="34" rx="6" fill="'+fill+'" stroke="'+edge+'" stroke-width="1.8"/><rect x="3" y="3" width="30" height="30" rx="4" fill="none" stroke="#fff" stroke-width=".55"/>'+inside;
  const board=(finish)=>{
    const plate=finish?'#b6222d':'#ffe370',arrow=finish?'#ffe370':'#b6222d';
    return '<rect x="2" y="7" width="44" height="22" rx="3" fill="'+plate+'" stroke="#362b24" stroke-width="1.8"/>'+
      '<path d="M10 14h16v-4l11 8-11 8v-4H10Z" fill="'+arrow+'"/>'+
      '<path d="'+(finish?'M40 12v12':'M7 12v12')+'" stroke="#362b24" stroke-width="1.4" stroke-linecap="round"/>';
  };
  const stand='<path d="M22 6l7 27m-7-5h5M10 29l-1 6m14-6 1 6" fill="none" stroke="#276783" stroke-width="1.55" stroke-linecap="round"/>'+
    '<path d="M12 2H27L24 31H8Z" fill="#ffd737" stroke="#8b6c1f" stroke-width=".65"/>'+
    '<path d="M13 3.4h12.5l-2.7 26.2H9.5ZM10.2 26h12.9" fill="none" stroke="#bd2723" stroke-width=".92"/>'+
    '<path d="M19.3 5.4l4.1 4.2-4.7 4.2-4-4.1Z" fill="#ffd737" stroke="#654c24" stroke-width=".42"/>';
  const worker='<circle cx="19.7" cy="7.6" r=".68" fill="#29251e"/><path d="M19.5 8.6l-1 1.7m1-1.7 1.2 1.1m-1.9-.3 1.8.8m-2.1.1-1.1 1.3m1.1-1.2.9 1.4m1.7-2.1-1.2 2.5h2" fill="none" stroke="#29251e" stroke-width=".64" stroke-linecap="round"/>';
  const standText='<text text-anchor="middle" fill="#bd2723" font-family="system-ui,sans-serif" font-weight="800" font-size="4.1"><tspan x="18.1" y="17.5">工</tspan><tspan x="17.7" y="21.4">事</tspan><tspan x="17.3" y="25.2">中</tspan></text>';
  const standLines='<path d="M15.6 16.8h5.7m-6.1 3.2h5.7m-6.1 3.2h5.7" stroke="#bd2723" stroke-width=".86" stroke-linecap="round"/>';
  const signs={
    phone:square('#f4fff7','#12533a','<path d="M11 7q-3 1-3 4c0 7 8 15 15 16q4 0 5-3l-1-3-6-3-2 3q-5-2-7-7l3-2-2-5Z" fill="#16724a"/>'),
    start:board(false),finish:board(true),
    end:square('#f7fbff','#263a4c','<path d="M26 9H11v18h15v-3.2H15.4v-4.4h9v-3.1h-9v-4h10.6Z" fill="#2e4d65"/>')
  };
  window.KPMAPPinPointIcon=(key,compact=false)=>{
    const inside=key==='stand'?stand+(compact?standLines:worker+standText):Object.hasOwn(signs,key)?signs[key]:'';
    if(!inside)return '';
    const wide=key==='start'||key==='finish';
    return '<svg class="kp-pin-point-icon'+(wide?' is-wide':'')+'" data-pin-icon="'+key+'" viewBox="0 0 '+(wide?48:36)+' 36" aria-hidden="true" focusable="false">'+inside+'</svg>';
  };
})();
