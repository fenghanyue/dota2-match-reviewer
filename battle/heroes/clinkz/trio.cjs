'use strict';
const assert=require('node:assert/strict');
const army='clinkz_burning_army',barrage='clinkz_burning_barrage';
const launches=s=>s['channel_tick=arrows']==='-'?[]:s['channel_tick=arrows'].split(' ').map(pair=>pair.split('=').map(Number));
const rank=2,matches=14;
function ledger({samples,total}){
 const distribution=Array(6).fill(0);
 for(const s of samples){
  const casts=launches(s);
  assert.equal(casts.length,s[barrage],s.id);
  assert.equal(casts.reduce((n,[,m])=>n+m,0),s.arrows,s.id);
  let prev=0;
  for(const [tick,n] of casts){
   assert.ok(tick>prev&&n>=1&&n<=6,s.id);
   distribution[n-1]++;prev=tick;
  }
 }
 assert.deepEqual(distribution,[5,3,26,47,33,70]);
 assert.deepEqual([army,barrage,'arrows'].map(total),[5,184,862]);
}
const active=s=>s[barrage]||s[army];
function checkReplay(s,d){
 const b=d.battle,j=d.heroNames.indexOf('clinkz'),launchesByTick=[],armies=[];
 assert.equal(String(d.id),s.id);
 const counts=new Map();
 const {at}=require('../../../scripts/battle-tests/player.cjs').load(d);
 const live=(ms,cast)=>at(ms/1000).channels.find(c=>c.cast===cast);
 for(const f of b.flights)if(f[3]===j&&f[5]===2&&b.names[f[2]]===barrage){
  const i=f[6],c=b.casts[i];
  assert.ok(c&&c[2]===j&&c[1]===f[2]&&c[5]===f[7],s.id+' unbound arrow '+f[9]);
  const shot=ms=>at(ms/1000).flights.find(r=>r.cast===i&&r.barrage&&r.handle===f[9]);
  assert.ok(shot(f[0])&&shot(f[1]-1)&&!shot(f[1]),s.id+' arrow lifetime '+f[9]);
  counts.set(i,(counts.get(i)||0)+1);
 }
 const channels=new Map(b.channels.map(r=>[r[2],r]));
 for(const [i,c] of b.casts.entries())if(c[2]===j){
  if(b.names[c[1]]===barrage){
   assert.ok(channels.has(i),s.id+' missing channel '+c[8]);
   const [start,end]=channels.get(i);
   assert.ok(live(start,i)?.aim&&!live(end,i),s.id+' channel boundaries '+c[8]);
   launchesByTick.push([c[8],counts.get(i)||0]);
  }else if(b.names[c[1]]===army){
   const bodies=b.regions.filter(r=>r[2]===i&&b.names[r[25]]==='npc_dota_clinkz_skeleton_archer');
   assert.equal(bodies.length,6,s.id);
   armies.push(...bodies.map(r=>r[3]));
  }
 }
 assert.deepEqual(launchesByTick,launches(s),s.id);
 assert.equal(new Set(armies).size,s[army]*6,s.id);
 console.log('PASS',s.id,'army archers',armies.length,'channels',s[barrage],'arrows',s.arrows);
}
module.exports={rank,matches,ledger,active,checkReplay};
