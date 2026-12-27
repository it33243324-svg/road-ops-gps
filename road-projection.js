// Share exact projected geometry between the road's casing/color/selection
// strokes. Keep Leaflet's clipping, simplification and per-stroke bounds intact.
(() => {
  // Leaflet 1.9.4 repaints synchronously on moveend. Its _redraw clears
  // the frame ID without cancelling a previously scheduled paint, which
  // can then run twice or outlive the canvas on map.remove().
  const Canvas = L.Canvas.extend({
    _updatePaths() {
      if (!this._postponeUpdatePaths) L.Util.cancelAnimFrame(this._redrawRequest);
      return L.Canvas.prototype._updatePaths.call(this);
    }
  });
  window.KPMAPCanvas = options => L.Browser.canvas ? new Canvas(options) : null;
  const states = new WeakMap();
  const base = L.Polyline.prototype;
  const Road = L.Polyline.extend({
    initialize(points, options) {
      this._kpmapProjectionKey = points;
      base.initialize.call(this, points, options);
    },
    setLatLngs(points) {
      // Public geometry edits isolate this stroke from previously shared data.
      this._kpmapProjectionKey = {};
      return base.setLatLngs.call(this, points);
    },
    addLatLng(point, ring) {
      this._kpmapProjectionKey = {};
      return base.addLatLng.call(this, point, ring);
    },
    setRoadWeight(weight) {
      if (weight === this.options.weight) return this;
      // Canvas reads the weight directly on paint. No pixels were painted for
      // a deferred road, so avoid adding its distant box to the dirty region.
      if (!this._kpmapDeferred || !(this._renderer instanceof L.Canvas) ||
          this._parts?.length || !this._map) return this.setStyle({weight});
      this.options.weight = weight;
      this._updateBounds();
      // A thicker casing can be the first part of this road to enter view.
      if (this._pxBounds.intersects(this._renderer._bounds)) this.redraw();
      return this;
    },
    _project() {
      const map = this._map, origin = map.getPixelOrigin(), zoom = map.getZoom();
      let state = states.get(map);
      if (!state || state.zoom !== zoom || state.x !== origin.x || state.y !== origin.y) {
        state = {zoom, x: origin.x, y: origin.y, paths: new WeakMap()};
        states.set(map, state);
      }
      this._kpmapDeferred = false;
      let cached = state.paths.get(this._kpmapProjectionKey);
      // On this map, layer pixels before rotation are Web Mercator. X and Y
      // are monotone in longitude and latitude, so two corners give exactly
      // the same rounded pixel bounds as projecting every vertex.
      const cull = this.options.kpmapCull && !this.options.noClip &&
        map.options.crs === L.CRS.EPSG3857 && this._renderer._bounds && this._bounds.isValid();
      if (cull && !cached) {
        const bounds = L.bounds(map.latLngToLayerPoint(this._bounds.getNorthWest()),
          map.latLngToLayerPoint(this._bounds.getSouthEast()));
        cached = {bounds, rings: null};
        state.paths.set(this._kpmapProjectionKey, cached);
      }
      if (cached?.rings) {
        // An independent outer array also keeps noClip/simplification changes
        // on one stroke from replacing the ring arrays of another stroke.
        this._rings = cached.rings.slice();
        this._rawPxBounds = cached.bounds;
        this._updateBounds();
        return;
      }
      if (cull) {
        this._rawPxBounds = cached.bounds;
        this._updateBounds();
        if (!this._pxBounds.intersects(this._renderer._bounds)) {
          this._kpmapDeferred = true;
          this._rings = [];
          return;
        }
      }
      base._project.call(this);
      state.paths.set(this._kpmapProjectionKey, {
        rings: this._rings.slice(), bounds: this._rawPxBounds
      });
    },
    _clipPoints() {
      // A pan can change renderer bounds without a zoom or another _project.
      // Materialize before Leaflet clips, including lines crossing both edges.
      if (this._kpmapDeferred && this._pxBounds.intersects(this._renderer._bounds)) this._project();
      base._clipPoints.call(this);
    }
  });
  window.KPMAPRoadPolyline = (points, options) => new Road(points, options);
})();
