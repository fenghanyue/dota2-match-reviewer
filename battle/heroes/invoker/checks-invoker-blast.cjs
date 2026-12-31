// node scripts/test-battle-invoker-blast.cjs /path/to/fresh/replay-json-directory
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const blast='invoker_deafening_blast',mod='modifier_'+blast,ends=['_knockback','_disarm'];
const dir=process.argv[2];assert.ok(dir,'supply raw DEM exports');
const metrics=[];
for(const id of ['9165034472','9166828402']){
 const d=JSON.parse(fs.readFileSync(path.join(dir,id+'.json'))),b=d.battle,{index,at,slot,run}=load(d);
 const actor=slot('invoker'),own=d.teams[actor]===2?'rad':'dire',enemy=own==='rad'?'dire':'rad';
 const flights=b.flights.filter(r=>b.names[r[2]]===blast&&r[5]===2&&r[3]===actor);
 const moves=b.moves.filter(r=>b.names[b.casts[r[2]][1]]===blast);
 const links=b.links.filter(r=>ends.some(s=>b.names[r[2]]===mod+s));
 const hits=b.hits.filter(r=>b.names[r[1]]===blast);
 const casts=b.casts.filter(r=>b.names[r[1]]===blast);
 assert.ok(flights.length&&moves.length&&links.length);
 const byCast=new Map();
 for(const f of flights){
  const [from,end,,,,,cast]=f;
  assert.ok(cast>=0&&b.names[b.casts[cast][1]]===blast);
  assert.ok(f[16]===1000||f[16]===1060);
  const bonus=f[16]-1000;
  assert.ok(Math.abs(Math.hypot(f[12],f[13])-1100)<1);
  assert.deepEqual(f.slice(18,20),[175+bonus,225+bonus]);
  byCast.set(cast,(byCast.get(cast)||0)+1);
  if(end===from)continue;
  const t=Math.round((from+end)/2);
  const wave=at(t/1000).flights.find(flight=>flight.handle===f[9]&&flight.key===blast);
  assert.ok(wave?.cone);
  assert.ok(wave.cone[3]>175+bonus&&wave.cone[3]<225+bonus);
  assert.ok(!at((from-1)/1000).flights.some(flight=>flight.handle===f[9]));
  assert.ok(!at(t/1000,enemy).flights.some(flight=>flight.handle===f[9]));
  const allyWave=at(t/1000,own).flights.find(flight=>flight.handle===f[9]);
  assert.deepEqual(allyWave,wave);
  assert.ok(!at(end/1000).flights.some(flight=>flight.handle===f[9]));
  assert.deepEqual(at(t/1000).flights.find(flight=>flight.handle===f[9]),wave);
 }
 const radial=[...byCast.values()].filter(n=>n>1);
 if(id==='9166828402'){
  assert.deepEqual(radial,[12,12,12,12], 'every radial wave gets its own raw handle');
  assert.equal(flights.filter(f=>f[16]===1060).length,52,'Shiva-enhanced waves');
 }
 if(id==='9165034472'){
  const zeus=slot('zuus');
  const m=moves.find(m=>m[3]===zeus&&Math.abs(m[0]-1452133)<=35);
  assert.ok(m,'observed Zeus knockback near 24:12.133');
  assert.ok(Math.abs(m[1]-1453567)<=70);
  const [from,end,cast]=m,mid=Math.round((from+end)/2);
  const arrow=at(mid/1000).moves.find(m=>m.cast===cast&&m.actor===zeus);
  assert.ok(arrow,'observation restores arrow at mid-push');
  assert.deepEqual([...arrow.origin],m.slice(4,6));
  assert.notDeepEqual([...arrow.dest],m.slice(6,8));
  assert.deepEqual([...at(end/1000).moves.find(m=>m.cast===cast&&m.actor===zeus).dest],m.slice(6,8));
  assert.ok(!at((from-1)/1000).moves.some(m=>m.cast===cast&&m.actor===zeus));
  const z=run('statuses').flat().filter(s=>s.target===zeus&&Math.abs(s.from-1452.133)<.07);
  const knock=z.find(s=>s.kind===mod+'_knockback'),disarm=z.find(s=>s.kind===mod+'_disarm');
  assert.ok(Math.abs(knock.end-1453.567)<=.07);
  assert.ok(Math.abs(disarm.end-1455.633)<=.07);
  assert.ok(at(1454).badges.get(zeus).some(v=>v.key===mod+'_disarm'));
  assert.ok(!at(1454).badges.get(zeus).some(v=>v.key===mod+'_knockback'));
  assert.ok(!at(1455.701).badges.get(zeus)?.some(v=>v.key===mod+'_disarm'));
  index.p.overrides['skill:'+blast]=false;
  assert.ok(!at(mid/1000).moves.some(m=>m.cast===cast));
  assert.ok(!at(1452.3).flights.some(f=>f.key===blast));
  delete index.p.overrides['skill:'+blast];
  index.p.overrides['state:'+mod+'_disarm']=false;
  assert.ok(!at(1454).badges.get(zeus)?.some(v=>v.key===mod+'_disarm'));
 }
 metrics.push({id,casts:casts.length,waves:flights.length,radial,moves:moves.length,knockback:links.filter(r=>b.names[r[2]]===mod+'_knockback').length,disarm:links.filter(r=>b.names[r[2]]===mod+'_disarm').length,hits:hits.length});
}
console.log(JSON.stringify(metrics));
