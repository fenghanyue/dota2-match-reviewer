'use strict';
const assert=require('node:assert/strict');
function begin({d,b,visible,known}){
 function flight(f,{t,team,side}){
  if(f.key==='batrider_flamebreak'){
   const flight=b.flights.find(r=>r[5]===2&&r[9]===f.handle&&r[3]===f.actor&&r[0]<=t&&t<r[1]);
   const own=flight&&b.names[flight[2]]===f.key&&
     b.names[b.casts[flight[6]]?.[1]]===f.key&&b.casts[flight[6]][2]===f.actor&&
     b.casts[flight[6]][5]===flight[7]&&b.casts[flight[6]][0]<=t;
   assert.ok(own&&d.teams[f.actor]===team&&f.target===-1&&!f.targetHandle&&flight,
     d.id+' observer trajectory in '+side);
   return true;
  }
 }
 function badge(m,target,options,{t,team}){
  assert.ok(options.some(r=>r.from<=t&&t<r.end&&
     (d.teams[target]===team||visible(r.mask,team)&&known(target,r.from,team))&&
     (d.teams[target]===team||d.teams[r.actor]===team||
       visible(r.mask,team)&&known(r.actor,r.from,team)&&known(r.actor,t,team))),
   d.id+' hidden status source at '+t+' '+m.key);
  return true;
 }
 function move(m,{t,team}){
  if(m.key==='batrider_flamebreak'){
   const r=b.moves.find(r=>r[2]===m.cast&&r[3]===m.actor&&r[0]<=t&&t<r[1]+1450&&
     r[4]===m.origin[0]&&r[5]===m.origin[1]);
   assert.ok(r&&visible(r[8],team)&&known(m.actor,r[0],team)&&known(m.actor,t,team)&&
     (t<r[1]||known(m.actor,r[1],team)),d.id+' unknown knockback path');
   return true;
  }
 }
 function connection(m,{s,t,team}){
  if(m.key==='batrider_flaming_lasso'){
   assert.ok(known(m.source,m.from,team)&&known(m.source,t,team),d.id+' hidden lasso anchor');
   if(m.source!==m.actor)assert.ok(s.connections.some(v=>v.cast===m.cast&&v.target===m.source),
     d.id+' second leash without primary target');
  }
 }
 function cue(item,{team}){
  if(item.key==='batrider_firefly'&&item.trails)assert.equal(d.teams[item.actor],team,d.id+' private fire path');
 }
 return {flight,badge,move,connection,cue};
}
module.exports={begin,
 details:["bat-oil","bat-lasso"]
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
