'use strict';
const assert=require('node:assert/strict');
function begin({d,b,visible,known}){
 function scene({s,t,team}){
  for(const l of s.curseLines||[])
   assert.ok(known(l.source,t,team)&&known(l.target,t,team),d.id+' hidden forced attack at '+t);
  for(const z of s.iceRings||[])assert.ok(z.target!=null?known(z.target,t,team):d.teams[z.actor]===team);
 }
 function nativeFlight(f,{t,team}){
  if(f.key==='winter_wyvern_splinter_blast'){
   const c=b.casts[f.cast],r=b.flights.find(a=>a[6]===f.cast&&a[9]===f.handle&&a[0]<=t);
   assert.ok(r&&d.teams[f.actor]===team&&r[4]===f.target&&b.names[r[2]]===f.key);
   if(f.target>=0)assert.ok(visible(r[14],team)&&known(f.target,r[0],team)&&known(f.target,t,team));
   if(c[3]<0){
    const first=b.flights.find(a=>a[6]===f.cast&&a[7]===c[5]&&a[16]===c[6]);
    const when=f.shard?r[0]:t;
    assert.ok(first&&d.creeps?.tracks.some(u=>u[0]===first[8]&&u[5]<=first[0]&&when<u[4]),
     d.id+' missing public pivot at '+t);
   }else if(f.shard)assert.ok(known(c[3],r[0],team));
   return true;
  }
 }
 return {scene,nativeFlight};
}
module.exports={begin,
 fields:["curseLines","iceRings"]
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
