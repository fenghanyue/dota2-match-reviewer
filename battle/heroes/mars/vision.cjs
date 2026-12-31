'use strict';
const assert=require('node:assert/strict');
function begin({d,b,visible,known,boundary,boundaries}){
 if(boundaries){
  for(const r of b.links)if(/^mars_/.test(b.names[r[8]])){boundary(r[0]);boundary(r[9]);}
  for(const r of b.phases||[])if(b.names[r[3]]==='mars_bulwark'){boundary(r[0]);boundary(r[1]);}
 }
 function includeSample(table,r){
  if(table==='links')return b.names[r[8]]?.startsWith('mars_');
  if(table==='moves')return b.names[b.casts[r[2]][1]].startsWith('mars_');
  if(table==='phases')return b.names[r[3]]==='mars_bulwark';
 }
 function scene({s,t,team}){
  const hero='mars';
  for(const cue of s[hero]||[]){
   const c=b.casts[cue.cast];
   assert.ok(known(cue.actor,t,team),d.id+' hidden '+hero+' source at '+t);
   if(c)assert.ok(c[0]<=t&&known(c[2],c[0],team),d.id+' hidden '+hero+' cast at '+t);
   if(cue.target!=null&&cue.target>=0)
    assert.ok(known(cue.target,t,team),d.id+' hidden '+hero+' target at '+t);
  }
 }
 function flight(f,{t,team}){
  if(f.key==='mars_spear'){
   assert.equal(d.heroNames[f.actor],'mars',d.id+' copied flight');
   const r=b.flights.find(r=>r[5]===2&&r[3]===f.actor&&r[6]===f.cast&&r[9]===f.handle&&r[0]<=t&&t<r[1]);
   assert.ok(r&&b.names[r[2]]===f.key&&b.casts[r[6]]?.[5]===r[7]&&d.teams[f.actor]===team&&
    f.target===-1&&!f.targetHandle,d.id+' hidden linear flight or latch');
   return true;
  }
 }
 function badge(m,target,options,{t,team}){
  assert.ok(options.some(r=>r.from<=t&&t<r.end&&
     (d.teams[target]===team||visible(r.mask,team)&&known(target,r.from,team))&&
     (d.teams[target]===team||d.teams[r.actor]===team||
       visible(r.mask,team)&&known(r.actor,r.from,team)&&known(r.actor,t,team))),
   d.id+' hidden status source at '+t+' '+m.key);
  return true;
 }
 return {includeSample,scene,flight,badge};
}
module.exports={begin,
 sampling:{"pool":"channel-boundaries","rows":["links","moves","phases"]},
 fields:["mars"],
 details:["spear"]
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
