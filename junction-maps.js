(()=>{
  // Verified official diagrams only. Unmatched facilities keep their ordinary details.
  const names={播磨:'kansai/harima',岡山:'chugoku/okayama',倉敷:'chugoku/kurashiki',尾道:'chugoku/onomichi',高屋:'chugoku/takaya',広島:'chugoku/hiroshima',廿日市:'chugoku/hatsukaichi',山口:'chugoku/yamaguchi',宍粟:'kansai/shiso',佐用:'kansai/sayo',落合:'chugoku/ochiai',北房:'chugoku/hokubou',三次東:'chugoku/miyoshi_higashi',千代田:'chugoku/chiyoda',広島北:'chugoku/hiroshima_kita',美祢東:'chugoku/mine_higashi',下関:'chugoku/shimonoseki'};
  const sourceUrl=id=>{const [region,stem]=id.split('/');return 'https://www.w-nexco.co.jp/search/jct_map/'+region+'/pdfs/'+stem+'.pdf';};
  const icMaps={
    hiroshimaHigashi:{image:'/assets/ic-maps/hiroshima_higashi.webp',thumb:'/assets/ic-maps/hiroshima_higashi-thumb.webp',source:'https://www.w-nexco.co.jp/search/jct_map/chugoku/pdfs/hiroshima_higashi.pdf',credit:'NEXCO西日本',sourceLabel:'公式PDF'},
    miyajima:{image:'/assets/ic-maps/miyajima_smart.webp',thumb:'/assets/ic-maps/miyajima_smart-thumb.webp',source:'https://www.city.hatsukaichi.hiroshima.jp/soshiki/40/75267.html',credit:'廿日市市',sourceLabel:'公式案内ページ'}
  };
  function lookup(item){
    const name=String(item?.name||'').trim();
    if(item?.type==='JCT'){
      const id=names[name.replace(/JCT$/,'')];if(!id)return null;
      const stem=id.split('/')[1];return {image:'/assets/jct-maps/'+stem+'.webp',thumb:'/assets/jct-maps/'+stem+'-thumb.webp',source:sourceUrl(id),credit:'NEXCO西日本',sourceLabel:'公式PDF'};
    }
    if(item?.type==='IC'&&name==='広島東IC')return icMaps.hiroshimaHigashi;
    if(item?.type==='SIC'&&['宮島SA/SIC','宮島SASIC','宮島スマートIC','宮島SAスマートIC'].includes(name))return icMaps.miyajima;
    return null;
  }
  const diagrams=new WeakMap();
  let dialog,large,title,source,zoom,scroller,opener;
  function imageError(img,parent){
    img.hidden=true;
    if(!parent.querySelector('.kp-jct-error')){const p=document.createElement('p');p.className='kp-jct-error';p.textContent='画像を読み込めませんでした。公式資料から確認できます。';parent.appendChild(p);}
  }
  function createDialog(){
    dialog=document.createElement('dialog');dialog.className='kp-jct-dialog';dialog.setAttribute('aria-labelledby','kpJctTitle');
    const bar=document.createElement('div');bar.className='kp-jct-toolbar';title=document.createElement('strong');title.id='kpJctTitle';bar.appendChild(title);
    zoom=document.createElement('button');zoom.type='button';zoom.textContent='拡大';zoom.setAttribute('aria-pressed','false');zoom.onclick=()=>{const active=scroller.classList.toggle('is-enlarged');zoom.textContent=active?'全体表示':'拡大';zoom.setAttribute('aria-pressed',String(active));};bar.appendChild(zoom);
    const close=document.createElement('button');close.type='button';close.textContent='閉じる ×';close.onclick=()=>dialog.close();bar.appendChild(close);dialog.appendChild(bar);
    scroller=document.createElement('div');scroller.className='kp-jct-scroll';large=document.createElement('img');large.decoding='async';large.onerror=()=>imageError(large,scroller);scroller.appendChild(large);dialog.appendChild(scroller);
    source=document.createElement('a');source.className='kp-jct-source';source.target='_blank';source.rel='noopener noreferrer';dialog.appendChild(source);
    dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
    dialog.addEventListener('close',()=>{large.removeAttribute('src');dialog.remove();opener?.focus({preventScroll:true});});
    for(const event of ['wheel','touchstart','touchmove','mousedown','dblclick','keydown'])dialog.addEventListener(event,e=>e.stopPropagation());
  }
  function show(item,info,button){
    if(!dialog)createDialog();
    opener=button;title.textContent=item.name+' 案内図';large.alt=item.name+'の接続道路・方面を示す公式案内図';large.hidden=false;
    scroller.querySelector('.kp-jct-error')?.remove();scroller.classList.remove('is-enlarged');zoom.textContent='拡大';zoom.setAttribute('aria-pressed','false');
    large.src=info.image;source.href=info.source;source.textContent='出典：'+info.credit+'・'+info.sourceLabel+'を開く';
    (document.fullscreenElement||document.body).appendChild(dialog);if(!dialog.open)dialog.showModal();scroller.scrollTop=0;scroller.scrollLeft=0;
  }
  function append(root,item){
    const info=lookup(item);if(!info)return;
    const section=document.createElement('section');section.className='kp-jct-map';section.setAttribute('aria-label',item.name+' 案内図');
    const button=document.createElement('button');button.type='button';button.className='kp-jct-preview';button.setAttribute('aria-label',item.name+'の案内図を拡大');
    const img=document.createElement('img');img.src=info.thumb;img.alt=item.name+' 公式案内図';img.loading='lazy';img.decoding='async';img.width=240;img.height=170;img.onerror=()=>imageError(img,button);button.appendChild(img);
    const caption=document.createElement('span');caption.textContent='案内図を拡大';button.appendChild(caption);button.onclick=()=>show(item,info,button);section.appendChild(button);
    const link=document.createElement('a');link.href=info.source;link.target='_blank';link.rel='noopener noreferrer';link.className='kp-jct-source';link.textContent='出典：'+info.credit+'（'+info.sourceLabel+'）';section.appendChild(link);root.appendChild(section);
    diagrams.set(root,{item,info,button});
  }
  // Selecting a supported IC/JCT opens the large drawing immediately.
  map.on('popupopen',event=>{
    const root=event.popup.getElement()?.querySelector('.kp-facility-detail'),entry=root&&diagrams.get(root);
    if(entry)show(entry.item,entry.info,entry.button);
  });
  window.KPMAPJunctionMaps={append};
})();
