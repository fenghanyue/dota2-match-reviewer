'use strict';
const assert=require('node:assert/strict');
const rank=0,matches=22;
function geometry(s,d){
 const b=d.battle,actor=c=>d.heroNames[c[2]];
 const odds=new Set();
 for(const z of b.regions){
  const i=z[2],c=b.casts[i],k=b.names[c[1]];
  if(actor(c)==='legion_commander'&&k==='legion_commander_overwhelming_odds'&&(z[9]&2048))odds.add(i);
 }
 assert.equal(odds.size,s.legion_commander_overwhelming_odds,s.id+' odds circles');
}
module.exports={rank,matches,geometry};
