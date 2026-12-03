const assert=require('node:assert/strict'),profile=require('./pin-rendering-profile.cjs');
profile().then(result=>{
 assert.equal(result.phone.intervals,0,'Phone-only edits do not rebuild regulation section geometry');
 assert(result.phone.overlayWrites<250&&result.phone.rulerWrites<300,'Phone edits update only affected point nodes');
 assert.equal(result.focus.intervals,0);assert(result.focus.overlayWrites<100&&result.focus.rulerWrites<60,'Field focus retains section/label nodes');
 assert.deepEqual(result.unchangedView,{projectionCalls:0,overlayWrites:0,rulerWrites:0},'Unchanged map movement events do not redraw PIN geometry');
 console.log('PASS: PIN rendering work counters',JSON.stringify(result));
}).catch(error=>{console.error(error);process.exitCode=1;});
