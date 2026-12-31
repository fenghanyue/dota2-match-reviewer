'use strict';
const assert=require('node:assert/strict');
function begin({d,b,index,visible,known,boundary}){
 for(const r of b.links)if(['tusk_snowball','tusk_walrus_punch','tusk_walrus_kick','tusk_drinking_buddies'].includes(b.names[r[8]])){
  boundary(r[0]);boundary(r[9]);
  if(b.names[r[2]]==='modifier_tusk_snowball_movement')boundary(r[13]);
 }
 for(const z of b.regions)if(["tusk_ice_shards","tusk_walrus_kick"].includes(b.names[b.casts[z[2]]?.[1]])){
  boundary(z[0]);boundary(z[1]);boundary(z[14]);
 }
 function beforeCast(item,c,t,team){
  if(c&&item.key==='tusk_ice_shards'&&b.names[c[1]]===item.key&&item.from<=t&&c[0]-item.from<=70&&
     (team==null||d.teams[c[2]]===team)&&item.stones?.length===7)
   return b.regions.some(r=>r[2]===item.cast&&r[0]===item.from&&r[1]>t&&(r[9]&10)===10&&r[15]===item.owner)&&
    b.flights.some(f=>f[6]===item.cast&&f[5]===2&&f[7]===c[5]&&f[1]===item.from);
 }
 function scene({all,s,t,team}){
  for(const ball of s.snowballs||[]){
   const c=b.casts[ball.cast];
   assert.ok(c&&b.names[c[1]]==='tusk_snowball'&&c[0]<=t&&known(ball.actor,c[0],team)&&
    known(ball.actor,t,team)&&all.snowballs.some(x=>x.cast===ball.cast),d.id+' hidden Snowball at '+t);
   if(ball.target!=null)assert.ok(ball.target===c[3]&&known(ball.target,t,team),d.id+' hidden Snowball target');
   for(const seat of ball.passengers){
    assert.ok(known(seat.target,t,team)&&(!seat.copy||d.teams[seat.target]===team),d.id+' hidden Snowball passenger');
    assert.ok(all.snowballs.find(x=>x.cast===ball.cast).passengers.some(v=>v.handle===seat.handle));
   }
  }
 }
 function flight(f,{t,team}){
  if(f.key==='tusk_ice_shards'){
   const r=b.flights.find(r=>r[5]===2&&r[3]===f.actor&&r[6]===f.cast&&r[9]===f.handle&&r[0]<=t&&t<r[1]);
   assert.ok(r&&b.names[r[2]]===f.key&&b.casts[r[6]]?.[5]===r[7]&&d.teams[f.actor]===team&&
    f.target===-1&&!f.targetHandle,d.id+' hidden linear flight or latch');
   return true;
  }
 }
 function area(z,{t,team}){
  if(z.key==='tusk_ice_shards')assert.equal(d.teams[z.actor],team,d.id+' hidden ice wall');
  if(z.key==='tusk_walrus_kick'){
   const row=b.moves.find(r=>r[2]===z.cast&&r[9]===z.owner&&Math.abs(r[1]-z.from)<=70);
   assert.ok(row&&t>=z.from&&known(row[3],t,team)&&known(row[3],z.from,team)&&visible(row[8],team),
    d.id+' hidden kick landing');
  }
 }
 function move(m,{t,team,side}){
  if(m.key==='tusk_walrus_kick'||m.key==='tusk_drinking_buddies'){
   const r=b.moves.find(r=>r[2]===m.cast&&r[9]===m.handle&&r[3]===m.actor);
   assert.ok(r&&known(m.actor,t,team)&&known(m.actor,r[0],team)&&
    (!m.ended||visible(r[8],team)&&known(m.actor,r[1],team)),d.id+' hidden Tusk move');
   assert.deepEqual(Array.from(m.dest),m.ended?r.slice(6,8):Array.from(index.hero(m.actor,t,side)));
   return true;
  }
 }
 return {beforeCast,scene,flight,area,move};
}
module.exports={begin,
 fields:["snowballs"]
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
