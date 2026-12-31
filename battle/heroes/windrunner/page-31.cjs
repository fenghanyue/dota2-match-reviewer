'use strict';
const assert=require('node:assert/strict');
const matches=[
 ['windrunner','9165034472',[
  [51.15,'shackle-air',8,'legion_commander','shackleshot'],
  [51.65,'shackle-pair',8,'legion_commander','shackleshot'],
  [53.38,'shackle-end',8,'legion_commander'],
  [92.55,'shackle-tree',8,'legion_commander'],
  [94.56,'power-full',8],
  [94.67,'power-full-release',8],
  [149.75,'short-stun',8,'zuus'],
  [151.10,'power-charge',8,[23200,10300],'powershot'],
  [151.235,'power-release',8,[23200,10300]],
  [151.30,'power-hit',8,[23200,10300]],
  [152.30,'power-end',8,[23200,10300]],
  [552.25,'focus-hero',7,[21900,10750],'focusfire'],
  [553.80,'focus-hero-end',7,[21900,10750]],
  [792.066,'focus-visible',8,[18450,16950],null,'rad'],
  [792.067,'focus-fog',8,[18450,16950],null,'rad'],
  [793.000,'focus-reacquired',8,[18450,16950],null,'rad'],
  [937.68,'shackle-neutral',8,'legion_commander'],
  [1281.166,'windrun-dispel',8],
  [1281.167,'windrun-dispel-end',8],
  [2018,'shackle-siege',8,'legion_commander']
 ]],
 ['windrunner','9166189874',[
  [609.25,'focus-tower',6,[10152,18967],'focusfire'],
  [613.3,'focus-tower-end',6,[10152,18967]],
  [2546.45,'gale-start',6,[16516,16786],'gale_force'],
  [2547.50,'gale-wind',6,[16516,16786]],
  [2549.46,'gale-end',6,[16516,16786]]
 ]],
 ['windrunner','9168899966',[
  [2495.15,'windrun',6,null,'windrun'],
  [2501.70,'windrun-last',6],
  [2501.87,'windrun-end',6]
 ]]
];
function read(scene,count){
 return {
  focus:count('.battleFocusTarget'),run:count('.mapStateDetail-wr-run small'),
  shackle:count('.mapStateDetail-wr-shackle small'),stun:count('.mapStateDetail-wr-stun')
 };
}
function readBar(scene,count){
 return {
  charge:count('.battleChannelBar [role="progressbar"]')
 };
}
function verify(stem,{ui,keys}){
 const count=(layer,key)=>keys[layer]?.filter(k=>k===key).length||0;
 if(stem.startsWith('focus-'))assert.equal(ui.focus,Number(!/fog|end/.test(stem)),stem);
 if(stem.startsWith('windrun'))assert.equal(ui.run,Number(!stem.endsWith('end')),stem);
 if(stem.startsWith('power-'))assert.equal(ui.charge,Number(stem==='power-charge'||stem==='power-full'),stem);
 if(stem==='shackle-pair')assert.equal(ui.shackle,2);
 if(stem==='short-stun')assert.ok(ui.stun&&ui.shackle===0);
 if(stem.startsWith('shackle-'))
  assert.equal(count('connections','windrunner_shackleshot'),Number(!/-air$|-end$/.test(stem)),stem);
 if(stem.startsWith('gale-'))assert.equal(count('areas','windrunner_gale_force'),Number(stem!=='gale-end'));
}
module.exports={rank:289,checkOrder:521,matches,readers:[[5,read],[9,readBar]],verify};
