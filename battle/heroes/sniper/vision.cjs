'use strict';
const assert=require('node:assert/strict');
function begin({d,b,index,frameIndex,visible,known,boundary}){
 for(const r of b.links)if(['sniper_assassinate','sniper_concussive_grenade'].includes(b.names[r[8]])){
  boundary(r[0]);boundary(r[9]);
 }
 for(const r of b.flights)if(['sniper_assassinate','sniper_concussive_grenade'].includes(b.names[r[2]])){
  boundary(r[0]);boundary(r[1]);
 }
 for(const z of b.regions)if(["sniper_shrapnel","sniper_assassinate","sniper_concussive_grenade"].includes(b.names[b.casts[z[2]]?.[1]])){
  boundary(z[0]);boundary(z[1]);boundary(z[14]);
 }
 function scene({all,s,t,team,side}){
  for(const a of s.aimBars||[]){
   assert.ok(known(a.actor,a.from,team)&&known(a.actor,t,team)&&a.elapsed===t-a.from&&
    all.aimBars.some(v=>v.actor===a.actor&&v.from===a.from),d.id+' hidden aim at '+t);
  }
  const verifyCopy=(a,modifier)=>{
   const row=b.regions.find(r=>r[3]===a.handle&&r[0]<=t&&t<r[1]&&b.names[r[25]]===modifier);
   assert.ok(row&&visible(row[8],team),d.id+' hidden '+modifier+' at '+t);
   let sample=[row[4],row[5],row[8]];
   for(let i=0;i<row[11].length&&row[11][i]<=t;i+=4)sample=row[11].slice(i+1,i+4);
   assert.ok(visible(sample[2],team),d.id+' hidden unit at '+t);
   assert.deepEqual(Array.from(a.point),sample.slice(0,2));
  };
  for(const a of s.crosshairs||[]){
   if(a.target===-1){
    assert.equal(d.teams[a.actor],team,d.id+' private copy crosshair');
    verifyCopy(a,'modifier_sniper_assassinate');
    continue;
   }
   // Combat log timestamps and the network packet may be two ticks apart.
   const lock=b.links.find(r=>Math.abs(r[0]-a.from)<=70&&r[1]===a.target&&r[3]===a.actor&&
    b.names[r[2]]==='modifier_sniper_assassinate'&&(r[9]===-1||r[9]+70>t));
   assert.ok(lock&&d.teams[a.actor]===team&&visible(lock[12],team)&&known(a.target,a.from,team)&&
    known(a.target,t,team)&&index.alive(a.target,t),d.id+' private crosshair at '+t);
   assert.deepEqual(Array.from(a.point),Array.from(index.hero(a.target,t,side)));
  }
  for(const a of s.copyDisarms||[])verifyCopy(a,'modifier_sniper_concussive_grenade_slow');
 }
 function flight(f,{t,team}){
  if(f.key==='sniper_assassinate'){
   const row=b.flights.find(r=>b.names[r[2]]===f.key&&r[5]===1&&r[3]===f.actor&&r[4]===f.target&&r[9]===f.handle&&r[0]<=t&&t<r[1]);
   assert.ok(row&&d.teams[f.actor]===team&&f.target>=0&&!f.targetHandle&&visible(row[14],team),
    d.id+' hidden tracking projectile source');
   assert.ok(known(f.target,row[0],team)&&known(f.target,t,team),d.id+' hidden tracking projectile destination');
   for(let i=frameIndex(d.frames,row[0]/1000);i<=frameIndex(d.frames,t/1000);i++)
    assert.ok(d.teams[f.target]===team||visible(d.frames[i][2]?.[f.target]?.[7],team),
     d.id+' tracking flight through an unseen target at '+t);
   return true;
  }
  if(f.key==='sniper_concussive_grenade'){
   const r=b.flights.find(r=>r[5]===2&&r[3]===f.actor&&r[6]===f.cast&&r[9]===f.handle&&r[0]<=t&&t<r[1]);
   assert.ok(r&&b.names[r[2]]===f.key&&b.casts[r[6]]?.[5]===r[7]&&d.teams[f.actor]===team&&
    f.target===-1&&!f.targetHandle,d.id+' hidden linear flight or latch');
   return true;
  }
 }
 function move(m,{t,team}){
  if(m.key==='sniper_concussive_grenade'){
   const r=b.moves.find(r=>r[2]===m.cast&&r[3]===m.actor&&r[0]<=t&&t<r[1]+1450&&
     r[4]===m.origin[0]&&r[5]===m.origin[1]);
   assert.ok(r&&visible(r[8],team)&&known(m.actor,r[0],team)&&known(m.actor,t,team)&&
     (t<r[1]||known(m.actor,r[1],team)),d.id+' unknown knockback path');
   return true;
  }
 }
 return {scene,flight,move};
}
module.exports={begin,
 fields:["aimBars","crosshairs","copyDisarms"]
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
