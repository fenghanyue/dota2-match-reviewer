'use strict';
const assert=require('node:assert/strict');
function begin({d,b,visible,known}){
 function flight(f,{t,team}){
  if(f.key==='keeper_of_the_light_illuminate'){
   const r=b.flights.find(r=>r[5]===2&&r[3]===f.actor&&r[6]===f.cast&&r[9]===f.handle&&r[0]<=t&&t<r[1]);
   assert.ok(r&&b.names[r[2]]===f.key&&b.casts[r[6]]?.[5]===r[7]&&d.teams[f.actor]===team&&
    f.target===-1&&!f.targetHandle,d.id+' hidden linear flight or latch');
   return true;
  }
 }
 function move(m,{t,team}){
  if(m.key==='keeper_of_the_light_blinding_light'){
   const r=b.moves.find(r=>r[2]===m.cast&&r[3]===m.actor&&r[0]<=t&&t<r[1]+1450&&
     r[4]===m.origin[0]&&r[5]===m.origin[1]);
   assert.ok(r&&visible(r[8],team)&&known(m.actor,r[0],team)&&known(m.actor,t,team)&&
     (t<r[1]||known(m.actor,r[1],team)),d.id+' unknown knockback path');
   return true;
  }
 }
 return {flight,move};
}
module.exports={begin
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
