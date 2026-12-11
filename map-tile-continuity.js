(function(root,factory){
  'use strict';
  const attach=factory();
  if(typeof module!=='undefined'&&module.exports){module.exports=attach;return;}
  if(typeof map==='undefined'||typeof L==='undefined')return;
  const layers=new Map();
  function added(event){const layer=event.layer;if(layer instanceof L.TileLayer&&!layers.has(layer))layers.set(layer,attach(layer,root));}
  function removed(event){layers.get(event.layer)?.();layers.delete(event.layer);}
  map.eachLayer(layer=>added({layer}));map.on('layeradd',added).on('layerremove',removed);
  map.on('unload',()=>{for(const dispose of layers.values())dispose();layers.clear();});
})(typeof window==='undefined'?globalThis:window,function(){
  'use strict';
  return function attach(layer,root){
    const map=layer._map,doc=root.document;
    const original={invalidate:layer._invalidateAll,prune:layer._pruneTiles,remove:layer._removeTile};
    const crs=map.options.crs;
    let pruning=false,keep=new Set(),frame=0,disposed=false;
    const ready=tile=>tile.el.classList.contains('leaflet-tile-loaded');
    function fallbacks(){
      const selected=new Set();if(!map||layer._tileZoom===undefined)return selected;
      const zoom=layer._tileZoom,range=layer._pxBoundsToTileRange(layer._getTiledPixelBounds(map.getCenter())),center=range.getCenter();
      const rows=[];
      for(const [key,tile]of Object.entries(layer._tiles||{})){
        const c=tile.coords;if(c.z===zoom||!ready(tile))continue;
        const scale=2**(zoom-c.z),left=c.x*scale,top=c.y*scale;
        if(left>=range.max.x+1||left+scale<=range.min.x||top>=range.max.y+1||top+scale<=range.min.y)continue;
        rows.push({key,zoom:c.z,distance:Math.hypot(left+scale/2-center.x,top+scale/2-center.y)});
      }
      // One overview plus the closest other scale: preserve geographic imagery,
      // without fetching adjacent/offscreen tiles or keeping every zoom level.
      const levels=[...new Set(rows.map(t=>t.zoom))].sort((a,b)=>a-b);if(!levels.length)return selected;
      const overview=levels[0],near=levels.filter(z=>z!==overview).sort((a,b)=>Math.abs(a-zoom)-Math.abs(b-zoom))[0];
      const limit=map.getSize().x<=600?32:64;
      rows.filter(t=>t.zoom===overview||t.zoom===near).sort((a,b)=>Number(b.zoom===overview)-Number(a.zoom===overview)||a.distance-b.distance).slice(0,limit).forEach(t=>selected.add(t.key));
      return selected;
    }
    function remove(key){
      if(pruning&&keep.has(key)){const tile=this._tiles[key];if(tile)tile.retain=true;return;}
      return original.remove.call(this,key);
    }
    function prune(){
      keep=fallbacks();
      for(const key of keep){const tile=this._tiles[key];tile.active=true;if(tile.el.style.opacity!=='1')tile.el.style.opacity='1';}
      pruning=true;
      try{return original.prune.call(this);}finally{pruning=false;keep.clear();}
    }
    function invalidate(){
      // Leaflet's nonanimated zoom resets normally discard every loaded tile.
      // Existing level origins can instead be transformed by _setZoomTransforms.
      if(!disposed&&this._map===map&&map.options.crs===crs&&Object.values(this._tiles||{}).some(ready)){
        if(!map._committingRotatePan)this._tileZoom=undefined;
        return;
      }
      return original.invalidate.call(this);
    }
    function refresh(){
      frame=0;if(disposed||!layer._map||doc.hidden||root.navigator.onLine===false||map._animatingZoom)return;
      const expected=layer._clampZoom(Math.round(map.getZoom()));
      if(layer._tileZoom!==expected)layer._setView(map.getCenter(),map.getZoom());else layer._update();
      if(!layer._noPrune)layer._pruneTiles();
    }
    function schedule(){if(!frame&&!disposed&&!doc.hidden)frame=root.requestAnimationFrame(refresh);}
    function visibility(){if(doc.hidden){if(frame)root.cancelAnimationFrame(frame);frame=0;}else schedule();}
    layer._removeTile=remove;layer._pruneTiles=prune;layer._invalidateAll=invalidate;
    // Leaflet subscribed this callback before attach; replace that exact binding.
    map.off('viewprereset',original.invalidate,layer).on('viewprereset',invalidate,layer);
    map.on('moveend zoomend resize rotateend',schedule);doc.addEventListener('visibilitychange',visibility);root.addEventListener('online',schedule);
    return function dispose(){
      disposed=true;if(frame)root.cancelAnimationFrame(frame);frame=0;keep.clear();
      map.off('moveend zoomend resize rotateend',schedule);map.off('viewprereset',invalidate,layer);
      if(layer._map===map&&map.hasLayer(layer))map.on('viewprereset',original.invalidate,layer);
      doc.removeEventListener('visibilitychange',visibility);root.removeEventListener('online',schedule);
      if(layer._removeTile===remove)layer._removeTile=original.remove;
      if(layer._pruneTiles===prune)layer._pruneTiles=original.prune;
      if(layer._invalidateAll===invalidate)layer._invalidateAll=original.invalidate;
    };
  };
});
