'use strict';
const assert=require('node:assert/strict');
const matches=[
 ['clinkz','9165769863',[
  [1169.933,'barrage-aim',7],
  [1170.060,'barrage-one',7],
  [1170.780,'barrage-mid',7,null,'burning_barrage'],
  [1171.700,'barrage-six',7],
  [1171.967,'barrage-flying',7],
  [1172.800,'barrage-clear',7],
  [1945.800,'walk-fade',8],
  [1946.500,'walk-invisible',8,null,'wind_walk'],
  [1954.580,'walk-pact',8],
  [1960.766,'walk-last',8],
  [1954.580,'walk-hidden',8,null,null,'dire'],
  [1960.850,'walk-archers',8],
  [1960.850,'walk-fog',8,null,null,'dire'],
  [1961.250,'walk-reappear',8,null,null,'dire'],
  [1962.220,'walk-strafe',8,null,'strafe'],
  [1963.800,'walk-strafe-end',8],
  [2376.260,'barrage-partial',7],
  [2376.560,'barrage-two',7],
  [2376.700,'barrage-interrupted',7],
  [2377.600,'barrage-partial-end',7]
 ]],
 ['clinkz','9166249886',[
  [2651.180,'barrage-short',8],
  [2651.233,'barrage-short-end',8]
 ]],
 ['clinkz','9167449899',[
  [3827.380,'army-start',8,[20572,20072]],
  [3827.650,'army-growing',8,[20572,20072]],
  [3828.150,'army-full',8,[20572,20072],'burning_army'],
  [4019.450,'army-second-start',8,[21989,19696]],
  [4019.750,'army-second-growing',8,[21989,19696]],
  [4020.150,'army-second-full',8,[21989,19696]],
  [4023.350,'army-coexist',8,[21950,19450]]
 ]]
];
function read(scene,count){
 return {
  archers:scene.clinkzArchers?.map(r=>r.handle).sort(),walk:scene.skillTimers.get('modifier_clinkz_wind_walk')?.label,
  channel:scene.channels.some(r=>r.key==='clinkz_burning_barrage'&&r.bar&&!r.interrupted),
  arrows:scene.flights.filter(f=>f.barrage).length
 };
}
function verify(stem,{ui,keys}){
 if(ui.archers){
  assert.equal(ui.archers.length,new Set(ui.archers).size,stem);
  if(stem.startsWith('barrage-')){
   assert.equal(ui.channel,!['barrage-flying','barrage-clear','barrage-interrupted','barrage-short-end','barrage-partial-end'].includes(stem),stem);
   if(stem==='barrage-interrupted')assert.equal(ui.arrows,2);
   if(stem==='barrage-short-end')assert.equal(ui.arrows,1);
   if(stem==='barrage-clear'||stem==='barrage-partial-end')assert.equal(ui.arrows,0);
  }
  if(stem==='walk-fade')assert.equal(ui.walk,'渐隐');
  if(stem==='walk-pact'||stem==='walk-invisible')assert.equal(ui.walk,'隐身');
  if(stem==='walk-hidden')assert.equal(ui.walk,undefined);
  if(stem==='walk-fog')assert.equal(ui.archers.length,3);
  if(['walk-archers','walk-strafe','walk-reappear'].includes(stem))assert.equal(ui.archers.length,4,stem);
  if(stem==='army-full'||stem==='army-second-full')assert.ok(ui.archers.length>=6,stem);
  if(stem==='army-coexist')assert.ok(ui.archers.length>6,stem);
 }
}
module.exports={rank:84,checkOrder:424,matches,readers:[[2,read]],verify};
