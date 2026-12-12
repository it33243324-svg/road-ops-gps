(()=>{
  // Prefer verified exact-name official diagrams; use the facility coordinates for local maps.
  const names={播磨:'kansai/harima',岡山:'chugoku/okayama',倉敷:'chugoku/kurashiki',尾道:'chugoku/onomichi',高屋:'chugoku/takaya',広島:'chugoku/hiroshima',廿日市:'chugoku/hatsukaichi',山口:'chugoku/yamaguchi',宍粟:'kansai/shiso',佐用:'kansai/sayo',落合:'chugoku/ochiai',北房:'chugoku/hokubou',三次東:'chugoku/miyoshi_higashi',千代田:'chugoku/chiyoda',広島北:'chugoku/hiroshima_kita',美祢東:'chugoku/mine_higashi',下関:'chugoku/shimonoseki'};
  const sourceUrl=id=>{const [region,stem]=id.split('/');return 'https://www.w-nexco.co.jp/search/jct_map/'+region+'/pdfs/'+stem+'.pdf';};
  const icMaps={"広島東IC":{"image":"/assets/ic-maps/hiroshima_higashi.webp","thumb":"/assets/ic-maps/hiroshima_higashi-thumb.webp","source":"https://www.w-nexco.co.jp/search/jct_map/chugoku/pdfs/hiroshima_higashi.pdf","credit":"NEXCO西日本","sourceLabel":"公式PDF"},"宮島SA/SIC":{"image":"/assets/ic-maps/miyajima_smart.webp","thumb":"/assets/ic-maps/miyajima_smart-thumb.webp","source":"https://www.city.hatsukaichi.hiroshima.jp/soshiki/40/75267.html","credit":"廿日市市","sourceLabel":"公式案内ページ"},"沼田PA/SIC":{"image":"/assets/ic-maps/numata_smart.webp","thumb":"/assets/ic-maps/numata_smart-thumb.webp","source":"https://www.w-nexco.co.jp/_pdf/etc/smartic/numata-up_down.pdf","credit":"NEXCO西日本","sourceLabel":"公式PDF"},"吉備SA/SIC":{"image":"/assets/ic-maps/kibi_smart.webp","thumb":"/assets/ic-maps/kibi_smart-thumb.webp","source":"https://www.w-nexco.co.jp/_pdf/etc/smartic/kibi-up_down.pdf","credit":"NEXCO西日本","sourceLabel":"公式PDF"},"福山SA/SIC":{"image":"/assets/ic-maps/fukuyama_smart.webp","thumb":"/assets/ic-maps/fukuyama_smart-thumb.webp","source":"https://www.w-nexco.co.jp/_pdf/etc/smartic/fukuyama-up_down.pdf","credit":"NEXCO西日本","sourceLabel":"公式PDF"},"大佐SA/SIC":{"image":"/assets/ic-maps/osa_smart.webp","thumb":"/assets/ic-maps/osa_smart-thumb.webp","source":"https://www.w-nexco.co.jp/_pdf/etc/smartic/osa-up_down.pdf","credit":"NEXCO西日本","sourceLabel":"公式PDF"},"湯田温泉PA/SIC":{"image":"/assets/ic-maps/yudaonsen_smart.webp","thumb":"/assets/ic-maps/yudaonsen_smart-thumb.webp","source":"https://www.w-nexco.co.jp/_pdf/etc/smartic/yudaonsen-up_down.pdf","credit":"NEXCO西日本","sourceLabel":"公式PDF"},"夢前BS/SIC":{"image":"/assets/ic-maps/yumesaki_smart.webp","thumb":"/assets/ic-maps/yumesaki_smart-thumb.webp","source":"https://www.city.himeji.lg.jp/sangyo/0000001457.html","credit":"姫路市","sourceLabel":"公式案内ページ"},"小郡IC":{"image":"/assets/ic-maps/ogori_ic.webp","thumb":"/assets/ic-maps/ogori_ic-thumb.webp","source":"https://www.w-nexco.co.jp/search/jct_map/chugoku/pdfs/ogori.pdf","credit":"NEXCO西日本","sourceLabel":"公式PDF"},"三次東IC":{"image":"/assets/jct-maps/miyoshi_higashi.webp","thumb":"/assets/jct-maps/miyoshi_higashi-thumb.webp","source":"https://www.w-nexco.co.jp/search/jct_map/chugoku/pdfs/miyoshi_higashi.pdf","credit":"NEXCO西日本","sourceLabel":"公式PDF"}};
  const normalizeIC=name=>String(name||'').normalize('NFKC').replace(/インターチェンジ/g,'IC').replace(/スマートIC/g,'SIC').replace(/[\s/]/g,'');
  const icNames=new Map();
  for(const [name,info]of Object.entries(icMaps)){
    const type=/SIC$/.test(name)?'SIC':'IC';icNames.set(type+':'+normalizeIC(name),info);
    if(type==='SIC'){
      const base=name.replace(/(?:SA|PA|BS)?\/?SIC$/,'');
      icNames.set('SIC:'+normalizeIC(base+'スマートIC'),info);
      icNames.set('SIC:'+normalizeIC(name.replace(/SIC$/,'スマートIC')),info);
    }
  }
  function lookup(item){
    const name=String(item?.name||'').trim();
    if(item?.type==='JCT'){
      const id=names[name.replace(/JCT$/,'')];if(!id)return null;
      const stem=id.split('/')[1];return {image:'/assets/jct-maps/'+stem+'.webp',thumb:'/assets/jct-maps/'+stem+'-thumb.webp',source:sourceUrl(id),credit:'NEXCO西日本',sourceLabel:'公式PDF'};
    }
    return icNames.get(item?.type+':'+normalizeIC(name))||null;
  }
  const diagrams=new WeakMap();
  let dialog,large,title,source,zoom,scroller,opener,summary,activePopup,localHost,localMap;
  function removeLocal(){if(localMap){localMap.remove();localMap=null;}if(localHost){localHost.hidden=true;localHost.replaceChildren();}}
  function imageError(img,parent){
    img.hidden=true;
    if(!parent.querySelector('.kp-jct-error')){const p=document.createElement('p');p.className='kp-jct-error';p.textContent='画像を読み込めませんでした。公式資料から確認できます。';parent.appendChild(p);}
  }
  function createDialog(){
    dialog=document.createElement('dialog');dialog.className='kp-jct-dialog';dialog.setAttribute('aria-labelledby','kpJctTitle');
    const bar=document.createElement('div');bar.className='kp-jct-toolbar';title=document.createElement('strong');title.id='kpJctTitle';bar.appendChild(title);
    zoom=document.createElement('button');zoom.type='button';zoom.textContent='拡大';zoom.setAttribute('aria-pressed','false');zoom.onclick=()=>{if(localMap){localMap.setZoom(localMap.getZoom()===17?18:17);return;}const active=scroller.classList.toggle('is-enlarged');zoom.textContent=active?'全体表示':'拡大';zoom.setAttribute('aria-pressed',String(active));};bar.appendChild(zoom);
    const close=document.createElement('button');close.type='button';close.textContent='閉じる ×';close.onclick=()=>dialog.close();bar.appendChild(close);dialog.appendChild(bar);
    summary=document.createElement('div');summary.className='kp-jct-summary';dialog.appendChild(summary);
    scroller=document.createElement('div');scroller.className='kp-jct-scroll';large=document.createElement('img');large.decoding='async';large.onerror=()=>imageError(large,scroller);scroller.appendChild(large);localHost=document.createElement('div');localHost.className='kp-jct-local-map';localHost.hidden=true;scroller.appendChild(localHost);dialog.appendChild(scroller);
    source=document.createElement('a');source.className='kp-jct-source';source.target='_blank';source.rel='noopener noreferrer';dialog.appendChild(source);
    dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
    dialog.addEventListener('close',()=>{removeLocal();large.removeAttribute('src');dialog.remove();const popup=activePopup;activePopup=null;if(popup){popup.getElement().style.display='';map.closePopup(popup);}opener?.focus({preventScroll:true});});
    for(const event of ['wheel','touchstart','touchmove','mousedown','dblclick','keydown'])dialog.addEventListener(event,e=>e.stopPropagation());
  }
  function show(item,info,button,popup=null,detail=null){
    if(!dialog)createDialog();
    removeLocal();zoom.hidden=!!info.local;
    activePopup=popup;if(popup)popup.getElement().style.display='none';
    opener=popup?popup._source?.getElement?.():button;title.textContent=item.name+(info.local?' 周辺地図':' 案内図');large.alt=item.name+'の接続道路・方面を示す公式案内図';large.hidden=false;
    summary.replaceChildren(...Array.from(detail?.children||[]).filter(node=>node.tagName!=='STRONG'&&!node.classList.contains('kp-jct-map')).map(node=>node.cloneNode(true)));
    scroller.querySelector('.kp-jct-error')?.remove();scroller.classList.remove('is-enlarged');zoom.textContent='拡大';zoom.setAttribute('aria-pressed','false');
    if(info.local){
      large.hidden=true;large.removeAttribute('src');localHost.hidden=false;
      localHost.setAttribute('aria-label',item.name+'の周辺地図');
      const note=document.createElement('span');note.textContent='周辺地図 · OpenStreetMap（公式案内図未登録）';summary.appendChild(note);
      source.href=info.source;source.textContent='OpenStreetMapで周辺を開く';
    }else{
      large.src=info.image;source.href=info.source;source.textContent='出典：'+info.credit+'・'+info.sourceLabel+'を開く';
    }
    (document.fullscreenElement||document.body).appendChild(dialog);if(!dialog.open)dialog.showModal();scroller.scrollTop=0;scroller.scrollLeft=0;
    if(info.local){
      localMap=L.map(localHost,{rotate:false,minZoom:14,maxZoom:19,scrollWheelZoom:false}).setView(info.point,17);
      L.tileLayer('https://tile.openstreetmap.jp/styles/maptiler-basic-ja/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'}).addTo(localMap);
      L.circleMarker(info.point,{interactive:false,radius:6,color:'#fff',weight:2,fillColor:'#a43425',fillOpacity:1}).addTo(localMap);
    }
  }
  function append(root,item){
    let info=lookup(item);
    if(!info){
      const point=[Number(root.dataset.facilityLat),Number(root.dataset.facilityLng)];
      if(!['IC','SIC','JCT'].includes(item.type)||!point.every(Number.isFinite)||Math.abs(point[0])>90||Math.abs(point[1])>180)return;
      info={local:true,point,source:'https://www.openstreetmap.org/#map=17/'+point.join('/')};
    }
    const section=document.createElement('section');section.className='kp-jct-map';section.setAttribute('aria-label',item.name+' 案内図');
    const button=document.createElement('button');button.type='button';button.className='kp-jct-preview';button.setAttribute('aria-label',item.name+'の案内図を拡大');
    if(!info.local){const img=document.createElement('img');img.src=info.thumb;img.alt=item.name+' 公式案内図';img.loading='lazy';img.decoding='async';img.width=240;img.height=170;img.onerror=()=>imageError(img,button);button.appendChild(img);}
    const caption=document.createElement('span');caption.textContent=info.local?'周辺地図を見る':'案内図を拡大';button.appendChild(caption);button.onclick=()=>show(item,info,button);section.appendChild(button);
    const link=document.createElement('a');link.href=info.source;link.target='_blank';link.rel='noopener noreferrer';link.className='kp-jct-source';link.textContent=info.local?'地図：OpenStreetMap':'出典：'+info.credit+'（'+info.sourceLabel+'）';section.appendChild(link);root.appendChild(section);
    diagrams.set(root,{item,info,button});
  }
  // Selecting a supported IC/JCT opens the large drawing immediately.
  map.on('popupopen',event=>{
    const root=event.popup.getElement()?.querySelector('.kp-facility-detail'),entry=root&&diagrams.get(root);
    if(entry)show(entry.item,entry.info,entry.button,event.popup,root);
  });
  map.on('popupclose',event=>{if(event.popup===activePopup){event.popup.getElement().style.display='';activePopup=null;if(dialog?.open)dialog.close();}});
  window.KPMAPJunctionMaps={append};
})();
