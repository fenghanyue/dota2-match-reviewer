'use strict';
const assert=require('node:assert/strict');
const matches=[
 ['kez','9166429977',[
  [0,'kez-opening',8],
  [7.700,'echo-cast',7,[17400,13740]],
  [7.830,'echo-first',7,[17400,13740],'echo_slash'],
  [8.500,'echo-between',7,[17400,13740]],
  [9.130,'echo-second',7,[17400,13740]],
  [183.820,'sai-before',8],
  [183.900,'sai-switch',8,null,'switch_weapons'],
  [184.100,'sai-parry',8,null,'shodo_sai'],
  [185.567,'sai-end',8],
  [205.913,'claw-unit-flight',8],
  [205.980,'claw-unit-attached',8,null,'grappling_claw'],
  [206.100,'claw-unit-land',8],
  [593.350,'veil-wave',6,null,'ravens_veil'],
  [593.500,'veil-first',6],
  [593.720,'veil-second',6],
  [593.720,'veil-hidden',6,null,null,'rad'],
  [593.720,'veil-own',6,null,null,'dire'],
  [594.010,'veil-third',6],
  [594.170,'veil-toss',6],
  [594.380,'veil-silence',6],
  [769.820,'claw-tree-flight',8],
  [770.050,'claw-tree-attached',8],
  [770.700,'claw-tree-land',8],
  [1007.600,'katana-control',8,'omniknight','kazurai_katana'],
  [1007.800,'katana-end',8],
  [1744.250,'rush-on',8,null,'falcon_rush'],
  [1892.232,'dance-before',8],
  [1892.400,'dance-charge',8],
  [1893.300,'dance-one',8,null,'raptor_dance'],
  [1893.600,'dance-two',8],
  [1893.900,'dance-three',8],
  [1894.200,'dance-four',8],
  [1894.500,'dance-five',8],
  [1895.000,'dance-end',8],
  [2164.650,'rush-dash',8]
 ]],
 ['kez','9166828402',[
  [2678.067,'parry-start',8],
  [2678.170,'parry-stun',8],
  [2678.240,'parry-cancel',8],
  [2678.534,'parry-end',8]
 ]]
];
function read(scene,count){
 return {
  weapon:count('.kezWeapon'),kez:scene.kez?.map(s=>s.kind==='state'?s.text:
   s.kind==='wave'?'wave'+s.number:s.kind==='hook'?(s.tree?'tree':'unit')+(s.latched?'Latch':'Flight'):s.kind),
  hits:scene.hits.filter(r=>r.key==='kez_echo_slash').map(r=>data.heroNames[r.target]).sort(),
  preparing:scene.channels.some(r=>r.key==='kez_raptor_dance'&&r.bar)
 };
}
function verify(stem,{ui,keys}){
 if(ui.kez){
  const has=(name,present=true)=>assert.equal(ui.kez.includes(name),present,stem+' '+name);
  if(stem==='echo-first'||stem==='echo-second'){
   has(stem==='echo-first'?'wave1':'wave2');
   assert.deepEqual(ui.hits,stem==='echo-first'?['antimage','pudge']:['antimage']);
  }
  if(stem.startsWith('sai-')||stem.startsWith('parry-'))
   has('guard',['sai-parry','parry-start','parry-stun'].includes(stem));
  if(stem.startsWith('parry-'))has('招架眩晕',['parry-stun','parry-cancel'].includes(stem));
  if(stem.startsWith('claw-')){
   const target=stem.includes('tree')?'tree':'unit';
   has(target+'Flight',stem.endsWith('flight'));has(target+'Latch',stem.endsWith('attached'));
  }
  if(stem==='veil-hidden'||stem==='veil-own')assert.equal(ui.weapon,Number(stem==='veil-own'));
  if(stem==='katana-control'||stem==='katana-end')has('锁定',stem==='katana-control');
  if(stem==='rush-on')has('天隼冲击');
  if(stem==='rush-dash')has('dash');
  if(stem.startsWith('dance-')){
   const round=['one','two','three','four','five'].indexOf(stem.slice(6))+1;
   assert.deepEqual(ui.kez.filter(k=>k.startsWith('wave')),round?['wave'+round]:[],stem);
   assert.equal(ui.preparing,stem==='dance-charge',stem);
  }
 }
}
module.exports={rank:41,checkOrder:401,matches,readers:[[1,read]],verify};
