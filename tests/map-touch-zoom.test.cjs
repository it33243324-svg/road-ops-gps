const assert = require('node:assert/strict');
const harness = require('./app-harness.cjs');
const wait = (ms = 40) => new Promise(resolve => setTimeout(resolve, ms));

(async () => {
  const app = await harness('dist', {width:390, height:844});
  const {window:w, map} = app, el = map.getContainer();
  try {
    let now = 1000;
    w.performance.now = () => now;
    map.touchZoom.enable();
    map.setView([34.447,132.50], 13, {animate:false});
    map.setBearing(37);
    const coords = (x, y, identifier = 0) => ({identifier,clientX:x,clientY:y,pageX:x,pageY:y,target:el});
    function touch(type, points, changed = points, target = el) {
      now += 20;
      const e = new w.Event(type,{bubbles:true,cancelable:true});
      Object.assign(e,{touches:points,changedTouches:changed});
      target.dispatchEvent(e);
      return e;
    }
    const at = coords(250,210);
    function tap(target = el) {
      touch('touchstart',[at],[at],target);
      assert.equal(touch('touchend',[],[at],target).defaultPrevented,false);
    }
    function dragStart() {tap();assert.ok(touch('touchstart',[at]).defaultPrevented);}
    const lifecycle = [];
    map.on('zoomstart zoomend dragstart', e => lifecycle.push(e.type));
    const anchor = map.containerPointToLatLng(w.L.point(at.clientX,at.clientY));
    dragStart();
    const down = coords(250,310);
    assert.ok(touch('touchmove',[down]).defaultPrevented);
    await wait();
    assert.ok(map.getZoom() > 13.8);
    assert.ok(map.latLngToContainerPoint(anchor).distanceTo(w.L.point(250,210)) < 3);
    assert.ok(touch('touchend',[],[down]).defaultPrevented);
    assert.deepEqual(lifecycle,['zoomstart','zoomend']);

    const raised = map.getZoom();
    dragStart();
    const up = coords(250,110);
    touch('touchmove',[up]);
    // Finishing before the next frame must still apply the last finger position.
    touch('touchcancel',[],[up]);
    assert.ok(map.getZoom() < raised-.8);
    assert.deepEqual(lifecycle,['zoomstart','zoomend','zoomstart','zoomend']);

    const zoom = map.getZoom();
    dragStart();
    let doubleTap = 0;
    map.once('dblclick', () => doubleTap++);
    assert.equal(touch('touchend',[],[at]).defaultPrevented,true);
    assert.equal(doubleTap,1);
    await wait(350);
    assert.ok(map.getZoom()>zoom+.8);
    const afterTap = map.getZoom();
    const control = el.querySelector('.map-tool');
    tap(control);
    touch('touchstart',[at],[at],control);
    assert.equal(touch('touchmove',[down],[down],control).defaultPrevented,false);
    touch('touchend',[],[down],control);
    assert.equal(map.getZoom(),afterTap);

    const left = coords(222,210), right = coords(278,210,1);
    assert.ok(touch('touchstart',[left,right]).defaultPrevented);
    const farLeft = coords(180,210), farRight = coords(320,210,1);
    touch('touchmove',[farLeft,farRight]);
    await wait();
    assert.ok(map.getZoom()>afterTap+.7);
    touch('touchend',[],[farLeft,farRight]);
    assert.deepEqual(app.errors,[]);
    console.log('PASS one-finger touch zoom: both directions, rotated anchor, lifecycle, cancellation, native tap and pinch handoff');
  } finally { app.close(); }
})().catch(e => {console.error(e);process.exitCode=1;});
