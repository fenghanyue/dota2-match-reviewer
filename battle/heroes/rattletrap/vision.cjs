'use strict';
const assert=require('node:assert/strict');
function begin({d,b,index,visible,known,boundary,boundaries}){
 if(boundaries){
  for(const r of b.links)if(/^rattletrap_/.test(b.names[r[8]])){boundary(r[0]);boundary(r[9]);}
 }
 function scene({s,t,team}){
  for(const m of s.clockStates?.values()??[]){
   // A generic truesight row may share a rocket's skill, target and start.
   const source=b.links.find(r=>Number.isInteger(r[12])&&r[1]===m.target&&r[0]===m.from&&r[0]<=t&&(r[9]<0||t<r[9])&&
    b.names[r[8]]?.startsWith('rattletrap_')&&(!m.key||b.names[r[8]]===m.key));
   assert.ok(source&&known(m.target,t,team)&&index.alive(m.target,t)&&
    (d.teams[m.target]===team||visible(source[12],team)&&known(m.target,m.from,team)),d.id+' hidden Clockwerk state');
   if(m.key)assert.ok(d.teams[source[3]]===team||visible(source[12],team)&&
    known(source[3],m.from,team)&&known(source[3],t,team),d.id+' hidden Clockwerk state owner');
  }
 }
 function flight(f,{t,team}){
  if(f.key==='rattletrap_rocket_flare'){
   const r=b.flights.find(r=>r[5]===2&&r[3]===f.actor&&r[6]===f.cast&&r[9]===f.handle&&r[0]<=t&&t<r[1]);
   assert.ok(r&&b.names[r[2]]===f.key&&b.casts[r[6]]?.[5]===r[7]&&d.teams[f.actor]===team&&
    f.target===-1&&!f.targetHandle,d.id+' hidden linear flight or latch');
   return true;
  }
  if(f.key==='rattletrap_hookshot'){
   const r=b.flights.find(r=>r[5]===2&&r[3]===f.actor&&r[6]===f.cast&&r[9]===f.handle&&r[0]<=t&&t<r[1]);
   assert.ok(r&&b.names[r[2]]===f.key&&b.casts[r[6]]?.[5]===r[7]&&d.teams[f.actor]===team&&
    f.target===-1&&!f.targetHandle,d.id+' hidden linear flight or latch');
   return true;
  }
 }
 function area(z,{t,team}){
  if(z.key==='rattletrap_rocket_flare'||z.key==='rattletrap_hookshot'&&(z.impact||z.latch)){
   assert.equal(d.teams[z.actor],team,d.id+' hidden Clockwerk endpoint');
   if(z.latch&&z.target>=0)assert.ok(known(z.target,z.from,team)&&known(z.target,t,team),d.id+' hidden anchor');
  }
 }
 function move(m,{t,team}){
  if(m.key==='rattletrap_power_cogs'){
   const r=b.moves.find(r=>r[2]===m.cast&&r[3]===m.actor&&r[0]<=t&&t<r[1]+1450&&
     r[4]===m.origin[0]&&r[5]===m.origin[1]);
   assert.ok(r&&visible(r[8],team)&&known(m.actor,r[0],team)&&known(m.actor,t,team)&&
     (t<r[1]||known(m.actor,r[1],team)),d.id+' unknown knockback path');
   return true;
  }
 }
 return {scene,flight,area,move};
}
module.exports={begin,
 fields:["clockStates"]
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
