// Compare the real launch packets counted by BattleTrioAudit with the
// exported flights, by server tick of the hero's cast (not game clock).
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const ledger=path.join(__dirname,'../docs/battle/full-map/legion-kez-clinkz.tsv');
const [header,...lines]=fs.readFileSync(ledger,'utf8').trim().split('\n').map(line=>line.split('\t'));
const army='clinkz_burning_army',barrage='clinkz_burning_barrage';
const samples=lines.map(row=>Object.fromEntries(header.map((k,i)=>[k,i===0||i===header.length-1?row[i]:Number(row[i])])));
const launches=s=>s['channel_tick=arrows']==='-'?[]:s['channel_tick=arrows'].split(' ').map(pair=>pair.split('=').map(Number));
function checkLedger(){
 assert.equal(samples.length,45);
 assert.equal(new Set(samples.map(s=>s.id)).size,45);
 const counts=['legion_commander','kez','clinkz'].map(hero=>samples.filter(s=>
  header.some(k=>k.startsWith(hero+'_')&&s[k]>0)).length);
 assert.deepEqual(counts,[22,15,14]);
 const total=k=>samples.reduce((n,s)=>n+s[k],0);
 const distribution=Array(6).fill(0);
 for(const s of samples){
  assert.equal(s.kez_grappling_claw,s.tree+s.unit,s.id);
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
 assert.deepEqual(['unit','tree',army,barrage,'arrows'].map(total),[380,251,5,184,862]);
}
// --all checks the 45 raw ledgers against actual cast rows, and checks
// anchor geometry against the independently classified combat-log targets.
function checkSkills(s,d){
 const b=d.battle,actor=c=>d.heroNames[c[2]],counts=new Map();
 assert.equal(String(d.id),s.id);
 for(const c of b.casts){
  const k=b.names[c[1]];
  if(c[2]>=0&&k.startsWith(actor(c)+'_'))counts.set(k,(counts.get(k)||0)+1);
 }
 for(const key of header.slice(1,header.indexOf('unit')))
  assert.equal(counts.get(key)||0,s[key],s.id+' '+key);
 const units=new Set(),trees=new Set(),odds=new Set();
 let model;
 for(const z of b.regions){
  const i=z[2],c=b.casts[i],k=b.names[c[1]];
  if(actor(c)==='kez'&&k==='kez_grappling_claw'&&(z[9]&512)&&z[20]>0){
   assert.ok(z[1]>=z[0]&&z[16]>0&&z[17]>0,s.id+' claw anchor '+i);
   // Four point-blank unit casts create and destroy the particle in the
   // same packet. The real tracking projectile and hit survive separately.
   if(z[1]===z[0]){
    assert.ok(c[3]>=0&&c[7]===z[3]&&Math.hypot(z[4]-z[16],z[5]-z[17])<150,s.id);
    const hit=b.hits.find(h=>h[1]===c[1]&&h[2]===c[2]&&h[3]===c[3]&&h[0]>=c[0]&&h[0]<=c[0]+70);
    model??=require('./test-battle.cjs').load(d);
    const launch=model.at((c[0]+1)/1000);
    assert.equal(launch.flights.filter(f=>f.cast===i).length,1,s.id);
    assert.ok(!launch.kez.some(cue=>cue.kind==='hook'),s.id);
    assert.ok(hit&&model.at(hit[0]/1000).hits.some(h=>h.key===k&&h.target===c[3]),s.id);
   }
   (z[3]===0?trees:units).add(i);
  }
  if(actor(c)==='legion_commander'&&k==='legion_commander_overwhelming_odds'&&(z[9]&2048))odds.add(i);
 }
 assert.equal(units.size,s.unit,s.id+' unit anchors');
 assert.equal(trees.size,s.tree,s.id+' tree anchors');
 assert.equal(odds.size,s.legion_commander_overwhelming_odds,s.id+' odds circles');
 console.log('PASS',s.id,'casts and geometry');
}
function checkReplay(s,d){
 const b=d.battle,j=d.heroNames.indexOf('clinkz'),launchesByTick=[],armies=[];
 assert.equal(String(d.id),s.id);
 const counts=new Map();
 const {at}=require('./test-battle.cjs').load(d);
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
module.exports={checkLedger};
if(require.main===module){
 checkLedger();
 const dirs=process.argv.slice(2),all=dirs[0]==='--all';
 if(all)dirs.shift();
 if(all||dirs.length)for(const s of samples)if(all||s[barrage]||s[army]){
  const file=dirs.map(dir=>path.join(dir,s.id+'.json')).find(p=>fs.existsSync(p));
  assert.ok(file,'Missing export for '+s.id);
  const d=JSON.parse(fs.readFileSync(file,'utf8'));
  if(all)checkSkills(s,d);
  if(s[barrage]||s[army])checkReplay(s,d);
 }
}
