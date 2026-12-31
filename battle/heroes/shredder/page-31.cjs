'use strict';
const assert=require('node:assert/strict');
const matches=[
 ['shredder','9166565166',[
  [514.70,'chakram-launch',6,[10360,19850]],
  [516,'chakram-spin',6,[10360,19850],'chakram'],
  [517.40,'chakram-recall',6,[10360,19850]],
  [517.61,'chakram-gone',6,[10360,19850]],
  [605.350,'early-out',7,[11130,22650]],
  [605.750,'early-back',7,[11130,22650],'chakram'],
  [605.930,'early-last-command',7,[11130,22650]],
  [606.200,'early-gone',7,[11130,22650]],
  [630.70,'auto-out',7,[11700,24500]],
  [631.18,'auto-return-hit',7,[11700,24500]],
  [631.45,'auto-return',7,[11700,24500]],
  [631.81,'auto-gone',7,[11700,24500]],
  [1052.35,'chain-miss',8,[13400,17600]],
  [1052.61,'chain-miss-end',8,[13400,17600]],
  [1059.520,'chain-extend',8,[15600,17720],'timber_chain'],
  [1059.720,'chain-tree',8,[15600,17720]],
  [1059.820,'chain-hit',8,[15600,17720],'whirling_death'],
  [1059.99,'chain-move',8,[15600,17720]],
  [1060.180,'chain-end',8,[15600,17720]],
  [1222.92,'chain-before-interrupt',8,[19600,14500]],
  [1223.18,'chain-interrupted',8,[19600,14500]],
  [1235.300,'rapid-out',6,[16350,16200]],
  [1235.550,'rapid-recall',6,[16350,16200]],
  [1236.600,'rapid-end',6,[16350,16200]]
 ]]
];
function verify(stem,{ui,keys}){
 const count=(layer,key)=>keys[layer]?.filter(k=>k===key).length||0;
 const saw='shredder_chakram',chain='shredder_timber_chain';
 const disc=count('flights',saw)+count('areas',saw);
 assert.ok(disc<=1,stem+' has a second disc');
 if(/^(chakram|early|auto|rapid)-/.test(stem))assert.equal(disc,/gone|end/.test(stem)?0:1,stem);
 if(stem==='chain-extend')assert.equal(count('flights',chain),1);
 if(stem==='chain-hit'){
  assert.equal(count('moves',chain),1);assert.equal(count('hits',chain),1);
  assert.equal(count('areas','shredder_whirling_death'),1);
 }
 if(stem==='chain-end')assert.equal(count('moves',chain),0);
}
module.exports={rank:231,checkOrder:498,matches,readers:[],verify};
