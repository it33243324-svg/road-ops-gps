// © OpenStreetMap contributors, ODbL. Geofabrik Chugoku snapshot 2026-12-19.
// [OSM node, latitude, longitude, name]. No IC-centre or ramp-KP fallbacks.
(()=>{
  'use strict';
  const gates=[
    [257259641, 35.0257414, 133.7486609, "落合IC"],
    [257264330, 35.0256602, 133.7486083, "落合IC"],
    [269103613, 34.4633374, 132.4794606, "広島IC"],
    [297665080, 34.4505944, 132.5418679, "広島東IC"],
    [297665933, 34.4307994, 132.3960542, "五日市IC"],
    [301707539, 34.4506636, 132.5419551, "広島東IC"],
    [301710075, 34.4421809, 132.7567344, "西条IC"],
    [324851712, 34.0403086, 131.8468282, "徳山東IC"],
    [324853481, 34.0811013, 131.4545489, "山口南IC"],
    [357206700, 34.699895, 133.8897489, "岡山IC"],
    [460205482, 34.4599214, 132.6472807, "志和IC"],
    [529432033, 34.171899, 131.2435051, "美祢IC"],
    [733533766, 34.7836827, 134.2593133, "備前IC"],
    [832516519, 34.7000907, 133.8898399, "岡山IC"],
    [837618955, 35.0622186, 133.9497695, "院庄IC"],
    [1016092417, 34.2967079, 132.2710936, "大野IC"],
    [1083321438, 33.977367, 130.9465704, "下関料金所"],
    [1083593419, 33.9777698, 130.9502986, "下関IC"],
    [1089823298, 34.1754245, 132.1644629, "岩国IC"],
    [1089890459, 34.2448477, 132.2190778, "大竹IC"],
    [1120022034, 34.7872648, 132.8615799, "三次IC"],
    [1133455653, 34.5748499, 132.27188, "戸河内IC"],
    [1281189842, 34.6740818, 132.5404447, "千代田IC"],
    [1312911839, 34.5764039, 132.3285844, "加計スマートIC"],
    [1315913241, 34.7202373, 132.6804488, "高田IC"],
    [1327107822, 34.9960338, 133.4459692, "新見IC"],
    [1344257497, 34.1965254, 131.664353, "徳地IC"],
    [1345521515, 34.1512293, 131.5220751, "山口IC"],
    [1346414115, 34.1246708, 131.4048674, "小郡IC"],
    [1346474454, 34.0570853, 131.5402557, "防府西IC"],
    [1346494827, 34.0723727, 131.5628821, "防府東IC"],
    [1346505763, 34.0575261, 131.5398325, "防府西IC"],
    [1349979026, 34.174785, 131.3223962, "美祢東JCT"],
    [1350876300, 34.1086792, 131.1439862, "美祢西IC"],
    [1495068279, 35.0349971, 133.539719, "大佐スマートIC"],
    [1513850405, 34.0782127, 131.0334788, "小月IC"],
    [1531000284, 34.1245387, 131.4047034, "小郡IC"],
    [1531061641, 34.1965262, 131.6644694, "徳地IC"],
    [1621258636, 34.4494757, 132.5411444, "福田出口"],
    [1624721135, 34.9750877, 133.6588516, "北房IC"],
    [1624721153, 34.9751235, 133.6587563, "北房IC"],
    [1635148295, 34.5463442, 132.4488489, "広島北IC"],
    [1783214616, 35.0248425, 134.1616631, "美作IC"],
    [1788218418, 34.1748498, 131.3223014, "美祢東JCT"],
    [1796986294, 34.4721445, 132.3855379, "広島西風新都IC"],
    [1877449438, 35.0248762, 134.1615702, "美作IC"],
    [2019247206, 34.6267594, 133.7733367, "倉敷IC"],
    [2170314297, 34.4481649, 132.5408573, ""],
    [2274885799, 34.3503015, 131.9464271, "六日市IC"],
    [2428746166, 34.0836887, 132.082565, "玖珂IC"],
    [2467499887, 34.3648788, 132.3154313, "宮島スマートIC"],
    [3413884377, 34.4672046, 133.1900567, "尾道JCT本線料金所"],
    [3702195047, 34.2354203, 131.8114756, "鹿野IC"],
    [3702206525, 34.2354301, 131.8113847, "鹿野IC"],
    [3758772770, 34.0692138, 131.6885882, "徳山西IC"],
    [3778232659, 34.0399122, 131.9741571, "熊毛IC"],
    [4068340291, 34.1291988, 131.4021026, "小郡IC"],
    [4068346989, 34.1292838, 131.4021924, "小郡IC"],
    [4410925302, 35.0368365, 133.5423267, "大佐スマートIC"],
    [4475055426, 34.7436296, 134.0270539, "山陽IC"],
    [4491968678, 34.7868039, 134.1644708, "和気IC"],
    [4511280712, 34.6268863, 133.7734088, "倉敷IC"],
    [4511298675, 34.5820267, 133.6862275, "玉島IC"],
    [4511478657, 34.5503453, 133.5896215, "鴨方IC"],
    [4511519496, 34.5363117, 133.5094888, "笠岡IC"],
    [4511527775, 34.5111758, 133.3954459, "福山東IC"],
    [4511527776, 34.5112151, 133.3953101, "福山東IC"],
    [4511545458, 34.4591132, 133.2376554, "福山西IC"],
    [4511552845, 34.4584999, 133.1780995, "尾道IC"],
    [4511552846, 34.4584976, 133.1781605, "尾道IC"],
    [4511584621, 34.4649508, 133.0563028, "三原久井IC"],
    [4511611062, 34.4289931, 132.9551386, "本郷IC"],
    [4511611063, 34.4290205, 132.955088, "本郷IC"],
    [4511616867, 34.4311878, 132.8756681, "河内IC"],
    [4511636096, 34.4326765, 132.8075914, "高屋JCT"],
    [4511636097, 34.4326119, 132.8075001, "高屋JCT"],
    [4511912995, 34.4309114, 132.3959546, "五日市IC"],
    [4514036952, 34.4858344, 132.1488769, "吉和IC"],
    [4514891404, 34.8041432, 132.9096957, "三次東JCT"],
    [4514891405, 34.8041113, 132.9098183, "三次東JCT"],
    [4514901685, 34.8472387, 133.0226117, "庄原IC"],
    [4648564435, 34.8902469, 133.2773933, "東城IC"],
    [4648564436, 34.8902104, 133.2772958, "東城IC"],
    [4868821868, 35.0295122, 134.1378, "勝央料金所"],
    [4868821869, 35.029523, 134.1377249, "勝央料金所"],
    [5498379360, 34.4644425, 132.4217394, "沼田スマートIC"],
    [5498379422, 34.4634782, 132.423967, "沼田スマートIC"],
    [5521879975, 34.4903078, 133.3166601, "福山スマートIC"],
    [5521879977, 34.4898416, 133.3140522, "福山スマートIC"],
    [5912888081, 34.9960375, 133.4460332, "新見IC"],
    [6460727707, 34.1395495, 131.4634933, "湯田温泉スマートIC"],
    [7154674491, 34.693959, 133.8707294, ""],
    [7154889275, 34.3665213, 132.3152471, "宮島スマートIC"],
    [8444222585, 34.7435937, 134.0270975, "山陽IC"],
    [8444222586, 34.7435553, 134.0271345, "山陽IC"],
    [8534500801, 34.7419959, 134.0261736, ""],
    [8534500802, 34.7417486, 134.0258402, ""],
    [13022597153, 34.6937616, 133.8701393, ""]
  ];
  const drawn=new Map();
  const center=group=>[1,2].map(i=>group.reduce((sum,r)=>sum+r[i],0)/group.length);
  const title=([,,,name])=>!name?'料金所':name.includes('料金所')?name:name+' 料金所';
  // Cluster raw survey nodes by physical distance before clipping the viewport.
  // Every pair must fit, so chains of nearby lanes cannot join distant plazas.
  const plazas=[];
  for(const row of gates){
    const name=row[3];
    const match=name&&plazas.find(rows=>rows[0][3]===name&&rows.every(other=>
      map.distance([other[1],other[2]],[row[1],row[2]])<=25));
    if(match)match.push(row);
    else plazas.push([row]);
  }
  const sites=plazas.map(rows=>({rows,point:center(rows)}));
  function details(group,count){
    const host=document.createElement('div');
    host.className='kp-facility-detail kp-toll-detail';
    const heading=document.createElement('strong');
    heading.textContent=[...new Set(group.map(title))].join(' / ');
    host.append(heading);
    if(count>1){
      const button=document.createElement('button');
      button.type='button';button.textContent=count+'か所を拡大';
      button.onclick=()=>{map.closePopup();map.setView(center(group),19,{animate:false});};
      host.append(button);
    }
    const note=document.createElement('div');
    note.textContent=count===1&&group.length>1?'同じ料金所の登録地点をまとめて表示':'地図に登録された料金所の位置';
    host.append(note);
    for(const [id,lat,lng] of group){
      const link=document.createElement('a');
      link.href='https://www.openstreetmap.org/node/'+id;
      link.target='_blank';link.rel='noopener noreferrer';
      link.textContent=lat.toFixed(6)+', '+lng.toFixed(6);
      host.append(link);
    }
    const credit=document.createElement('small');
    credit.textContent='© OpenStreetMap contributors';
    host.append(credit);
    return host;
  }
  function make(group,point,showText,count){
    const node=document.createElement('span');
    node.className='kp-toll-icon';
    node.textContent='¥';
    if(showText){
      const caption=document.createElement('span');
      caption.textContent='料金所';
      node.append(caption);
    }
    if(count>1){
      const badge=document.createElement('b');badge.textContent=count;node.append(badge);
    }
    const marker=L.marker(point,{pane:'facilityPane',keyboard:true,bubblingMouseEvents:false,
      title:[...new Set(group.map(title))].join(' / '),zIndexOffset:4200,
      icon:L.divIcon({className:'kp-toll',iconSize:[24,24],iconAnchor:[12,12],popupAnchor:[0,-14],html:node})});
    return marker.bindPopup(()=>details(group,count),{autoPan:false,className:'kp-toll-popup'});
  }
  function sync(){
    const zoom=map.getZoom(),bounds=map.getBounds().pad(0.1),groups=[],wanted=new Set();
    if(zoom>=14){
      for(const site of sites){
        if(!bounds.contains(site.point))continue;
        const p=map.latLngToContainerPoint(site.point);
        // Only collapse distinct plazas when the 24px icons would overlap.
        const nearby=zoom<19&&groups.find(g=>g.p.distanceTo(p)<24);
        if(nearby){nearby.rows.push(...site.rows);nearby.points.push(site.point);}
        else groups.push({p,rows:site.rows.slice(),points:[site.point]});
      }
    }
    for(const {rows,points} of groups){
      const point=points.length===1?points[0]:center(rows),p=map.latLngToContainerPoint(point);
      const text=zoom>=16&&!groups.some(g=>g.rows!==rows&&Math.abs(g.p.x-p.x)<60&&Math.abs(g.p.y-p.y)<40);
      const key=rows.map(r=>r[0]).join('-')+':'+text;
      wanted.add(key);
      if(!drawn.has(key))drawn.set(key,make(rows,point,text,points.length).addTo(map));
    }
    for(const [key,m] of drawn)if(!wanted.has(key)){m.remove();drawn.delete(key);}
  }
  map.on('moveend zoomend rotate resize',sync);
  map.on('unload',()=>{map.off('moveend zoomend rotate resize',sync);drawn.clear();});
  sync();
})();
