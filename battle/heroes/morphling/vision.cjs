'use strict';
const assert=require('node:assert/strict');
function begin({d,b,visible,known}){
 function move(m,{t,team}){
  if(m.key==='morphling_adaptive_strike_agi'){
   const r=b.moves.find(r=>r[2]===m.cast&&r[3]===m.actor&&r[0]<=t&&t<r[1]+1450&&
     r[4]===m.origin[0]&&r[5]===m.origin[1]);
   assert.ok(r&&visible(r[8],team)&&known(m.actor,r[0],team)&&known(m.actor,t,team)&&
     (t<r[1]||known(m.actor,r[1],team)),d.id+' unknown knockback path');
   assert.equal(b.casts[m.cast][3],m.actor,d.id+' wrong adaptive target');
   return true;
  }
 }
 return {move};
}
module.exports={begin
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
