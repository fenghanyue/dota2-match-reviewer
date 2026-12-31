'use strict';
const assert=require('node:assert/strict');
function begin({d,b,frameIndex,visible,known,boundary}){
 const conceal=b.links.filter(r=>b.names[r[2]]==='modifier_phantom_assassin_blurred');
 for(const r of conceal){boundary(r[0]);boundary(r[9])}
 function conceals(slot,t){
  return conceal.some(r=>r[1]===slot&&r[0]<=t&&(r[9]<0||r[9]>t));
 }
 function flight(f,{t,team}){
  if(f.key==='phantom_assassin_stifling_dagger'){
   const row=b.flights.find(r=>b.names[r[2]]===f.key&&r[5]===1&&r[3]===f.actor&&r[4]===f.target&&r[9]===f.handle&&r[0]<=t&&t<r[1]);
   assert.ok(row&&d.teams[f.actor]===team&&f.target>=0&&!f.targetHandle&&visible(row[14],team),
    d.id+' hidden tracking projectile source');
   assert.ok(known(f.target,row[0],team)&&known(f.target,t,team),d.id+' hidden tracking projectile destination');
   for(let i=frameIndex(d.frames,row[0]/1000);i<=frameIndex(d.frames,t/1000);i++)
    assert.ok(d.teams[f.target]===team||visible(d.frames[i][2]?.[f.target]?.[7],team),
     d.id+' tracking flight through an unseen target at '+t);
   return true;
  }
 }
 function badge(m,target,options,{t,team}){
  assert.equal(d.teams[target],team);
  if(conceal.length)assert.ok(conceal.some(r=>r[1]===target&&r[0]<=t&&(r[9]<0||r[9]>t)));
  return true;
 }
 return {conceals,flight,badge};
}
module.exports={begin,
 details:["pa-blur"]
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
