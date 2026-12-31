'use strict';
const assert=require('node:assert/strict');
function begin({d,b,index,visible,known}){
 function channel(c,{t,team}){
  if(c.key==='shadow_shaman_shackles'&&c.targetPoint){
   if(c.target>=0)assert.ok(known(c.target,t,team)&&index.alive(c.target,t),d.id+' hidden Shackles target');
   else{
    const row=b.channels.find(r=>r[2]===c.cast&&r[0]<=t&&t<r[1]);
    if(Array.isArray(row?.[10])){
     const track=row[10];let i=0;
     while(i+4<track.length&&track[i+4]<=t)i+=4;
     assert.ok(track[i]<=t&&visible(track[i+3],team)&&track[i+1]===c.targetPoint[0]&&
      track[i+2]===c.targetPoint[1],d.id+' hidden Shackles unit');
    }
   }
  }
 }
 function flight(f,{t,team,side}){
  if(f.key==='shadow_shaman_urnaconda'){
   const flight=b.flights.find(r=>r[5]===2&&r[9]===f.handle&&r[3]===f.actor&&r[0]<=t&&t<r[1]);
   const own=flight&&b.names[flight[2]]===f.key&&
     b.casts[flight[6]]?.[2]===f.actor&&b.casts[flight[6]]?.[5]===flight[7];
   assert.ok(own&&d.teams[f.actor]===team&&f.target===-1&&!f.targetHandle&&flight,
     d.id+' observer trajectory in '+side);
   return true;
  }
 }
 function badgeSource(m,target,{team}){
  if(m.skill==='shadow_shaman_fowl_play')assert.equal(d.teams[target],team,d.id+' true chicken in enemy view');
 }
 return {channel,flight,badgeSource};
}
module.exports={begin
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
