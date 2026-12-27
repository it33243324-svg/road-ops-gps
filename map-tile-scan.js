(function(root,factory){
  'use strict';
  const attach=factory();
  if(typeof module!=='undefined'&&module.exports){module.exports=attach;return;}
  if(typeof map==='undefined'||typeof L==='undefined')return;
  const layers=new Map(),container=map.getContainer();
  container.classList.add('kpmap-tile-scan');
  function add({layer}){
    // The aerial layer already has the normal map as its fallback.
    if(layer instanceof L.TileLayer&&layer.options.pane==='tilePane'&&!layers.has(layer))layers.set(layer,attach(layer,root,L));
  }
  function remove({layer}){layers.get(layer)?.();layers.delete(layer);}
  map.eachLayer(layer=>add({layer}));map.on('layeradd',add).on('layerremove',remove);
  map.once('unload',()=>{
    container.classList.remove('kpmap-tile-scan');
    map.off('layeradd',add).off('layerremove',remove);
    for(const dispose of layers.values())dispose();
    layers.clear();
  });
})(typeof window==='undefined'?globalThis:window,function(){
  'use strict';
  return function attach(layer,root,L){
    const map=layer._map,doc=root.document,active=new Map();
    const motion=root.matchMedia?.('(prefers-reduced-motion: reduce)');
    let revealing=0;
    const clear=tile=>{
      const item=active.get(tile);if(!item)return;
      active.delete(tile);
      if(item.timer){revealing--;root.clearTimeout(item.timer);}
      item.el.remove();
    };
    const clearAll=()=>{for(const tile of active.keys())clear(tile);};
    function hasFallback(coords,batch){
      // Never paint grey over retained imagery, even if it only covers part of
      // this tile. Either an ancestor or a descendant can cover it.
      const eligible=({coords:c,el})=>c.z!==coords.z&&el.classList.contains('leaflet-tile-loaded')&&el.naturalWidth;
      // A sync pass only visits the current tile zoom. Never carry its list
      // of loaded fallback tiles across asynchronous load or unload events.
      const tiles=batch?(batch.fallbacks??=batch.tiles.filter(eligible)):Object.values(layer._tiles);
      return tiles.some(tile=>{
        if(!batch&&!eligible(tile))return false;
        const c=tile.coords;
        const scale=2**(coords.z-c.z),x=c.x*scale,y=c.y*scale;
        return x<coords.x+1&&x+scale>coords.x&&y<coords.y+1&&y+scale>coords.y;
      });
    }
    function visibleRange(){
      return layer._pxBoundsToTileRange(layer._getTiledPixelBounds(map.getCenter()));
    }
    function inView(coords,batch){
      if(coords.z!==layer._tileZoom)return false;
      return (batch?(batch.range??=visibleRange()):visibleRange()).contains(coords);
    }
    function pending({tile,coords},batch){
      if(doc.hidden||map._animatingZoom||active.has(tile)||!tile.parentNode||
         tile.classList.contains('leaflet-tile-loaded')||!inView(coords,batch)||hasFallback(coords,batch))return;
      const position=L.DomUtil.getPosition(tile);if(!position)return;
      const size=layer.getTileSize(),el=doc.createElement('div');
      el.className='kpmap-tile-scan-overlay';el.setAttribute('aria-hidden','true');
      el.style.width=size.x+'px';el.style.height=size.y+'px';
      L.DomUtil.setPosition(el,position);
      active.set(tile,{el,coords,timer:0});
      tile.parentNode.appendChild(el);
    }
    function loaded({tile,coords}){
      const item=active.get(tile);
      // Cached or immediately loaded images that never showed a placeholder
      // should never flash an overlay on top of a visible image.
      if(!item||item.timer)return;
      if(doc.hidden||motion?.matches||map._animatingZoom||!tile.naturalWidth||
         !inView(coords)||hasFallback(coords)||revealing>=(map.getSize().x<=600?6:12)){
        clear(tile);return;
      }
      const finish=()=>clear(tile);
      item.el.addEventListener('animationend',finish,{once:true});
      item.timer=root.setTimeout(finish,700);
      revealing++;
      item.el.classList.add('is-revealing');
    }
    function sync(){
      if(doc.hidden||map._animatingZoom)return;
      const batch={tiles:Object.values(layer._tiles)};
      for(const [tile,{coords}] of active)if(!inView(coords,batch)||hasFallback(coords,batch))clear(tile);
      for(const {el,coords} of batch.tiles)pending({tile:el,coords},batch);
    }
    function visibility(){if(doc.hidden)clearAll();else sync();}
    function preference(){for(const [tile,item] of active)if(item.timer)clear(tile);}
    function obsolete({tile}){clear(tile);}
    layer.on('tileloadstart',pending).on('tileload',loaded).on('tileunload tileabort',obsolete);
    map.on('zoomstart',clearAll).on('moveend zoomend resize rotateend',sync);
    doc.addEventListener('visibilitychange',visibility);
    motion?.addEventListener?.('change',preference);
    sync();
    return ()=>{
      clearAll();layer.off('tileloadstart',pending).off('tileload',loaded).off('tileunload tileabort',obsolete);
      map.off('zoomstart',clearAll).off('moveend zoomend resize rotateend',sync);
      doc.removeEventListener('visibilitychange',visibility);
      motion?.removeEventListener?.('change',preference);
    };
  };
});
