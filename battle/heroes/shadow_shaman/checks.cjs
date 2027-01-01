'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {friendlyBadge, checkOverlap}=require('./shackles-overlap.cjs');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const shaman='shadow_shaman',E=shaman+'_ether_shock',H=shaman+'_voodoo',S=shaman+'_shackles',W=shaman+'_mass_serpent_ward',
 U=shaman+'_urnaconda',F=shaman+'_fowl_play',friend='modifier_'+S+'_ally',hexBreak='modifier_'+H+'_break';
const arr=v=>Array.from(v),marks=(scene,i,k)=>scene.badges.get(i)?.filter(r=>r.skill===k)??[];
for(const path of process.argv.slice(2)){
 const bytes=fs.readFileSync(path),d=JSON.parse(bytes),b=d.battle,m=load(d),i=m.slot(shaman),
  q=n=>b.names[n],pick=(xs,k)=>xs.filter(x=>x.key===k);
 assert.ok(i>=0);
 const casts=k=>b.casts.filter(c=>q(c[1])===k&&c[2]===i),is=m=>q(b.casts[m[2]][1]),
  regions=k=>b.regions.filter(z=>is(z)===k&&b.casts[z[2]][2]===i),
  shackle=t=>pick(m.at(t).channels,S).find(c=>c.actor===i),
  states=arr(m.run('statuses.flat().filter(s=>s.actor==="shadow_shaman")'));
 const allies=states.filter(s=>s.kind===friend);
 for(const a of allies){
  assert.equal(a.benefit,true);assert.equal(a.flags&7,0);
  friendlyBadge(d.id,a,marks(m.at(a.from+.04),a.target,S));
  assert.match(m.run('seekTime='+Number(a.from+.04)+';statusIcons('+a.target+')'),/友军连接/);
 }
 checkOverlap(d,m);
 for(const h of states.filter(s=>s.kind===hexBreak)){
  assert.ok(states.some(s=>s.kind==='modifier_'+H&&s.target===h.target&&s.from===h.from&&s.end===h.end));
 }
 const urnUnits=regions(U).filter(z=>z[9]&16),urnPads=regions(U).filter(z=>z[9]&2048);
 for(const ward of urnUnits){
  const pad=urnPads.find(z=>z[2]===ward[2]&&z[0]===ward[0]);
  assert.ok(pad&&pad[6]===225&&ward[7]===15000);
  assert.ok(!regions(W).some(z=>z[3]===ward[3]&&z[0]===ward[0]));
  const flight=b.flights.find(f=>q(f[2])===U&&f[6]===ward[2]);
  assert.ok(flight&&flight[1]===ward[0]);
 }
 const fowl=states.filter(s=>s.kind==='modifier_'+shaman+'_self_hex');
 const nonhero=b.channels.filter(r=>is(r)===S&&b.casts[r[2]][2]===i&&b.casts[r[2]][3]===-1);
 const pulses=b.hits.filter(r=>q(r[1])===S&&r[2]===i&&(r[12]&8192));
 const stats={id:d.id,casts:[E,H,S,W,U].map(k=>casts(k).length),allies:allies.length,
  fowl:fowl.length,ward:regions(W).filter(z=>z[9]&16).length,urn:urnUnits.length,pulses:pulses.length,
  nonhero:nonhero.length,breaks:states.filter(s=>s.kind===hexBreak).length,size:bytes.length};
 if(d.id==='9165199984'){
  const vi=m.slot('oracle'),mk=m.slot('monkey_king');
  assert.equal(marks(m.at(83.199),i,F).length,0);
  assert.equal(marks(m.at(83.234),i,F).length,1);
  assert.equal(marks(m.at(85),i,F).length,1,'transform survives separate damage reduction');
  assert.equal(marks(m.at(86.333),i,F).length,0);
  assert.equal(marks(m.at(85,'rad'),i,F).length,0,'opposing view does not get true body annotation');
  assert.equal(marks(m.at(85,'dire'),i,F).length,1);
  assert.ok(shackle(132.467)?.targetPoint);assert.equal(shackle(132.467).target,vi);
  assert.ok(marks(m.at(132.467),vi,S).length);
  assert.equal(pick(m.at(788.9).areas,W).filter(z=>z.unit).length,10);
  assert.ok(marks(m.at(828.3),mk,H).length>0);
  assert.ok(new Set(pick(m.at(1142.8).hits,E).filter(h=>!h.pulse).map(h=>h.target)).size>1);
 }
 if(d.id==='9165249190'){
  for(const [time,target,friendly] of [[1742,'riki',false],[1775.5,'invoker',true],[1817,'axe',true]]){
   const h=m.slot(target);assert.equal(shackle(time)?.target,h);assert.ok(shackle(time)?.targetPoint);
   assert.equal(marks(m.at(time),h,S).length>0,!friendly);
  }
 }
 if(d.id==='9166399965'){
  assert.ok(pick(m.at(1976.4).flights,U).length);
  assert.ok(!pick(m.at(1976.4).areas,U).length);
  const z=pick(m.at(1976.81).areas,U);
  assert.ok(z.some(a=>a.impact&&a.radius===225));assert.equal(z.filter(a=>a.unit).length,1);
  assert.ok(pick(m.at(1976.81).areas,W).filter(a=>a.unit).every(a=>a.radius===0));
 }
 if(d.id==='9169499873'){
  const t=4271.235,anchor=shackle(t),victim=m.slot('disruptor');
  assert.ok(anchor?.targetPoint&&anchor.target<0&&anchor.targetHandle>0);
  assert.ok(pick(m.at(t).hits,E).some(h=>h.pulse&&h.target===victim));
 }
 console.log(JSON.stringify(stats));
}
