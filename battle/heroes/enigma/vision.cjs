'use strict';
const assert=require('node:assert/strict');
function begin({d,b,known,times}){
 for(const r of b.links)if(/^enigma_/.test(b.names[r[8]])){
  times.add(r[0]);if(r[9]>=0)times.add(r[9]);
 }
 function timer(m,{t,team}){
  const source=d.heroNames.indexOf('enigma');
  assert.ok(known(source,m.from,team)&&known(source,t,team)&&known(m.target,m.from,team),
   d.id+' hidden skill timer source or target at '+t);
 }
 return {timer};
}
module.exports={begin
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
