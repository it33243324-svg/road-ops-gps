(function(root,factory){
  'use strict';
  const attach=factory();
  if(typeof module!=='undefined'&&module.exports){module.exports=attach;return;}
  if(typeof map==='undefined'||typeof L==='undefined')return;
  const layers=new Map();
  function added(event){const layer=event.layer;if(layer instanceof L.TileLayer&&!layers.has(layer))layers.set(layer,attach(layer,root));}
  function removed(event){layers.get(event.layer)?.();layers.delete(event.layer);}
  map.eachLayer(layer=>added({layer}));
  map.on('layeradd',added).on('layerremove',removed);
  map.on('unload',()=>{for(const dispose of layers.values())dispose();layers.clear();});
})(typeof window==='undefined'?globalThis:window,function(){
  'use strict';
  // Leaflet 1.9.4 retains failed images as loaded cache entries. Refill only
  // failed/stalled visible coordinates, preserving successful tiles and URLs.
  const delays=[1200,4000],timeout=15000;
  return function attach(layer,root){
    const map=layer._map,doc=root.document,records=new Map();
    let timer=0,moving=false,disposed=false,replacing=false;
    const now=()=>root.Date.now();
    const usable=()=>!disposed&&layer._map===map&&!doc.hidden&&root.navigator.onLine!==false&&!moving&&!replacing;
    const key=coords=>layer._tileCoordsToKey(coords);
    const current=record=>layer._tiles?.[record.key]?.el===record.tile;
    function cancel(){if(timer)root.clearTimeout(timer);timer=0;}
    function visibleRange(){
      if(!layer._map||layer._tileZoom===undefined)return null;
      return layer._pxBoundsToTileRange(layer._getTiledPixelBounds(map.getCenter()));
    }
    function visible(record,range){return range&&record.coords.z===layer._tileZoom&&range.contains(record.coords);}
    function schedule(){
      cancel();if(!usable())return;
      const range=visibleRange();let due=Infinity;
      for(const record of records.values()){
        if(!current(record)){records.delete(record.key);continue;}
        if(record.attempts<delays.length&&visible(record,range))due=Math.min(due,record.due);
      }
      if(Number.isFinite(due))timer=root.setTimeout(retry,Math.max(0,due-now()));
    }
    function start(event){
      const id=key(event.coords),previous=records.get(id);
      const record={key:id,coords:event.coords,tile:event.tile,attempts:previous?.tile===null?previous.attempts:0,failed:false,due:now()+timeout};
      records.set(id,record);schedule();
    }
    function failed(event){
      const record=records.get(key(event.coords));
      if(!record||record.tile!==event.tile)return;
      record.failed=true;record.due=now()+(delays[record.attempts]||delays.at(-1));schedule();
    }
    function finished(event){
      const record=records.get(key(event.coords));
      if(record?.tile===event.tile)records.delete(record.key);
      schedule();
    }
    function retry(){
      timer=0;if(!usable())return;
      const range=visibleRange(),at=now();let changed=false;
      replacing=true;
      try{for(const record of records.values()){
        if(!current(record)){records.delete(record.key);continue;}
        if(record.attempts>=delays.length||record.due>at||!visible(record,range))continue;
        // Nulling the old image first protects this retry budget from the
        // synchronous tileunload event emitted by Leaflet's removal method.
        record.attempts++;record.tile=null;
        layer._removeTile(record.key);changed=true;
      }
      if(changed)layer._update();
      }finally{replacing=false;}
      schedule();
    }
    function pause(){moving=true;cancel();}
    function settled(){moving=false;schedule();}
    function resume(){
      if(doc.hidden){cancel();return;}
      for(const record of records.values())record.due=now()+(record.failed?delays[0]:timeout);
      schedule();
    }
    function online(){
      for(const record of records.values()){record.attempts=0;record.due=now()+(record.failed?delays[0]:timeout);}
      schedule();
    }
    layer.on('tileloadstart',start).on('tileerror',failed).on('tileload tileunload tileabort',finished);
    map.on('movestart zoomstart',pause).on('moveend zoomend rotateend resize',settled);
    doc.addEventListener('visibilitychange',resume);
    root.addEventListener('online',online);root.addEventListener('offline',cancel);
    // The initial map tiles were created before this script ran.
    for(const tile of Object.values(layer._tiles||{})){
      if(tile.el.classList.contains('leaflet-tile-loaded'))continue;
      const event={tile:tile.el,coords:tile.coords};start(event);
      if(tile.el.complete&&!tile.el.naturalWidth)failed(event);
    }
    return function dispose(){
      disposed=true;cancel();records.clear();
      layer.off('tileloadstart',start).off('tileerror',failed).off('tileload tileunload tileabort',finished);
      map.off('movestart zoomstart',pause).off('moveend zoomend rotateend resize',settled);
      doc.removeEventListener('visibilitychange',resume);
      root.removeEventListener('online',online);root.removeEventListener('offline',cancel);
    };
  };
});
