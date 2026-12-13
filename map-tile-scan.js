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
    const clear=tile=>{
      const item=active.get(tile);if(!item)return;
      active.delete(tile);root.clearTimeout(item.timer);item.el.remove();
    };
    const clearAll=()=>{for(const tile of active.keys())clear(tile);};
    function hasFallback(coords){
      // Never paint grey over retained imagery, even if it only covers part of
      // this tile. Either an ancestor or a descendant can cover it.
      return Object.values(layer._tiles).some(({coords:c,el})=>{
        if(c.z===coords.z||!el.classList.contains('leaflet-tile-loaded')||!el.naturalWidth)return false;
        const scale=2**(coords.z-c.z),x=c.x*scale,y=c.y*scale;
        return x<coords.x+1&&x+scale>coords.x&&y<coords.y+1&&y+scale>coords.y;
      });
    }
    function loaded({tile,coords}){
      if(doc.hidden||motion?.matches||map._animatingZoom||coords.z!==layer._tileZoom||!tile.parentNode||!tile.naturalWidth||
         active.has(tile)||active.size>=(map.getSize().x<=600?6:12))return;
      const range=layer._pxBoundsToTileRange(layer._getTiledPixelBounds(map.getCenter()));
      if(!range.contains(coords)||hasFallback(coords))return;
      const position=L.DomUtil.getPosition(tile);if(!position)return;
      const size=layer.getTileSize(),el=doc.createElement('div');
      el.className='kpmap-tile-scan-overlay';el.setAttribute('aria-hidden','true');
      el.style.width=size.x+'px';el.style.height=size.y+'px';
      L.DomUtil.setPosition(el,position);
      const finish=()=>clear(tile);
      el.addEventListener('animationend',finish,{once:true});
      active.set(tile,{el,timer:root.setTimeout(finish,550)});
      tile.parentNode.appendChild(el);
    }
    function obsolete({tile}){clear(tile);}
    layer.on('tileload',loaded).on('tileunload tileabort',obsolete);
    map.on('zoomstart',clearAll);
    doc.addEventListener('visibilitychange',clearAll);
    motion?.addEventListener?.('change',clearAll);
    return ()=>{
      clearAll();layer.off('tileload',loaded).off('tileunload tileabort',obsolete);
      map.off('zoomstart',clearAll);doc.removeEventListener('visibilitychange',clearAll);
      motion?.removeEventListener?.('change',clearAll);
    };
  };
});
