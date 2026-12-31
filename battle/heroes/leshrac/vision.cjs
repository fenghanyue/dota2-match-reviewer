'use strict';
const assert=require('node:assert/strict');
function begin({d,b,known,moments}){
 moments((b.phases??[]).filter(r=>b.names[r[3]].startsWith('leshrac_')),20);
 moments(b.regions.filter(r=>b.names[b.casts[r[2]][1]]==='leshrac_split_earth'),20);
 function scene({all,s,t,team}){
  for(const z of s.splitEarth){
   if(!z.secondary)assert.equal(d.teams[d.heroNames.indexOf('leshrac')],team,d.id+' private Split Earth at '+t);
   assert.ok(z.from<=t&&all.splitEarth.some(a=>a.from===z.from&&a.radius===z.radius&&a.impact===z.impact));
   assert.ok(!('actor' in z)&&!('target' in z)&&!('cast' in z),'ground telegraph exposed a hero');
  }
  for(const a of s.leshAuras){
   if(a.frozen)assert.equal(d.teams[a.actor],team,d.id+' hidden death location');
   else assert.ok(known(a.actor,a.from,team)&&known(a.actor,t,team),d.id+' hidden moving aura');
  }
  for(const z of s.stormBolts){
   for(const slot of [z.actor,z.previous,z.target])if(slot>=0)
    assert.ok(known(slot,z.from,team)&&known(slot,t,team),d.id+' hidden lightning endpoint at '+t);
   assert.ok(all.stormBolts.some(a=>a.handle===z.handle&&a.from===z.from));
  }
 }
 return {scene};
}
module.exports={begin,
 fields:["splitEarth","leshAuras","stormBolts"]
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
