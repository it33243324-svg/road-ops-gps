(()=>{
  'use strict';
  // Fixed SVG markup: the same signs are used on both map and KP ruler.
  const square=(fill,edge,inside)=>'<rect x="1" y="1" width="34" height="34" rx="6" fill="'+fill+'" stroke="'+edge+'" stroke-width="1.8"/><rect x="3" y="3" width="30" height="30" rx="4" fill="none" stroke="#fff" stroke-width=".55"/>'+inside;
  const backgrounds=Object.freeze({phone:'#f4fff7',stand:'#18584d',start:'#ffe370',finish:'#b6222d',end:'#f7fbff'});
  window.KPMAPPinPointBackground=key=>backgrounds[key];
  const board=(finish)=>{
    const plate=backgrounds[finish?'finish':'start'],arrow=backgrounds[finish?'start':'finish'];
    return '<rect x="2" y="7" width="44" height="22" rx="3" fill="'+plate+'" stroke="#362b24" stroke-width="1.8"/>'+
      '<path d="M10 14h16v-4l11 8-11 8v-4H10Z" fill="'+arrow+'"/>'+
      '<path d="'+(finish?'M40 12v12':'M7 12v12')+'" stroke="#362b24" stroke-width="1.4" stroke-linecap="round"/>';
  };
  const flag=square(backgrounds.stand,'#123c38','<path d="M10 8h19l-5 6 5 6H10Z" fill="#f6fff6"/><path d="M10 7v22" stroke="#f8fff7" stroke-width="2.1" stroke-linecap="round"/>');
  const signs={
    stand:flag,
    phone:square(backgrounds.phone,'#12533a','<path d="M11 7q-3 1-3 4c0 7 8 15 15 16q4 0 5-3l-1-3-6-3-2 3q-5-2-7-7l3-2-2-5Z" fill="#16724a"/>'),
    start:board(false),finish:board(true),
    end:square(backgrounds.end,'#263a4c','<path d="M26 9H11v18h15v-3.2H15.4v-4.4h9v-3.1h-9v-4h10.6Z" fill="#2e4d65"/>')
  };
  window.KPMAPPinPointIcon=key=>{
    const inside=Object.hasOwn(signs,key)?signs[key]:'';
    if(!inside)return '';
    const wide=key==='start'||key==='finish';
    return '<svg class="kp-pin-point-icon'+(wide?' is-wide':'')+'" data-pin-icon="'+key+'" viewBox="0 0 '+(wide?48:36)+' 36" aria-hidden="true" focusable="false">'+inside+'</svg>';
  };
  window.KPMAPPinPointVisual=key=>{
    const icon=window.KPMAPPinPointIcon(key);
    if(!icon)return '';
    const wide=key==='start'||key==='finish';
    return '<span class="kp-pin-visual'+(wide?' is-wide':'')+'" aria-hidden="true">'+icon+
      '<span class="traffic-icon-gloss"><span class="traffic-icon-sheen"></span></span></span>';
  };
})();
