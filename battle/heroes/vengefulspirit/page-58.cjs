'use strict';
const assert=require('node:assert/strict');
const cases=[
 ['9166159915',1720.45,'venge-missile-bounce','vengefulspirit'],
 ['9166159915',1720.81,'venge-missile-two-stuns','vengefulspirit'],
 ['9167069905',1835.15,'venge-illusion-wave','vengefulspirit'],
 ['9167069905',1836.00,'venge-illusion-swap','vengefulspirit']
];
function observe(){
 return {
  layers:["vengeIllusions","vengeSwaps"],
  camera(s,slot,prefix){
   const move=s.moves.find(a=>a.key===prefix+'nether_swap');
   return {
    middle:move?[Math.round((move.origin[0]+move.dest[0])/2),Math.round((move.origin[1]+move.dest[1])/2)]:null,
    last:s.replicas?.find(a=>a.owner===slot&&a.key?.includes('vengefulspirit'))?.point
   };
  },
  fields(){return {
   illusions:document.querySelectorAll('[aria-label*=神杖幻象]').length
  }}
 };
}
function verify(label,info){
 const moves=info.scene[2];
 if(label==='venge-illusion-swap')assert.ok(moves.filter(x=>x.key==='vengefulspirit_nether_swap').length===2);
}
module.exports={rank:22,fieldOrder:2,cases,observe,verify};
