'use strict';
const assert=require('node:assert/strict');
const matches=[
 ['storm_spirit','9166522313',[
  [27.75,'remnant-before',8,[15878,15874]],
  [28.55,'remnant-hit',8,[15878,15874],'static_remnant'],
  [28.95,'remnant-end',8,[15878,15874]],
  [407.59,'ball-start',8,[11380,21560]],
  [407.82,'ball-arc',8,[11380,21560],'ball_lightning'],
  [408.02,'ball-stop',8,[11380,21560]],
  [408.32,'ball-end',8,[11380,21560]],
  [611.05,'single-vortex',8,null,'electric_vortex'],
  [611.90,'single-end',8],
  [760.400,'mana-ball',8,[20860,11090]],
  [760.467,'mana-stop',8,[20860,11090]],
  [1139.10,'remnant-expired',8,[15471,21311]]
 ]],
 ['storm_spirit','9166909862',[
  [2261.77,'overload',6,null,'overload'],
  [2795.111,'scepter-vortex',8,[22404,18823],'electric_vortex'],
  [2795.45,'scepter-dispel',8,[22404,18823]],
  [2797.14,'scepter-end',8,[22404,18823]]
 ]],
 ['storm_spirit','9167099957',[
  [3196.65,'long-start',4],
  [3197.65,'long-middle',4],
  [3198.177,'long-hit-1',8,[12163,12600]],
  [3198.25,'long-hit-2',8,[12163,12600]],
  [3198.35,'long-hit-3',8,[12163,12600]],
  [3198.45,'long-overlap',8,[12163,12600],'electric_vortex'],
  [3198.55,'long-stop',8,[12163,12600]],
  [3199.30,'long-talent',8,[12332,12757]],
  [3199.72,'long-immunity-end',8,[12163,12600]],
  [3201.15,'long-end',8,[12163,12600]]
 ]]
];
function read(scene,count){
 return {
  ball:count('.battleLightning'),pull:count('.mapStateDetail-storm-pull small'),immune:count('.mapStateDetail-storm-immune small')
 };
}
function verify(stem,{ui,keys}){
 const count=(layer,key)=>keys[layer]?.filter(k=>k===key).length||0;
 const remnant='storm_spirit_static_remnant';
 if(stem.startsWith('remnant-'))assert.equal(count('areas',remnant),Number(stem==='remnant-hit'));
 if(stem==='long-overlap'||stem==='long-stop'||stem==='scepter-vortex')assert.equal(ui.pull+ui.immune,3,stem);
 if(stem==='long-overlap')assert.equal(ui.immune,2);
 if(stem==='long-immunity-end')assert.equal(ui.immune,1);
 if(/^(ball|long|mana)-/.test(stem))
  assert.equal(ui.ball,Number(!/stop|end|talent/.test(stem)),stem);
 if(stem==='long-talent')assert.ok(count('areas',remnant));
 if(stem==='scepter-dispel')assert.equal(ui.pull,2);
 if(stem==='scepter-end')assert.equal(ui.pull,0);
 if(stem==='single-vortex')assert.equal(ui.pull,1);
 if(stem==='single-end'||stem==='long-end')assert.equal(ui.pull,0);
 if(stem.startsWith('long-hit'))assert.equal(count('hits','storm_spirit_ball_lightning'),Number(stem.at(-1)));
 assert.equal(count('flights','storm_spirit_overload'),0,stem);
 if(stem==='overload')assert.equal(count('casts','storm_spirit_overload'),1);
}
module.exports={rank:257,checkOrder:507,matches,readers:[[4,read]],verify};
