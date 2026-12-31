'use strict';
const assert=require('node:assert/strict');
function begin({d,b,visible,known,moments}){
 const tongues=new Map(),pulses=new Map();
 for(const row of b.regions){
  const c=b.casts[row[2]],key=b.names[c[1]];
  if(key==='largo_catchy_lick')tongues.set(row[2],row);
  if(key.startsWith('largo_song_'))pulses.set([c[0],c[2],key].join(':'),row);
 }
 moments([...tongues.values()],16);
 moments([...pulses.values()],16);
 function scene({s,t,team}){
  for(const z of s.licks){
   const row=tongues.get(z.cast);
   assert.ok(row&&row[3]===z.handle&&row[0]===z.from&&known(z.actor,z.from,team)&&known(z.actor,t,team),
    d.id+' unseen Lick caster at '+t);
   if(z.target>=0)assert.ok(known(z.target,z.from,team)&&known(z.target,t,team),d.id+' hidden Lick target at '+t);
   if(d.teams[z.target]!==team){
    let mask=row[8];
    for(let i=0;i<row[11].length&&row[11][i]<=t;i+=4)mask=row[11][i+3];
    assert.ok(visible(row[8],team)&&visible(mask,team),d.id+' hidden tongue endpoint at '+t);
   }
  }
  for(const beat of s.songs){
   assert.ok(known(beat.actor,beat.from,team)&&known(beat.actor,t,team),d.id+' unseen performer');
   for(const key of beat.keys){
    const row=pulses.get([beat.from,beat.actor,key].join(':'));
    assert.ok(row&&(d.teams[beat.actor]===team||visible(row[8],team)),d.id+' hidden song at '+t);
   }
  }
 }
 return {scene};
}
module.exports={begin,
 fields:["licks","songs"]
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
