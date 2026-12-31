'use strict';
const assert=require('node:assert/strict');
function begin({d,b,frameIndex,visible,known}){
 function flight(f,{t,team}){
  if(f.key==='phantom_lancer_spirit_lance'){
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
  const row=b.phases.find(r=>r[2]===target&&b.names[r[3]]===m.skill&&r[0]<=t&&t<r[1]);
  assert.ok(row&&(d.teams[target]===team));
  return true;
 }
 return {flight,badge};
}
module.exports={begin,
 details:["pl-invisible"]
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
