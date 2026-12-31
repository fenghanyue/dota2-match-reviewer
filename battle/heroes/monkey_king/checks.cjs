// Replay boundary regression, using compact exports from original Valve DEMs.
// node scripts/test-battle-monkey-king.cjs DIRECTORY_CONTAINING_MATCH_ID_JSONS
'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const dir=process.argv[2];
assert.ok(dir,'pass the directory containing fresh raw-replay exports');
const spring='monkey_king_primal_spring',army='monkey_king_wukongs_command',swap='monkey_king_transfiguration';
const counts={perch:0,disguise:0,swaps:0,charge:0,land:0,wukong:0};
const eq=(a,b)=>assert.equal(JSON.stringify(a),JSON.stringify(b));
for(const id of ['9165199984','9165679765','9168341861','9166999913']){
 const d=require(path.resolve(dir,id+'.json')),b=d.battle,{index,at,slot}=load(d);
 const j=slot('monkey_king'),own=d.teams[j]===2?'rad':'dire',enemy=own==='rad'?'dire':'rad';
 const key=r=>b.names[b.casts[r[2]][1]];
 const scene=(ms,side='all')=>at(ms/1000,side);
 const icons=(ms,side)=>scene(ms,side).heroMarks.get(j)||[];
 assert.ok(index.hasMonkeyKing&&j>=0,id);
 for(const [start,end,who,kind] of b.heroMarks){
  if(d.heroNames[who]==='morphling'){
   assert.equal(kind,0,'Morphling can only copy the tree state');
   const home=d.teams[who]===2?'rad':'dire',away=home==='rad'?'dire':'rad';
   assert.ok(scene(start,home).heroMarks.get(who)?.includes(0));
   assert.ok(!scene(start,away).heroMarks.get(who));
   assert.ok(scene(start).badges.get(who)?.some(m=>m.detail==='morph-copy'&&m.copy==='monkey_king'));
   continue;
  }
  assert.equal(who,j,id);
  assert.equal(icons(start,'all').includes(kind),true);
  assert.equal(icons(start,own).includes(kind),true);
  assert.equal(icons(start,enemy).includes(kind),false);
  assert.equal(icons(end,'all').includes(kind),
   b.heroMarks.some(r=>r[0]<=end&&end<r[1]&&r[2]===j&&r[3]===kind)&&index.alive(j,end));
  if(kind===1)assert.equal(index.hero(j,start,enemy),null,'no disguise location from base map pin');
  eq(icons(start,own),icons(start,'all'));
  counts[kind===0?'perch':'disguise']++;
 }
 for(const [start,end,cid,who,x,y,nx,ny] of b.swaps||[]){
  assert.equal(key([0,0,cid]),swap);
  assert.equal(who,j);
  const only=(ms,side)=>scene(ms,side).swaps.find(q=>q.actor===j&&q.dest[0]===nx&&q.dest[1]===ny);
  assert.ok(!only(start-1,'all'));
  eq(only(start,'all').origin,[x,y]);eq(only(start,own).dest,[nx,ny]);
  assert.ok(!only(start,enemy));assert.ok(!only(end,'all'));
  assert.ok(only(start,'all'),'reverse seek restores arrow');
  counts.swaps++;
 }
 for(const r of b.channels.filter(r=>key(r)===spring&&b.casts[r[2]][2]===j)){
  const [start,end,cid,normal]=r;
  const only=(ms,side)=>scene(ms,side).channels.find(q=>q.cast===cid);
  assert.ok(normal>0);
  assert.equal(only(start,own)?.elapsed,0);
  assert.equal(only(end-1,'all')?.outcome,undefined);
  assert.ok(!only(start,enemy));
  assert.ok(!only(end,'all')?.normal);
  const proof=r[10]??end;
  if(r[9]>0){
   assert.equal(only(proof,'all')?.outcome,['','complete','early','interrupted'][r[9]]);
   assert.ok(!only(proof,enemy));
  }
  if(r[9]===3)assert.ok(!b.regions.some(z=>z[2]===cid&&(z[9]&2048)));
  counts.charge++;
 }
 for(const r of b.regions.filter(r=>key(r)===spring&&(r[9]&2048))){
  const [time,,cid,,x,y,radius]=r,actor=b.casts[cid][2];
  const home=d.teams[actor]===2?'rad':'dire',away=home==='rad'?'dire':'rad';
  assert.ok(actor===j||d.heroNames[actor]==='morphling');
  const only=(ms,side)=>scene(ms,side).areas.filter(z=>z.cast===cid&&z.key===spring&&z.actor===actor);
  assert.ok(radius>=375&&radius<=4000);
  assert.equal(only(time-1,'all').length,0);
  assert.equal(only(time,'all').length,1);
  eq(only(time,home)[0]?.point,[x,y]);assert.equal(only(time,home)[0].radius,radius);
  assert.equal(only(time,away).length,0);
  assert.equal(only(time+275,'all').length,0);
  assert.equal(only(time,'all').length,1,'reverse seek restores impact once');
  counts.land++;
 }
 if(id==='9165199984'){
  assert.equal(icons(759666,'all').includes(0),false);
  assert.equal(icons(759667,'all').includes(0),true);
  assert.equal(icons(773000,'all').includes(0),false,'airborne between two trees');
  assert.equal(icons(773933,'all').includes(0),true);
  assert.equal(icons(1655467,'all').includes(0),false,'knocked off');
  assert.ok(scene(2178333).heroMarks.get(j)?.includes(1));
  assert.ok(!scene(2178333).swaps.length);
  assert.ok(scene(2179533).swaps.some(x=>x.actor===j));
  assert.ok(b.regions.some(r=>key(r)===army&&r[0]>=2172400&&r[0]<2172550&&r[1]===2182933&&r[6]===750),
    'the real ring is displayed even when aimed point differs');
 }
 if(id==='9168341861'){
  assert.ok(scene(584200).channels.some(c=>c.key===spring&&c.outcome==='complete'));
  assert.ok(scene(1373867).channels.some(c=>c.key===spring&&c.outcome==='interrupted'));
  assert.ok(scene(1373867).areas.every(x=>x.key!==spring));
 }
 if(id==='9166999913')assert.ok(b.regions.some(r=>key(r)===army&&r[0]>=2651850&&r[0]<=2652000&&r[6]===1100),
   'level-25 ring matches the recorded 1100 radius');
 for(const r of b.regions.filter(r=>key(r)===army&&r[6]>0&&r[0]<=r[14]&&r[14]<r[1])){
  const [start,end,cid,,,,radius]=r;
  assert.ok(radius>=750&&radius<=4000);
  assert.equal(scene(end).areas.some(z=>z.cast===cid&&z.key===army),false);
  assert.equal(scene(Math.max(start,r[14])+1).areas.some(z=>z.cast===cid&&z.key===army),true);
  counts.wukong++;
 }
}
assert.ok(Object.values(counts).every(x=>x>0),JSON.stringify(counts));
console.log('PASS Monkey King replay boundaries and three views',counts);
