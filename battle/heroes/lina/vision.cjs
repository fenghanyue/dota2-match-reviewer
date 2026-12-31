'use strict';
const assert=require('node:assert/strict');
function begin({d,b,visible,known}){
 function flight(f,{t,team,side}){
  if(f.key==='lina_dragon_slave'){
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
  if(z.key==='lina_laguna_blade'){
   const row=b.regions.find(r=>r[2]===z.cast&&r[3]===z.owner&&r[13]===3);
   assert.ok(row&&visible(row[8],team)&&z.target>=0&&known(z.target,z.from,team)&&known(z.target,t,team)&&
    known(z.actor,z.from,team)&&known(z.actor,t,team),d.id+' hidden Laguna Blade endpoint');
   assert.deepEqual(Array.from(z.axis),row.slice(16,18));
  }
  if(z.key==='lina_light_strike_array'&&d.teams[z.actor]!==team){
   const row=b.regions.find(r=>r[2]===z.cast&&r[3]===z.owner);
   assert.ok(row&&visible(row[8],team)&&!z.warning&&row[18]<=t&&(row[9]&1024),d.id+' private LSA warning');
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
