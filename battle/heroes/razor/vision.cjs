'use strict';
const assert=require('node:assert/strict');
function begin({d,b,visible,known}){
 function connection(m,{t,team}){
  if(m.key==='razor_static_link'){
   assert.ok(b.phases.some(r=>r[12]===m.cast&&r[4]===m.handle&&r[11]===m.from&&
    r[0]<=t&&t<r[1]&&visible(r[10],team)),d.id+' hidden static link at '+t);
   assert.ok(known(m.actor,m.from,team)&&known(m.actor,t,team));
   return true;
  }
 }
 return {connection};
}
module.exports={begin
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
