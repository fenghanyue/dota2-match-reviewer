'use strict';
const assert=require('node:assert/strict');
function begin({d,b}){
 function flight(f,{t,team}){
  if(['ringmaster_impalement','ringmaster_wheel','ringmaster_strongman_tonic'].includes(f.key)){
   assert.equal(d.teams[f.actor],team,d.id+' hidden Ringmaster flight source');
   const row=b.flights.find(r=>b.names[r[2]]===f.key&&r[9]===f.handle&&r[3]===f.actor&&r[0]<=t&&t<r[1]);
   assert.ok(row,d.id+' missing native Ringmaster flight');
   if(f.key==='ringmaster_strongman_tonic')assert.ok(row[5]===1&&d.teams[f.target]===team,d.id+' hidden tonic recipient');
   else assert.ok(row[5]===2&&f.target===-1&&!f.targetHandle,d.id+' unverified Ringmaster trajectory');
   if(f.boxDagger)assert.ok(row[20]&8192&&d.teams[b.casts[row[6]][3]]===team,d.id+' hidden Box flight recipient');
   return true;
  }
 }
 return {flight};
}
module.exports={begin
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
