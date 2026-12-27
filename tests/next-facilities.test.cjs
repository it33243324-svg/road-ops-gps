const assert=require('node:assert/strict');
const {next,projectKp}=require('../next-facilities.js');
const route={marks:Array.from({length:101},(_,i)=>[i/10,34,132+i/1000]),facilities:[{name:'東IC',type:'IC',lat:34,lng:132.08},{name:'西IC',type:'IC',lat:34,lng:132.02},{name:'東PA',type:'PA',lat:34,lng:132.06},{name:'西SA',type:'SA',lat:34,lng:132.03},{name:'別道路IC',type:'IC',lat:35,lng:132.05}]};
assert(Math.abs(projectKp(route.marks,[34,132.055]).kp-5.5)<1e-8);
assert.deepEqual(next(route,5,'下り').map(x=>x.facility.name),['東IC','東PA']);
assert.deepEqual(next(route,5,'上り').map(x=>x.facility.name),['西IC','西SA']);
assert.deepEqual(next(route,5,'判定中'),[]);assert.deepEqual(next(route,5,'取得できません'),[]);
assert(next(route,5,'下り').every(x=>x.distance>0));
const combined={...route,facilities:[{name:'共用PA/SIC',type:'SIC',lat:34,lng:132.06},...route.facilities]};
const result=next(combined,5,'下り');assert.equal(result[0].facility.name,'共用PA/SIC');assert.deepEqual(result[0].kinds,['IC','PA・SA'],'Combined smart IC/service facilities fulfill both roles without duplicate cards');
console.log('PASS: projected KP distance, both directions, next IC/service selection and no guess before direction confirmation');

assert.deepEqual(next(undefined,5,'下り'),[]);
assert.deepEqual(next(route,NaN,'下り'),[]);
const replaced={...route,marks:route.marks.slice(),facilities:route.facilities.slice()};
assert.equal(next(replaced,5,'下り')[0].facility.name,'東IC');
replaced.facilities=[{name:'更新IC',type:'IC',lat:34,lng:132.07}];
assert.equal(next(replaced,5,'下り')[0].facility.name,'更新IC','Replacing facilities invalidates cached projections');
replaced.marks=replaced.marks.map(m=>[m[0]+1,m[1],m[2]]);
assert(Math.abs(next(replaced,5,'下り')[0].distance-3)<1e-8,'Replacing KP data invalidates cached projections');

const {facilityProjections}=require('../next-facilities.js');
let checked=0;
for(const road of Object.values(require('./read-route-data.cjs')())){
 const all=road.facilities.map(facility=>({facility,projection:projectKp(road.marks,[facility.lat,facility.lng])}))
   .filter(x=>x.projection&&x.projection.distance<=2);
 assert.deepEqual(facilityProjections(road),all,'Preserve every facility KP and distance on '+road.name);
 checked+=road.facilities.length;
}
const crossing=[[0,34,131.8],[.1,34,132.2]];
assert.deepEqual(projectKp(crossing,[34,132],2),projectKp(crossing,[34,132]),'A crossing segment can have both endpoints outside the search radius');
assert.equal(projectKp(crossing,[35,132],2),null);
console.log('PASS: '+checked+' facility projections match unrestricted scan');
