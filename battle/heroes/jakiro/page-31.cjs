'use strict';
const assert=require('node:assert/strict');
const matches=[
 ['jakiro','9170099995',[
  [1328.000,'ice-warning',8,[10025,13320]],
  [1328.200,'ice-first',8,[10025,13320],'ice_path'],
  [1328.950,'pyre-advance',8,[10025,13320],'macropyre'],
  [1329.150,'ice-third',8,[10025,13320]],
  [1329.700,'ice-four',8,[10025,13320],'ice_path'],
  [1329.900,'ice-two',8,[10025,13320]],
  [1330.800,'ice-one',8,[10025,13320]],
  [1331.400,'ice-free',8,[10025,13320]],
  [1332.200,'pyre-alone',8,[10025,13320]]
 ]],
 ['jakiro','9165769863',[
  [123.800,'breath-frost',8,[11340,21230]],
  [124.130,'breath-unit',8,[11340,21230],'dual_breath'],
  [124.400,'breath-fire',8,[11340,21230]],
  [458.990,'breath-ground',8,[10680,20280],'dual_breath'],
  [2321.900,'pyre-walls',8,[22880,17820]],
  [2322.200,'pyre-burn',8,[22880,17820]],
  [2323.500,'pyre-slow',8,[22880,17820],'macropyre'],
  [2325.100,'pyre-late',8,[22880,17820]],
  [2325.250,'pyre-tail',8,[22880,17820]],
  [2336.633,'pyre-end',8,[22880,17820]],
  [2788.300,'breath-talent',8,[22290,21370]]
 ]]
];
function read(scene,count){
 return {
  ice:count('.mapStateDetail-jakiro-stun small'),slow:count('.mapStateDetail-jakiro-slow'),burn:count('.mapStateDetail-jakiro-burn')
 };
}
function verify(stem,{ui,keys}){
 const count=(layer,key)=>keys[layer]?.filter(k=>k===key).length||0;
 if(stem.startsWith('breath-'))
  assert.equal(count('areas','jakiro_dual_breath'),['breath-frost','breath-fire'].includes(stem)?1:2,stem);
 if(stem.startsWith('ice-')){
  const n={warning:0,first:2,third:3,four:4,two:2,one:1,free:0}[stem.slice(4)];
  assert.equal(ui.ice,n,stem);assert.equal(count('areas','jakiro_ice_path'),1,stem);
 }
 if(stem.startsWith('pyre-')){
  assert.equal(count('areas','jakiro_macropyre'),stem==='pyre-end'?0:['pyre-alone','pyre-advance'].includes(stem)?1:3,stem);
  if(stem==='pyre-burn')assert.equal(ui.burn,2);
  if(stem==='pyre-slow'){assert.equal(ui.slow,1);assert.equal(ui.burn,3)}
  if(stem==='pyre-late'){assert.equal(ui.ice,0);assert.equal(ui.slow,1)} // Rage blocks Ice Path.
  if(stem==='pyre-tail'){assert.equal(ui.ice,0);assert.equal(ui.slow,1)}
 }
}
module.exports={rank:119,checkOrder:484,matches,readers:[[10,read]],verify};
