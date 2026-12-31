'use strict';
module.exports=function runFixtureTests(
 {fs,fixture,load,assert,dismember,hook}
){
 const slices=Object.fromEntries(JSON.parse(fs.readFileSync(fixture,'utf8')).map(s=>[s.tag,s]));
 const api=load(slices.golden_combo).run('BattleIndex');
 assert.equal(api.category('modifier_pudge_meat_hook'),'stun');
 assert.equal(api.category('modifier_pudge_dismember'),'stun');
 assert.equal(api.category('modifier_pudge_dismember_pull'),'other');
 assert.equal(api.category('modifier_pudge_meat_hook_followthrough'),'other');
 assert.equal(api.category('modifier_pudge_meat_hook_reveal'),'other');
 assert.ok(Object.hasOwn(api.targetedChannels,dismember));

 // 1. Golden combo: 9166249995 19:08.533-19:11.767 (fog launch -> Weaver catch -> Pudge walk + pull -> landing -> Dismember pull -> target death)
 {
  const m=load(slices.golden_combo);
  // Outgoing flight at 19:08.800 (1148800ms): all view sees outgoing hook; Dire sees cast; Radiant sees nothing (Pudge in fog, mask=10).
  const outAll=m.at(1148.8,'all');
  const outFl=outAll.flights.find(f=>f.key===hook);
  assert.ok(outFl&&!outFl.retract&&outFl.cone&&outFl.cone[2]===100&&outFl.cone[3]===100,'golden outgoing flight');
  assert.equal(m.at(1148.8,'rad').flights.length,0,'rad view hides flights');
  assert.equal(m.at(1148.8,'rad').casts.some(c=>c.key===hook),false,'fogged Pudge hook cast hidden in rad view');
  assert.equal(m.at(1148.8,'dire').casts.some(c=>c.key===hook),true,'Dire sees own Pudge hook cast');

  // Catch impact at 19:09.000 (1149000ms)
  const catchAll=m.at(1149.0,'all');
  const imp=catchAll.areas.find(a=>a.key===hook&&a.impact);
  assert.ok(imp&&imp.target===4&&imp.ally===false&&Math.abs(imp.point[0]-23979)<2,'golden catch impact');
  assert.equal(m.at(1149.0,'rad').areas.some(a=>a.key===hook),false,'catch impact hidden in enemy rad view');
  assert.equal(m.at(1149.275,'all').areas.some(a=>a.key===hook&&a.impact),false,'catch impact expires after 275ms');

  // Mid-pull at 19:09.300 (1149300ms): return flight + connection + move active; Pudge walked north while Weaver pulls west
  const pullAll=m.at(1149.3,'all');
  const retFl=pullAll.flights.find(f=>f.key===hook&&f.retract);
  assert.ok(retFl&&retFl.target===4&&retFl.ally===false&&retFl.casterPoint&&retFl.targetPoint,'golden return flight');
  assert.ok(retFl.casterPoint[1]>18450,'Pudge moved north during pull');
  const pullConn=pullAll.connections.find(c=>c.key===hook);
  assert.ok(pullConn&&pullConn.target===4&&pullConn.ally===false,'golden pull connection');
  assert.ok(m.at(1149.3,'dire').connections.some(c=>c.key===hook),'Dire team view sees pull connection');
  assert.equal(m.at(1149.3,'rad').connections.some(c=>c.key===hook),false,'Rad enemy view hides pull connection');
  const pullMov=pullAll.moves.find(x=>x.key===hook);
  assert.ok(pullMov&&pullMov.ended===false&&pullMov.actor===4,'golden mid-pull move');

  // Landing lingers after 1149600 (e.g. 1149800): ended=true with final landing (23078, 18441)
  const landMov=m.at(1149.8,'all').moves.find(x=>x.key===hook);
  assert.ok(landMov&&landMov.ended===true&&landMov.dest[0]===23078&&landMov.dest[1]===18441,'golden hook landing marker');

  // Dismember live at 19:10.600 (1150600ms): horizontal bar on Pudge + locked control ring on Weaver + pull-in move
  const disAll=m.at(1150.6,'all');
  const ch=disAll.channels.find(c=>c.key===dismember&&!c.interrupted);
  assert.ok(ch&&ch.bar===true&&ch.normal===2750&&ch.target===4&&ch.targetPoint,'golden dismember bar');
  const ctl=disAll.itemControls.find(x=>x.key===dismember&&x.target===4&&!x.ended);
  assert.ok(ctl&&ctl.normal===2750&&ctl.remaining>2000&&ctl.remaining<2300,'golden dismember target ring');
  const disMov=disAll.moves.find(x=>x.key===dismember);
  assert.ok(disMov&&disMov.ended===true&&disMov.origin[1]===18441&&disMov.dest[1]===18473,'golden dismember 32u pull-in');
  // No duplicate stun badge from modifier_pudge_dismember_pull
  assert.equal(disAll.badges.get(4).filter(b=>b.key==='modifier_pudge_dismember_pull').length,0,'no duplicate pull badge');

  // Target dies at 19:11.767 -> channel ends at 19:11.800 with reason='target_dead' (not generic interrupted)
  const deadAll=m.at(1151.9,'all');
  const endCue=deadAll.channels.find(c=>c.key===dismember&&c.interrupted);
  assert.ok(endCue&&endCue.bar===true&&endCue.reason==='target_dead','golden dismember target_dead cue');
  assert.equal(deadAll.itemControls.some(x=>x.key===dismember&&!x.ended),false,'dead target has no live ring');

  // Rewind determinism: seek forward -> back -> forward must match exactly
  const snap1=JSON.stringify(m.at(1149.3,'all'));
  m.at(1151.9,'all');
  m.at(1148.8,'all');
  assert.equal(JSON.stringify(m.at(1149.3,'all')),snap1,'rewind determinism');

  // Filter disable test
  m.index.p.overrides['skill:'+hook]=false;
  assert.equal(m.at(1149.3,'all').flights.some(f=>f.key===hook),false,'hook filter off');
  assert.equal(m.at(1149.3,'all').connections.some(c=>c.key===hook),false,'hook conn filter off');
  m.index.p.overrides['skill:'+dismember]=false;
  assert.equal(m.at(1150.6,'all').channels.some(c=>c.key===dismember),false,'dismember filter off');
  assert.equal(m.at(1150.6,'all').itemControls.some(c=>c.key===dismember),false,'dismember ring filter off');
 }

 // 2. Empty miss + caster walked away (1568u return)
 {
  const m=load(slices.hook_miss);
  assert.ok(m.at(1789.8,'all').flights.some(f=>f.key===hook&&!f.retract),'miss outgoing');
  const ret=m.at(1790.5,'all').flights.find(f=>f.key===hook&&f.retract);
  assert.ok(ret&&ret.target===-1&&ret.targetHandle===0,'miss retract empty');
  assert.equal(ret.catchUnit,null,'empty return keeps an explicit null unit');
  assert.equal(m.at(1790.2,'all').areas.some(a=>a.key===hook),false,'miss has no impact');
  assert.equal(m.at(1790.5,'all').connections.length,0,'miss has no connection');
  assert.equal(m.at(1790.5,'all').moves.length,0,'miss has no move');
 }

 // 3. Ally save hook (Void Spirit in 9166249995)
 {
  const m=load(slices.hook_ally_save);
  const imp=m.at(1459.2,'all').areas.find(a=>a.key===hook&&a.impact);
  assert.ok(imp&&imp.ally===true&&imp.target===8,'ally catch impact');
  const ret=m.at(1459.5,'all').flights.find(f=>f.key===hook&&f.retract);
  assert.ok(ret&&ret.ally===true&&ret.target===8,'ally return flight');
  const conn=m.at(1459.5,'all').connections.find(c=>c.key===hook);
  assert.ok(conn&&conn.ally===true,'ally connection');
  const st=m.run('statuses')[8].find(s=>s.kind==='modifier_pudge_meat_hook');
  assert.ok(st&&st.benefit===true&&st.tag==='肉钩 · 救队友','ally status tag');
 }

 // 4. Neutral creep, lane creep, illusion, rune hooks
 {
  const mn=load(slices.hook_creep_neutral);
  const imp=mn.at(202.133,'all').areas.find(a=>a.key===hook&&a.impact);
  assert.equal(imp?.catchUnit,'npc_dota_creep_neutral','neutral catchUnit');
  const ret=mn.at(202.3,'all').flights.find(f=>f.key===hook&&f.retract);
  assert.ok(ret&&ret.target===-1&&ret.targetHandle>0&&ret.catchUnit==='npc_dota_creep_neutral','neutral retract');
  assert.ok(mn.index.unitsAt(202132,[]).some(u=>u.handle===ret.targetHandle),'neutral creep alive right before hook kill');
  assert.equal(mn.index.unitsAt(202133,[]).some(u=>u.handle===ret.targetHandle),false,'non-ancient neutral creep killed on hook impact');

  const ml=load(slices.hook_creep_lane);
  assert.equal(ml.at(942.533,'all').areas.find(a=>a.key===hook&&a.impact)?.catchUnit,'npc_dota_creep_lane','lane creep catchUnit');

  const mi=load(slices.hook_illusion);
  assert.equal(mi.at(466.333,'all').areas.find(a=>a.key===hook&&a.impact)?.catchUnit,'rubick','illusion catchUnit');

  const mr=load(slices.hook_rune);
  const rimp=mr.at(3030.334,'all').areas.find(a=>a.key===hook&&a.impact);
  assert.equal(rimp?.catchUnit,'dota_item_rune','rune catchUnit');
  const rret=mr.at(3030.6,'all').flights.find(f=>f.key===hook&&f.retract);
  assert.ok(rret&&rret.catchUnit==='dota_item_rune'&&rret.targetHandle>0,'rune retract');
 }

 // 5. Point-blank same-tick hook: catch impact present, no zero-length travel invented
 {
  const m=load(slices.hook_pointblank);
  assert.ok(m.at(1527.7,'all').areas.some(a=>a.key===hook&&a.impact&&a.target===4),'point-blank impact');
  assert.equal(m.at(1527.7,'all').flights.length,0,'point-blank does not invent flight');
 }

 // 6. Shard 1400-range hook, Enfeeble 910 lethal kill, Morphling hook, simultaneous Rubick 1720 + Pudge hooks
 {
  const ms1=load(slices.hook_shard_range);
  assert.ok(ms1.at(3336.5,'all').flights.some(f=>f.key===hook&&!f.retract),'shard 1400 hook flight');
  assert.equal(Math.round(slices.hook_shard_range.battle.flights.find(f=>f[18]>0)[16]),1400,'shard exact 1400 maxDist');

  const ml=load(slices.hook_lethal_enfeeble);
  assert.equal(Math.round(slices.hook_lethal_enfeeble.battle.flights.find(f=>f[18]>0)[16]),910,'enfeeble 910 maxDist');
  const lret=ml.at(1124.6,'all').flights.find(f=>f.key===hook&&f.retract);
  assert.ok(lret&&lret.target===3&&lret.targetPoint===null,'lethal hook kill dead targetPoint null');

  const mm=load(slices.hook_morphling);
  assert.ok(mm.at(2374.7,'all').flights.some(f=>f.key===hook&&f.actor===0),'morphling hook flight');

  const msim=load(slices.hook_simultaneous);
  assert.ok(msim.at(2939.85,'all').flights.filter(f=>f.key===hook).length>=2,'simultaneous Rubick+Pudge hooks');
 }

 // 7. Mid-pull hook detach (9169199959 cast 2924: Rubick caught at 2491934, breaks free at 2492200)
 {
  const m=load(slices.hook_escape_detach);
  const pulling=m.at(2492.05,'all').flights.find(f=>f.key===hook&&f.retract);
  assert.ok(pulling&&pulling.target===0&&pulling.ally===false,'detach leg 1 pulls Rubick (slot 0)');
  const emptyRet=m.at(2492.4,'all').flights.find(f=>f.key===hook&&f.retract);
  assert.ok(emptyRet&&emptyRet.target===-1&&emptyRet.targetHandle===0,'detach leg 2 retracts empty without self-target');
 }

 // 8. Dismember Lv20 3.50s full channel, early interrupt + Rubick 2.915s, creep Dismember
 {
  const mlv=load(slices.dismember_lv20);
  const ch=mlv.at(2265.5,'all').channels.find(c=>c.key===dismember&&!c.interrupted);
  assert.ok(ch&&ch.bar===true&&ch.normal===3500,'Lv20 3500ms dismember bar');
  assert.equal(mlv.at(2267.9,'all').channels.some(c=>c.key===dismember&&c.interrupted),false,'full 3.50s channel not interrupted');

  const mi=load(slices.dismember_interrupt);
  const intCue=mi.at(857.6,'all').channels.find(c=>c.key===dismember&&c.interrupted);
  assert.ok(intCue&&intCue.bar===true&&intCue.reason==='interrupted','early interrupt on live hero -> reason=interrupted');
  const rubCh=mi.at(863.0,'all').channels.find(c=>c.key===dismember&&!c.interrupted);
  assert.ok(rubCh&&rubCh.actor===3&&rubCh.normal===2915,'Rubick stolen Dismember normal=2915ms');

  const mc=load(slices.dismember_creep);
  const cCh=mc.at(2240.0,'all').channels.find(c=>c.key===dismember&&!c.interrupted);
  assert.ok(cCh&&cCh.bar===true&&cCh.target===-1&&cCh.targetHandle>0&&Array.isArray(cCh.targetPoint),'creep dismember live targetPoint');
 }

 // 9. Legacy replay fallback (no battle object)
 {
  const legacy=structuredClone(slices.golden_combo);
  delete legacy.battle;
  const m=load(legacy);
  assert.equal(m.index.enhanced,false,'legacy enhanced=false');
  assert.equal(m.at(1149.3,'all').flights.length,0,'legacy no crash');
 }
 console.log('PASS Pudge Meat Hook (launch/retract/miss/ally/creeps/rune/illusion/point-blank/Shard/Enfeeble/Morphling/Rubick/detach), Dismember (bar/target/pull/death/interrupt/Lv20/creep), vision and rewind');
};
