'use strict';
module.exports=function runFixtureTests(
 {fs,fixture,load,impale,assert,voodoo,drain,finger}
){
 const slices=Object.fromEntries(JSON.parse(fs.readFileSync(fixture,'utf8')).map(s=>[s.tag,s]));
 const card=(m,t,j,side='all')=>m.run('seekTime='+t+';view="'+side+'";statusIcons('+j+')');

 // 1. 3-spike +600 range Impale & stun badge (9166249949 @ 47:15.500)
 {
  const m=load(slices.impale_cone),api=m.run('BattleIndex');
  const s=m.at(2835.6,'all');
  const spikes=s.flights.filter(f=>f.key===impale);
  assert.equal(spikes.length,3,'3-spike impale must show 3 linear flights');
  for(const f of spikes)assert.deepEqual([...f.cone.slice(2)],[140,140]);
  // Verify modifier_lion_impale classifies as stun and appears on hit victim
  const stunHit=slices.impale_cone.events.find(e=>e[2]==='modifier_add'&&e[5]==='modifier_lion_impale');
  assert.ok(stunHit,'impale stun event present');
  assert.equal(api.category('modifier_lion_impale',0),'stun');
  const st=m.at(stunHit[1]+.2,'all');
  const victim=slices.impale_cone.heroNames.indexOf(stunHit[4]);
  assert.ok(st.badges.get(victim)?.some(b=>b.key==='modifier_lion_impale'&&b.rank===1));
 }

 // 2. Rubick stolen Impale with Curiosity AoE width > 140 (9166599927 @ 29:14.567)
 {
  const m=load(slices.impale_rubick);
  const fl=slices.impale_rubick.battle.flights.find(f=>f[5]===2);
  assert.ok(fl&&fl[18]>140&&fl[18]===fl[19],'Rubick Curiosity impale width > 140');
  const live=m.at((fl[0]+100)/1000,'all').flights.find(f=>f.key===impale);
  assert.ok(live&&live.cone[2]===fl[18]);
 }

 // 3. AoE Hex hitting Dazzle + Razor (9166249949 @ 39:06.433) + fog privacy + rewind
 {
  const d=slices.voodoo_aoe,m=load(d),api=m.run('BattleIndex');
  assert.equal(api.category('modifier_lion_voodoo',4),'stun','Hex must override silence flag');
  assert.ok(api.chosen(m.index.p,'skill',voodoo),'lion_voodoo enabled in default skill mode');
  const at=2346.5,all=m.at(at,'all'),dire=m.at(at,'dire'),rad=m.at(at,'rad');
  assert.equal(all.areas.filter(a=>a.key===voodoo&&a.impact&&a.radius===250).length,1);
  assert.equal(dire.areas.filter(a=>a.key===voodoo&&a.impact&&a.radius===250).length,1);
  assert.equal(rad.areas.filter(a=>a.key===voodoo).length,0,'enemy view must never see AoE Hex click circle');
  const hexes=all.itemControls.filter(x=>x.key===voodoo&&!x.ended);
  assert.deepEqual(Array.from(hexes,x=>x.target).sort((a,b)=>a-b),[2,4],'Dazzle (2) & Razor (4) both hexed');
  assert.ok(hexes.find(x=>x.target===2).normal>hexes.find(x=>x.target===4).normal,'per-target status resistance duration');
  // Rewind consistency
  m.at(2349.5,'all');m.at(2346.0,'all');
  assert.deepEqual(m.at(at,'all').itemControls,all.itemControls);
  // Hidden caster in fog: enemy sees only generic stun badge, no Hex countdown or AoE circle
  const fog=structuredClone(d);
  fog.battle.casts[0][4]=10; // Dire only
  for(const e of fog.events)if(e[5]==='modifier_lion_voodoo')e[10]=10;
  const fm=load(fog);
  assert.equal(fm.at(at,'rad').itemControls.length,0);
  assert.equal(fm.at(at,'rad').areas.length,0);
  assert.equal(fm.at(at,'rad').badges.get(2)[0].skill,null);
 }

 // 4. Empty AoE Hex miss -> NO AoE circle (9166249949 @ 54:05.867)
 {
  const m=load(slices.voodoo_miss);
  assert.equal(slices.voodoo_miss.battle.regions.length,0);
  assert.equal(m.at(3245.9,'all').areas.length,0);
  assert.equal(m.at(3245.9,'all').itemControls.length,0);
 }

 // 5. Dispelled Hex (9167599923 @ 35:39.567)
 {
  const m=load(slices.voodoo_purge);
  const live=m.at(2139.0,'all').itemControls.filter(x=>x.key===voodoo&&!x.ended);
  assert.equal(live.length,1);
  assert.ok(live[0].remaining>1500,'live countdown must not predict future dispel');
  const after=m.at(2139.65,'all').itemControls.filter(x=>x.key===voodoo);
  assert.equal(after.length,1);
  assert.ok(after[0].ended&&after[0].purged,'dispelled Hex shows purged state');
 }

 // 6. Shard 3-target Mana Drain (9166249949 @ 40:59.100: SB + Razor + Giant Wolf) + immunity + vision + layers
 {
  const m=load(slices.drain_shard),api=m.run('BattleIndex');
  assert.ok(api.chosen(m.index.p,'skill',drain),'lion_mana_drain enabled in default skill mode');
  const at=2459.5,all=m.at(at,'all'),dire=m.at(at,'dire'),rad=m.at(at,'rad');
  const beams=all.connections.filter(x=>x.key===drain);
  assert.equal(beams.length,3,'Shard drains 3 targets simultaneously');
  assert.deepEqual(Array.from(beams,x=>x.target).sort((a,b)=>a-b),[-1,3,4]);
  assert.ok(beams.every(x=>x.ally===false));
  assert.equal(dire.connections.filter(x=>x.key===drain).length,3,'caster team sees all 3 beams');
  assert.equal(rad.connections.filter(x=>x.key===drain).length,0,'enemy team never sees connections');
  assert.ok(all.badges.get(5)?.some(b=>b.key==='modifier_lion_mana_drain_immunity'&&b.rank===4),'Shard immunity buff badge');
  // Neutral layer hides only Giant Wolf beam
  m.index.p.layers.neutrals=false;
  assert.equal(m.at(at,'all').connections.filter(x=>x.key===drain).length,2);
  m.index.p.layers.neutrals=true;
  // Independent break times: Giant Wolf ends at 2461534 while Razor + SB continue to 2461600
  assert.equal(m.at(2461.55,'all').connections.filter(x=>x.key===drain).length,2);
  assert.equal(m.at(2461.6,'all').connections.filter(x=>x.key===drain).length,0);
 }

 // 7. Non-Shard single-target Mana Drain (casterSerial=0) + malformed rejection + legacy fallback
 {
  const d=slices.drain_single,m=load(d);
  assert.equal(d.battle.connections[0][5],0,'non-Shard casterSerial is 0');
  assert.equal(m.at(439.2,'all').connections.filter(x=>x.key===drain).length,1);
  const broken=structuredClone(d);
  broken.battle.connections[0][6]=0;
  assert.throws(()=>load(broken),/connections/);
  const legacy=structuredClone(d);
  delete legacy.battle;
  assert.equal(load(legacy).at(439.2,'all').connections.length,0);
 }

 // 8. Ally Mana Drain (9166599927 @ 12:33.567 Lion -> PA)
 {
  const m=load(slices.drain_ally);
  const beams=m.at(754.0,'all').connections.filter(x=>x.key===drain);
  assert.equal(beams.length,1);
  assert.equal(beams[0].ally,true,'ally Mana Drain flagged ally=true');
  const pa=slices.drain_ally.heroNames.indexOf('phantom_assassin');
  assert.match(card(m,754.0,pa),/传蓝/);
 }

 // 9. Scepter Finger + splash + Lotus reflection (9166249949 @ 54:03.067) + 3 hero hits at 54:03.333 + Punch + Kill Counter
 {
  const m=load(slices.finger_lotus);
  assert.equal(m.at(3243.066,'all').areas.filter(a=>a.key===finger).length,0,'no beam before cast');
  const mid=m.at(3243.2,'all');
  const beams=mid.areas.filter(a=>a.key===finger);
  const prim=beams.filter(a=>!a.secondary&&!a.reflected);
  const splash=beams.filter(a=>a.secondary&&!a.reflected);
  const reflPrim=beams.filter(a=>!a.secondary&&a.reflected);
  const reflSplash=beams.filter(a=>a.secondary&&a.reflected);
  assert.equal(prim.length,1);assert.equal(prim[0].radius,325);
  assert.equal(splash.length,3,'Faceless Void + 2 illusions splashed');
  assert.equal(reflPrim.length,1);assert.equal(reflPrim[0].radius,325);
  assert.equal(reflSplash.length,1,'Lotus reflected Scepter splash onto siege creep');
  // 0.25s later at 54:03.334: beams gone, 3 hero damages settle
  const settle=m.at(3243.334,'all');
  assert.equal(settle.areas.filter(a=>a.key===finger).length,0,'beams end at damage settle');
  const fHits=settle.hits.filter(h=>h.key===finger);
  assert.equal(fHits.length,3,'3 hero hits settle at 54:03.333 (SB, Void, reflected Lion)');
  assert.deepEqual(Array.from(fHits,h=>[h.actor,h.target]).sort(),[[3,5],[5,1],[5,3]]);
  // Fist of Death buff & Kill Counter (38 stacks) in Lion details
  assert.ok(settle.badges.get(5)?.some(b=>b.key==='modifier_lion_finger_punch'&&b.rank===4));
  const detailHtml=card(m,3243.4,5);
  assert.match(detailHtml,/死亡之指 · 重拳/);
  assert.match(detailHtml,/38 层/);
  // Rewind consistency
  assert.deepEqual(m.at(3243.2,'all').areas.filter(a=>a.key===finger),beams);
 }

 // 10. Soulbind double Finger + Lotus reflection (9166249949 @ 46:08.267)
 {
  const m=load(slices.finger_soulbind);
  const beams=m.at(2768.35,'all').areas.filter(a=>a.key===finger);
  assert.equal(beams.filter(a=>!a.reflected).length,2,'Soulbind creates 2 primary beams');
  assert.equal(beams.filter(a=>a.reflected).length,1,'Spirit Breaker Lotus reflects Soulbound Finger');
 }

 // 11. Rubick stolen Scepter Finger with Curiosity splash bonus > 325 (9169499989 @ 52:20.500)
 {
  const m=load(slices.finger_rubick);
  const r=slices.finger_rubick.battle.regions.find(x=>slices.finger_rubick.battle.names[slices.finger_rubick.battle.casts[x[2]][1]]===finger&&!(x[9]&256));
  assert.ok(r&&r[6]>325,'Rubick stolen Scepter Finger splash radius includes Curiosity bonus: '+r?.[6]);
  assert.ok(m.at((r[0]+100)/1000,'all').areas.some(a=>a.key===finger&&a.radius===r[6]));
 }

 console.log('PASS Lion Earth Spike, Hex (AoE/dispel/privacy), Mana Drain (Shard/ally/single), Finger of Death (Scepter/Lotus/Soulbind/Rubick/details) and rewind');
};
