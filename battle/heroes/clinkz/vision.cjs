'use strict';
const assert=require('node:assert/strict');
function begin({d,b,visible,known}){
 const clinkz=d.heroNames.indexOf('clinkz');
 const archers=new Map();
 for(const r of b.regions)if(b.names[r[25]]==='npc_dota_clinkz_skeleton_archer'){
  if(!archers.has(r[3]))archers.set(r[3],[]);
  archers.get(r[3]).push(r);
 }
 function scene({s,t,team}){
  if(d.teams[clinkz]!==team){
   assert.ok(!s.flights.some(f=>f.barrage)&&!s.clinkzUnitHits?.length,d.id+' private barrage at '+t);
   for(const a of s.clinkzArchers||[]){
    const row=archers.get(a.handle)?.find(r=>r[0]<=t&&r[14]<=t&&t<r[1]);
    assert.ok(row,d.id+' absent archer at '+t);
    let mask=row[8];
    for(let i=0;i<row[11].length&&row[11][i]<=t;i+=4)mask=row[11][i+3];
    assert.ok(visible(mask,team),d.id+' hidden archer at '+t);
    if(a.key)assert.ok(visible(row[8],team)&&a.cast===row[2]&&known(clinkz,t,team)&&
     known(clinkz,b.casts[row[2]][0],team),d.id+' hidden archer source at '+t);
   }
  }
 }
 function flight(f,{t,team}){
  if(f.key==='clinkz_burning_barrage'){
   const r=b.flights.find(r=>r[5]===2&&r[3]===f.actor&&r[6]===f.cast&&r[9]===f.handle&&r[0]<=t&&t<r[1]);
   assert.ok(r&&b.names[r[2]]===f.key&&b.casts[r[6]]?.[5]===r[7]&&d.teams[f.actor]===team&&
    f.target===-1&&!f.targetHandle,d.id+' hidden linear flight or latch');
   return true;
  }
 }
 function aim(item,c,click,{s,t,team}){
  if(item.key==='clinkz_burning_barrage'){
   assert.ok(s.channels.includes(item)&&d.teams[c[2]]===team&&c[3]===-1,d.id+' private barrage direction');
   const arrow=b.flights.find(r=>r[6]===item.cast&&r[5]===2&&r[0]<=t);
   const channel=b.channels.find(r=>r[2]===item.cast&&r[0]<=t&&t<r[1]);
   assert.ok(arrow||channel?.[8]>0&&channel[9]>0,d.id+' unobserved direction');
   return true;
  }
 }
 return {scene,flight,aim};
}
module.exports={begin,
 fields:["clinkzArchers","clinkzUnitHits"]
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
