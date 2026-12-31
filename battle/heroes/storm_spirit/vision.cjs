'use strict';
const assert=require('node:assert/strict');
function begin({d,b,index,visible,known}){
 function badge(m,target,options,{t,team}){
  assert.ok(options.some(r=>r.from<=t&&t<r.end&&
     (d.teams[target]===team||visible(r.mask,team)&&known(target,r.from,team))&&
     (d.teams[target]===team||d.teams[r.actor]===team||
       visible(r.mask,team)&&known(r.actor,r.from,team)&&known(r.actor,t,team))),
   d.id+' hidden status source at '+t+' '+m.key);
  return true;
 }
 function move(m,{s,t,team,side}){
  if(m.key==='storm_spirit_ball_lightning'||m.key==='storm_spirit_electric_vortex'){
   const ball=m.key==='storm_spirit_ball_lightning';
   const row=b.moves.find(r=>r[2]===m.cast&&r[3]===m.actor&&r[0]<=t&&t<r[1]+(ball?320:0));
   assert.ok(row&&(d.teams[m.actor]===team||visible(row[8],team))&&known(m.actor,row[0],team)&&
     known(m.actor,t,team),d.id+' Storm Spirit movement in fog at '+t);
   if(ball){
    if(d.teams[m.actor]!==team)assert.ok(!m.trail?.length,d.id+' private ball trail');
    if(m.ended)assert.ok(row[1]<=t&&known(m.actor,row[1],team),d.id+' premature ball endpoint');
   }else assert.ok(s.badges.get(m.actor)?.some(v=>v.detail==='storm-pull'),d.id+' unconfirmed vortex');
   if(!m.ended)assert.deepEqual(Array.from(m.dest),Array.from(index.hero(m.actor,t,side)));
   return true;
  }
 }
 return {badge,move};
}
module.exports={begin,
 details:["storm-pull","storm-immune"]
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
