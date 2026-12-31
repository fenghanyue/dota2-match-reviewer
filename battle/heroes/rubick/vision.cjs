'use strict';
const assert=require('node:assert/strict');
function begin({d,b,visible,known,moments,boundary,boundaries}){
 for(const [field,span] of [['spellSteals',760],['fadeBolts',470]]){
  const rows=b[field]||[];
  moments(rows,16);
  if(boundaries)for(const r of rows){boundary(r[0]);boundary(r[0]+span)}
 }
 function scene({s,t,team}){
  for(const m of s.spellSteals){
   const r=b.spellSteals.find(r=>r[1]===m.cast&&b.names[r[2]]===m.key);
   assert.ok(r&&d.teams[m.actor]===team&&r[0]<=t&&t<r[0]+760,d.id+' hidden or expired steal at '+t);
  }
  for(const m of s.lifts){
   const c=b.casts[m.cast];
   assert.ok(known(m.actor,c[0],team)&&known(m.actor,t,team),d.id+' hidden lift at '+t);
   if(m.target>=0)assert.ok(known(m.target,t,team),d.id+' hidden lifted unit at '+t);
   if(m.aim||m.origin)assert.equal(d.teams[m.actor],team,d.id+' private throw direction at '+t);
  }
  for(const m of s.fadeBolts){
   const r=b.fadeBolts.find(r=>r[1]===m.cast&&r[0]===m.at&&r[2]===m.source&&r[3]===m.target);
   assert.ok(r&&r[0]<=t&&t<r[0]+470&&known(m.actor,m.at,team)&&known(m.actor,t,team),
    d.id+' hidden or expired Fade Bolt at '+t);
   for(const i of [0,1]){
    const j=r[4+i];
    assert.ok(d.teams[j]===team||visible(r[10+i],team),d.id+' hidden bolt endpoint at '+t);
    if(j>=0)assert.ok(known(j,m.at,team)&&known(j,t,team),d.id+' hidden bolt hero at '+t);
    else assert.ok(d.creeps?.tracks.some(u=>u[0]===r[2+i]&&u[5]<=m.at&&u[4]>=m.at-350),
     d.id+' unverified bolt unit at '+t);
   }
  }
 }
 return {scene};
}
module.exports={begin,
 fields:["spellSteals","lifts","fadeBolts"],
 raw:["fadeBolts","spellSteals"]
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
