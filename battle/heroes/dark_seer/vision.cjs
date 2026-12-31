'use strict';
const assert=require('node:assert/strict');
function begin({d,b,index,visible,known,moments}){
 moments(b.seerUnits||[],24);
 function scene({s,t,team}){
  for(const u of s.seerUnits||[]){
   const typeKey=u.copy?u.key==='dark_seer_wall_of_replica'?1:2:u.radius?4:u.origin?3:0;
   // A refreshed Ion Shell can overlap the previous track on the same unit.
   const r=b.seerUnits.find(r=>r[2]===typeKey&&r[5]===u.handle&&r[0]<=t&&t<r[1]&&
    (typeKey!==0||r[0]===u.from));
   assert.ok(r&&r[2]<=4,d.id+' unverified copy');
   const [from,,type,actor,target,,,,,,path]=r;
   let i=0;while(i+4<path.length&&path[i+4]<=t)i+=4;
   assert.deepEqual(Array.from(u.point),path.slice(i+1,i+3));
   if(type===0||type===3){
    assert.ok(known(actor,from,team)&&known(actor,t,team));
    if(type===0||d.teams[target]!==team)assert.ok(visible(path[i+3],team));
    if(type===3)assert.ok(known(target,from,team)&&known(target,t,team));
   }else assert.equal(d.teams[actor],team,d.id+' private replica or trail');
  }
 }
 function move(m,{t,team,side}){
  if(m.key==='dark_seer_vacuum'){
   const row=b.moves.find(r=>r[2]===m.cast&&r[3]===m.actor&&r[0]<=t&&t<r[1]);
   assert.ok(row&&(d.teams[m.actor]===team||visible(row[8],team))&&known(m.actor,row[0],team)&&known(m.actor,t,team));
   assert.deepEqual(Array.from(m.dest),Array.from(index.hero(m.actor,t,side)));
   return true;
  }
 }
 return {scene,move};
}
module.exports={begin,
 fields:["seerUnits"],
 raw:["seerUnits"]
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
