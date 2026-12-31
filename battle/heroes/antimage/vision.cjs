'use strict';
const assert=require('node:assert/strict');
function begin({d,b,index,frameIndex,visible,known}){
 function scene({all,s,t,team}){
  for(const [j,m] of s.shields||[]){
   assert.ok(known(j,t,team)&&index.alive(j,t)&&all.shields.has(j)&&m.since<=t,d.id+' hidden Counterspell');
  }
  for(const m of s.reflections||[]){
   const c=b.casts[m.cast];
   assert.ok(b.names[c[1]]==='antimage_counterspell'&&c[10]&256&&known(m.actor,t,team)&&known(m.actor,c[0],team));
   if(m.aim||m.spell)assert.ok(visible(c[4],team)&&known(c[3],t,team)&&known(c[3],c[0],team),d.id+' hidden reflected spell');
  }
 }
 function reflected(f,{t,team}){
  if(f.reflected&&d.heroNames[f.actor]==='antimage'){
   const row=b.flights.find(r=>b.names[r[2]]===f.key&&r[5]===1&&r[3]===f.actor&&r[4]===f.target&&r[9]===f.handle&&r[0]<=t&&t<r[1]);
   assert.ok(row&&d.teams[f.actor]===team&&f.target>=0&&!f.targetHandle&&visible(row[14],team),
    d.id+' hidden tracking projectile source');
   assert.ok(known(f.target,row[0],team)&&known(f.target,t,team),d.id+' hidden tracking projectile destination');
   for(let i=frameIndex(d.frames,row[0]/1000);i<=frameIndex(d.frames,t/1000);i++)
    assert.ok(d.teams[f.target]===team||visible(d.frames[i][2]?.[f.target]?.[7],team),
     d.id+' tracking flight through an unseen target at '+t);
   return true;
  }
 }
 return {scene,reflected};
}
module.exports={begin,
 fields:["shields","reflections"],
 flags:{"flight":["reflected"]}
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
