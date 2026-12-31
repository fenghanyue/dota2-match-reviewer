'use strict';
const assert=require('node:assert/strict');
function begin({d,b}){
 function nativeFlight(f,{t,team}){
  if(f.key==='shredder_timber_chain'||f.key==='shredder_chakram'){
   const c=b.casts[f.cast];
   const r=b.flights.find(a=>a[9]===f.handle&&a[6]===f.cast&&a[3]===f.actor&&a[0]<=t&&t<a[1]);
   assert.ok(c&&r&&b.names[c[1]]===f.key&&b.names[r[2]]===f.key&&c[0]<=t&&
    c[5]===r[7]&&c[2]===f.actor&&d.teams[f.actor]===team,d.id+' hidden or unbound saw at '+t);
   if(f.retract)assert.ok(r[5]===1&&r[8]===c[5]&&r[16]===c[6]&&f.target===f.actor,d.id+' wrong return');
   else assert.ok(r[5]===2&&f.target===-1&&!f.targetHandle,d.id+' unverified outgoing saw');
   return true;
  }
 }
 return {nativeFlight};
}
module.exports={begin
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
