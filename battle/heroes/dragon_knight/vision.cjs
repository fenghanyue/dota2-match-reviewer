'use strict';
const assert=require('node:assert/strict');
function begin({d,b,frameIndex,visible,known,boundary,boundaries}){
 if(boundaries){
  for(const r of b.links)if(/^dragon_knight_/.test(b.names[r[8]])){boundary(r[0]);boundary(r[9]);}
 }
 function flight(f,{t,team,side}){
  if(f.key==='dragon_knight_dragon_tail'){
   const row=b.flights.find(r=>b.names[r[2]]===f.key&&r[5]===1&&r[3]===f.actor&&r[4]===f.target&&r[9]===f.handle&&r[0]<=t&&t<r[1]);
   assert.ok(row&&d.teams[f.actor]===team&&f.target>=0&&!f.targetHandle&&visible(row[14],team),
    d.id+' hidden tracking projectile source');
   assert.ok(known(f.target,row[0],team)&&known(f.target,t,team),d.id+' hidden tracking projectile destination');
   for(let i=frameIndex(d.frames,row[0]/1000);i<=frameIndex(d.frames,t/1000);i++)
    assert.ok(d.teams[f.target]===team||visible(d.frames[i][2]?.[f.target]?.[7],team),
     d.id+' tracking flight through an unseen target at '+t);
   return true;
  }
  if(f.key==='dragon_knight_breathe_fire'){
   const flight=b.flights.find(r=>r[5]===2&&r[9]===f.handle&&r[3]===f.actor&&r[0]<=t&&t<r[1]);
   const own=flight&&b.names[flight[2]]===f.key&&
     b.names[b.casts[flight[6]]?.[1]]===f.key&&b.casts[flight[6]][2]===f.actor&&
     b.casts[flight[6]][5]===flight[7]&&b.casts[flight[6]][0]<=t;
   assert.ok(own&&d.teams[f.actor]===team&&f.target===-1&&!f.targetHandle&&flight,
     d.id+' observer trajectory in '+side);
   return true;
  }
 }
 function area(z,{t,team}){
  if(z.key==='dragon_knight_fireball'){
   const row=b.regions.find(r=>r[2]===z.cast&&r[3]===z.owner&&(r[9]&15)===15&&r[0]<=t&&t<r[1]);
   assert.ok(row&&d.teams[z.actor]===team,d.id+' unverified Fireball point');
   assert.deepEqual(Array.from(z.point),row.slice(4,6));
  }
 }
 return {flight,area};
}
module.exports={begin
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
