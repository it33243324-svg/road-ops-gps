const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM } = require('jsdom');

const dom = new JSDOM('<div id="m"></div>', { runScripts: 'outside-only', pretendToBeVisual: true });
const w = dom.window;
Object.defineProperties(w.HTMLElement.prototype, {
  clientWidth: { get: () => 900 }, clientHeight: { get: () => 700 }
});
w.eval(fs.readFileSync(require.resolve('leaflet/dist/leaflet.js'), 'utf8'));
w.eval(fs.readFileSync('vendor/leaflet-rotate-0.3.0.js', 'utf8'));
const compatibility = fs.readFileSync('map-rotation-compat.js', 'utf8');
w.eval(compatibility);
// Re-execution must not stack additional image overlap.
w.eval(compatibility);
const L = w.L;
L.Browser.any3d = true;
const map = L.map(w.document.getElementById('m'), {
  zoomSnap: .1, rotate: true, zoomControl: false, attributionControl: false,
  fadeAnimation: false, zoomAnimation: false, rotateControl: false
}).setView([34.43, 132.4], 12.6);
const tiles = L.tileLayer('https://tiles.invalid/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(map);

for (const zoom of [12.4, 12.6, 13.1, 16]) {
  map.setZoom(zoom, { animate: false });
  for (const bearing of [0, 32, 180]) {
    map.setBearing(bearing);
    assert.equal(tiles.getTileSize().x, 256, 'Geographic tile size must remain unchanged');
    const entries = Object.values(tiles._tiles);
    assert(entries.length > 0);
    for (const { el, coords } of entries) {
      assert.equal(el.style.width, '257px');
      assert.equal(el.style.height, '257px');
      assert.equal(el.style.mixBlendMode, 'normal');
      assert.equal(el.src, `https://tiles.invalid/${coords.z}/${coords.x}/${coords.y}.png`);
    }
    const coord = entries[0].coords;
    const right = L.point(coord.x + 1, coord.y); right.z = coord.z;
    const below = L.point(coord.x, coord.y + 1); below.z = coord.z;
    assert.equal(tiles._getTilePos(right).x - tiles._getTilePos(coord).x, 256);
    assert.equal(tiles._getTilePos(below).y - tiles._getTilePos(coord).y, 256);
  }
}
const large = L.tileLayer('https://tiles.invalid/{z}/{x}/{y}.png', { tileSize: 512 });
const image = w.document.createElement('img'); large._initTile(image);
assert.equal(image.style.width, '513px', 'Respect non-default raster tile size');
const canvas = w.document.createElement('canvas');
new L.GridLayer()._initTile(canvas);
assert.equal(canvas.style.width, '256px', 'Canvas/custom GridLayers are unaffected');
assert.equal(canvas.style.mixBlendMode, '');
map.remove(); dom.window.close();
console.log('PASS: raster tile overlap with unchanged tile requests/grid at fractional zoom and rotated bearings');
