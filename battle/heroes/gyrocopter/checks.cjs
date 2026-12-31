// Seven pinned real DEM exports and an optional directory of same-DEM older exports.
'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {load}=require('../../../scripts/battle-tests/player.cjs'),{checkVision}=require('../../../scripts/check-battle-vision.cjs');
const [dir,baseline]=process.argv.slice(2);
assert.ok(dir,'pass the directory of fresh Gyrocopter replay exports');
const ids=['9166249995','9168899965','9168934050','9168999782','9169499971','9170099896','9170099920'];
const call='gyrocopter_call_down',flak='gyrocopter_flak_cannon',rocket='gyrocopter_rocket_barrage';
const muted=new Set([rocket,'gyrocopter_afterburner','gyrocopter_side_gunner_spawn_ability']);
for(const id of ids){
 const file=path.join(dir,id+'.json'),d=JSON.parse(fs.readFileSync(file)),b=d.battle;
 const model=load(d),{at,index,run}=model,key=r=>b.names[r?.[1]],c=r=>b.casts[r[2]],side=j=>d.teams[j]===2?'rad':'dire';
 const p=index.p, atMs=(ms,v='all')=>at(ms/1000,v);
 if(baseline){
  const old=JSON.parse(fs.readFileSync(path.join(baseline,id+'.json'))),n=(rows,dict,col)=>rows?.map(r=>r.map((v,i)=>i===col?dict[v]:v));
  for(const k of ['casts','hits'])assert.deepEqual(n(b[k],b.names,1),n(old.battle[k],old.battle.names,1),id+' original '+k);
  const scene=load(old).at(221.25);
  if(id===ids[0])assert.ok(scene.missiles.length,'existing tracked missile supports legacy export');
 }
 const rows=b.regions.filter(r=>key(c(r))===call),flaks=b.casts.filter(r=>key(r)===flak);
 assert.ok(rows.length&&flaks.length);
 const finds=(r,ms,v)=>atMs(ms,v).areas.find(z=>z.cast===r[2]&&z.from===r[0]&&z.key===call);
 for(const r of rows){
  const team=side(c(r)[2]),other=team==='rad'?'dire':'rad';
  for(const v of ['all',team]){
   assert.ok(!finds(r,r[0]-1,v),id+' no warning before its particle');
   assert.equal(finds(r,r[0],v)?.warning,true,id+' warning at observed marker');
   const det=finds(r,r[10],v);
   assert.equal(det?.warning,false,id+' impact on real packet');
   assert.deepEqual([...det.point],r.slice(4,6));
   assert.equal(det.radius,r[6]);
   assert.ok(!finds(r,r[1],v),id+' effect removed');
  }
  assert.ok(!finds(r,r[0],other)&&!finds(r,r[10],other),id+' no enemy-only coordinates');
 }
 for(const r of flaks){
  assert.ok(atMs(r[0]).casts.some(a=>a.key===flak&&a.at===r[0]));
  assert.ok(!atMs(r[0]+760).casts.some(a=>a.key===flak&&a.at===r[0]));
 }
 const allModes=run('BattleIndex');
 allModes.select(p,'skill','all');allModes.select(p,'state','all');p.layers.attacks=true;
 for(const r of b.casts.filter(r=>muted.has(key(r))||key(r)===flak||key(r)===call)){
  for(const dt of [0,100,800,2000,4050]){
   const s=atMs(r[0]+dt),state=[...s.badges.values()].flat();
   for(const rows of [s.areas,s.hits,s.flights,s.actions,s.toggles,s.connections,s.moves])assert.ok(!rows.some(a=>muted.has(a.key)||a.key===flak));
   assert.ok(!s.casts.some(a=>muted.has(a.key)));
   assert.ok(!state.some(a=>a.skill===flak||a.skill===call||muted.has(a.skill)));
  }
 }
 allModes.select(p,'skill','default');allModes.select(p,'state','default');p.layers.attacks=false;
 const hit=b.hits.filter(r=>key(r)===call);
 for(const r of hit)assert.ok(atMs(r[0]).hits.some(h=>h.key===call&&h.at===r[0]&&h.target===r[3]),id+' real damage flash');
 if(id===ids[0]){
  const yes=hit.filter(r=>r[3]===d.heroNames.indexOf('rubick')&&r[0]>1161000&&r[0]<1164000);
  assert.deepEqual(yes.map(r=>r[0]),[1161600,1162567,1163567]);
  assert.ok(!atMs(604950).hits.some(h=>h.key===call&&h.at>=604800),'empty impact remains separate from a hit');
 }
 const r=rows[0];
 p.layers.areas=false;assert.ok(!finds(r,r[0],'all'));p.layers.areas=true;
 p.overrides['skill:'+call]=false;assert.ok(!finds(r,r[0],'all'));delete p.overrides['skill:'+call];
 const vision=checkVision(d,model);
 console.log(id,'waves',rows.length,'hit rows',hit.length,'flak casts',flaks.length,'vision',JSON.stringify(vision));
}
