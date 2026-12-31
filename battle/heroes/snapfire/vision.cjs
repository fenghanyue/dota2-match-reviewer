'use strict';
const assert=require('node:assert/strict');
function begin({d,b}){
 function flight(f,{t,team}){
  if(['snapfire_scatterblast','snapfire_firesnap_cookie','snapfire_mortimer_kisses'].includes(f.key)){
   const row=b.flights.find(r=>b.names[r[2]]===f.key&&r[9]===f.handle&&r[3]===f.actor&&r[0]<=t&&t<r[1]);
   const cast=b.casts[row?.[6]];
   assert.ok(row&&cast&&d.teams[f.actor]===team&&cast[2]===f.actor&&row[7]===cast[5]&&cast[0]<=t,
    d.id+' hidden Snapfire launch');
   if(row[5]===1)assert.ok(f.key==='snapfire_firesnap_cookie'&&d.teams[f.target]===team&&cast[3]===f.target&&
     cast[7]===row[8],d.id+' hidden Cookie target');
   else assert.ok(row[5]===2&&f.target===-1&&!f.targetHandle,d.id+' hidden fireball target');
   return true;
  }
 }
 return {flight};
}
module.exports={begin
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
