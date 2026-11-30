// Leaflet 1.9.4 Canvas.onAdd invokes Renderer.onAdd without a map argument.
// leaflet-rotate 0.3.0 expects that argument; use the already assigned layer map.
(() => {
  const add = L.Renderer.prototype.onAdd;
  L.Renderer.prototype.onAdd = function (map) { return add.call(this, map || this._map); };
})();

// Fractional zoom/rotation can expose antialiased edges between raster tiles.
// Give the image a 1px overlap while retaining the original 256px geographic
// grid; never enlarge tileSize, which would change the requested map coverage.
// Normal blending prevents Leaflet's plus-lighter rule from adding the overlap
// into a bright seam (Leaflet/Leaflet#3575 and #10471).
(() => {
  const initTile = L.TileLayer.prototype._initTile;
  if (initTile._kpmapSeamSafe) return;
  function initSeamSafeTile(tile) {
    initTile.call(this, tile);
    if (tile.tagName !== 'IMG') return;
    const size = this.getTileSize();
    tile.style.width = size.x + 1 + 'px';
    tile.style.height = size.y + 1 + 'px';
    tile.style.mixBlendMode = 'normal';
  }
  initSeamSafeTile._kpmapSeamSafe = true;
  L.TileLayer.include({ _initTile: initSeamSafeTile });
})();
