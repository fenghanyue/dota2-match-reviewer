'use strict';
const assert=require('node:assert/strict');
function begin({d,b,index,known,boundary,boundaries}){
 if(boundaries){
  for(const row of b.links)if(b.names[row[2]]?.startsWith('modifier_troll_warlord_')){
   boundary(row[0]);boundary(row[9]);
  }
 }
 function scene({all,s,t,team}){
  for(const [id,m] of s.trollStates||[]){
   assert.ok(known(m.target,t,team)&&index.alive(m.target,t),d.id+' hidden/dead Troll state');
   const active=all.trollStates.get(id);
   assert.ok(active,d.id+' Troll state without observer evidence');
   if(!m.reveal){assert.equal(m.key,null);assert.equal(m.remaining,0);continue}
   assert.ok(b.links.some(r=>r[0]===m.from&&r[1]===m.target&&b.names[r[8]]===m.key&&
     (r[9]<0||t<r[9])&&known(r[3],m.from,team)&&known(r[3],t,team)),d.id+' hidden Troll skill source');
  }
 }
 function connection(m){
  if(m.key==='troll_warlord_battle_trance')assert.ok(m.target>=0,d.id+' unseen nonhero target');
 }
 return {scene,connection};
}
module.exports={begin,
 fields:["trollStates"]
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
