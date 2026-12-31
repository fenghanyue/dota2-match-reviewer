'use strict';
const assert=require('node:assert/strict');
function begin({d,b,index,records,visible,known}){
 function badge(m,target,options,{t,side}){
  assert.ok(d.heroNames[target]==='riki'&&index.hero(target,t,side)&&
   records[target].get('modifier_invisible')?.some(r=>r.from<=t&&t<r.end),d.id+' unobserved cloak');
  return true;
 }
 function area(z,{t,side}){
  if(z.key==='riki_tricks_of_the_trade'){
   const row=b.regions.find(r=>r[2]===z.cast&&r[3]===z.owner),c=b.casts[z.cast];
   assert.ok(row&&row[0]<=t&&t<row[1],d.id+' expired Tricks area');
   if(row[9]&32&&c[3]>=0)assert.deepEqual(Array.from(z.point),Array.from(index.hero(c[3],t,side)));
  }
 }
 function move(m,{t,team}){
  if(m.key==='riki_blink_strike'){
   const row=b.moves.find(r=>r[2]===m.cast&&r[3]===m.actor&&r[0]<=t&&t<r[0]+420);
   assert.ok(row&&known(m.actor,row[0],team)&&known(m.actor,t,team)&&
    (d.teams[m.actor]===team||visible(row[8],team)),d.id+' hidden Blink Strike');
   assert.deepEqual(Array.from(m.dest),row.slice(6,8));
   return true;
  }
 }
 return {badge,area,move};
}
module.exports={begin,
 details:["riki-fade"]
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
