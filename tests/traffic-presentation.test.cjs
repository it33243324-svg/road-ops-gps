const assert = require('node:assert/strict');
const p = require('../traffic-presentation.js');
const point = [34.45,132.72];
const event = (category, km, reason = '') => ({category,reason,mapPoint:[point[0]+km/111,point[1]]});
const events = [event('closed',4,'工事'),event('laneRestriction',1,'作業'),event('falling',3),event('broken',2),event('accident',5),event('jam',.5),event('laneRestriction',.2,'事故'),event('unknown',2.5)];
const groups=p.nearbyGroups(events,point,20);
assert.deepEqual(groups.priority.map(x=>x.event.category),['jam','broken','unknown','falling','closed','accident']);
assert.deepEqual(groups.regulation.map(x=>x.event.category),['laneRestriction','laneRestriction']);
assert.deepEqual(['closed','accident','broken','falling','jam','laneRestriction'].map(category=>p.mapRank({category})),[0,1,2,3,4,5]);
assert.equal(p.nearbyGroups(events,point,1.5).count,3);
assert.equal(p.eventAge(undefined),'');
assert.equal(p.eventAge('10:00'),'');
assert.equal(p.eventAge('2026-10-03T01:00:00Z',Date.parse('2026-10-03T01:07:00Z')),'発生から7分');
assert.equal(p.eventAge('2026-10-03T02:00:00Z',Date.parse('2026-10-03T01:07:00Z')),'');
const popupEvent={road:'山陽道',direction:'上り:神戸方面',title:'沼田PA→武田山ﾄﾝﾈﾙ入口'};
for(const [fields,expected] of [
 [{category:'laneRestriction',categoryLabel:'車線規制',reason:'工事',detail:'走行車線規制'},'工事車線規制/走行'],
 [{category:'laneRestriction',categoryLabel:'車線規制',reason:'工事',detail:'追越車線規制'},'工事車線規制/追越'],
 [{category:'laneRestriction',categoryLabel:'車線規制',reason:'工事',detail:'第1走行規制'},'工事車線規制/走行'],
 [{category:'laneRestriction',categoryLabel:'車線規制',reason:'工事',detail:'追越規制'},'工事車線規制/追越'],
 [{category:'laneRestriction',categoryLabel:'車線規制',reason:'工事',detail:''},'工事車線規制'],
 [{category:'laneRestriction',categoryLabel:'車線規制',reason:'作業',detail:'対面通行'},'作業による車線規制 / 対面通行'],
 [{category:'underRegulation',categoryLabel:'規制中',reason:'工事',detail:'規制中'},'工事規制'],
 [{category:'underRegulation',categoryLabel:'規制中',reason:'工事',detail:'追越車線規制'},'工事車線規制/追越'],
 [{category:'broken',categoryLabel:'故障車あり',detail:'故障車あり'},'故障車'],
 [{category:'falling',categoryLabel:'落下物あり',detail:'落下物あり'},'落下物'],
 [{category:'closed',categoryLabel:'通行止',reason:'事故',detail:'通行止め'},'事故による通行止め'],
 [{category:'jam',categoryLabel:'渋滞',detail:'3km'},'渋滞 / 3km'],
 [{category:'snowTires',categoryLabel:'冬用タイヤ規制'},'冬用タイヤ規制'],
 [{category:'laneRestriction',categoryLabel:'車線規制',reason:'工事',detail:'登坂車線規制'},'工事車線規制 / 登坂車線規制'],
]) assert.deepEqual(p.popupLines({...popupEvent,...fields}),[expected,'山陽道 上り','沼田PA→武田山トンネル入口']);
assert.equal(p.popupLines({...popupEvent,direction:'下り：山口方面',categoryLabel:'落下物'})[1],'山陽道 下り');
assert.equal(p.popupLines({...popupEvent,direction:'',categoryLabel:'落下物'})[1],'山陽道','Never infer an unknown direction');
console.log('PASS: priority sections sorted by distance, pane ranking, radius and occurrence-time semantics');

assert(p.isClosure({category:'ramp',detail:'入口閉鎖'}));assert(!p.isClosure({category:'ramp',detail:'車線規制'}));assert.equal(p.mapRank({category:'ramp',detail:'出口閉鎖',reason:'工事'}),0);

// Preserve the exact clustering order while projecting every event only once.
const {screenGroups,mapRank}=require('../traffic-presentation.js');
const dense=Array.from({length:500},(_,i)=>({category:['closed','accident','broken','falling','jam','underRegulation'][i%6],mapPoint:[Math.floor(i/25)*8,(i%25)*9],id:i}));
const expected=[];let oldCalls=0,newCalls=0;
const project=p=>({x:p[0],y:p[1]});
for(const event of dense.slice().sort((a,b)=>mapRank(a)-mapRank(b))){
 const p=project(event.mapPoint);oldCalls++;
 const hit=expected.find(g=>{const a=project(g[0].mapPoint);oldCalls++;return Math.abs(a.x-p.x)<44&&Math.abs(a.y-p.y)<44;});
 if(hit)hit.push(event);else expected.push([event]);
}
const actual=screenGroups(dense,p=>{newCalls++;return project(p);},44);
assert.deepEqual(actual,expected);assert.equal(newCalls,dense.length);assert(oldCalls>newCalls*5);
console.log('PASS: unchanged 500-event icon grouping with '+oldCalls+' -> '+newCalls+' screen projections');
