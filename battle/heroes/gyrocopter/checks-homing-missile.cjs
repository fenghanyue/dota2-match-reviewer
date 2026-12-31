// node scripts/test-battle-homing-missile.cjs <fresh-export.json> [...]
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{load}=require('../../../scripts/battle-tests/player.cjs');
const skill='gyrocopter_homing_missile',unit='npc_dota_'+skill;
const totals={tracked:0,waiting:0,moving:0,damage:0,stun:0,endedWithoutHit:0,opponentDestroys:0,hidden:0,overlap:0,lines:0};
function check(d){
 const b=d.battle,byCast=r=>b.names[b.casts[r[2]]?.[1]];
 const rows=b.regions.filter(r=>byCast(r)===skill&&(r[9]&17)===17);
 const {at,index,run}=load(d),scene=(t,s)=>at(t/1000,s);
 const damage=b.hits.filter(r=>b.names[r[1]]===skill);
 const control=run('statuses').flat().filter(s=>s.skill===skill&&s.kind==='modifier_stunned');
 const count={...totals};
 for(const k of Object.keys(count))count[k]=0;
 for(const r of rows){
  const [start,end,id,handle,x,y,,,initial,,,track]=r;
  if(r.length>25)assert.equal(b.names[r[25]],unit);
  const from=Math.max(start,r[14],r[22]??0),actor=b.casts[id][2],target=b.casts[id][3];
  if(from>=end)continue;
  count.tracked++;
  const own=d.teams[actor]===2?'rad':'dire',other=own==='rad'?'dire':'rad',mask=other==='rad'?5:10;
  const find=(t,s)=>scene(t,s).missiles.find(m=>m.handle===handle);
  const startCue=find(from,'all');
  assert.ok(startCue,`missing start ${d.id} ${handle} ${from}`);
  assert.ok(!find(from-1,'all'),'no object before measured start');
  assert.ok(!find(end,'all'),'no marker after deletion');
  assert.ok(!scene(from,'all').areas.some(a=>a.key===skill)&&scene(from,'all').casts.filter(a=>a.cast===id).length<=1,'no duplicate geometry');
  if(!startCue.moving)count.waiting++;
  let first;
  for(let i=0;i<track.length;i+=4){
   if(track[i]<start||track[i]>=end||Math.hypot(track[i+1]-x,track[i+2]-y)<2)continue;
   first=track[i];break;
  }
  if(first!=null&&first>=from){
   const moving=find(first,'all');
   assert.ok(moving?.moving,'moving begins on measured displacement');
   count.moving++;
   if(first>from)assert.ok(!find(first-1,'all').moving);
   if(moving.dest)count.lines++;
  }
  const middle=Math.floor((from+end)/2),i=Array.from({length:track.length/4},(_,i)=>i*4).findLast(i=>track[i]<=middle);
  const current=find(middle,'all');
  assert.deepEqual([...current.point],i==null?[x,y]:track.slice(i+1,i+3));
  if((mask&(i==null?initial:track[i+3]))!==mask&&actor>=0){assert.ok(!find(middle,other));count.hidden++}
  if(actor>=0)assert.ok(find(middle,own),'owner sees live missile');
  for(const view of ['all','rad','dire']){
   const cue=find(middle,view);
   if(cue?.dest)assert.deepEqual([...cue.dest],[...index.hero(target,middle,view)],'target obeys current visibility');
   if(view===other&&cue){
    assert.equal(cue.tail,null,'no hidden enemy trail');
    if(cue.cast==null)assert.equal(cue.dest,null,'unknown caster is not exposed through a target line');
   }
  }
  if(target<0)assert.equal(current.dest,null,'unknown target is never guessed');
  if(scene(middle,'all').missiles.length>1)count.overlap++;
  assert.deepEqual(find(middle,'all'),current,'seek is repeatable');
  const hits=damage.filter(h=>actor===h[2]&&h[3]===target&&Math.abs(h[0]-end)<=100);
  if(!hits.length&&!scene(end+110,'all').hits.some(h=>h.key===skill&&h.actor===actor&&h.target===target)&&
     !control.some(s=>s.target===target&&Math.abs(s.from*1000-end)<=100))count.endedWithoutHit++;
 }
 for(const h of damage){
  const hit=scene(h[0],'all').hits.find(q=>q.key===skill&&q.at===h[0]&&q.actor===h[2]&&q.target===h[3]);
  assert.ok(hit,'observed combat damage has a visible impact');
  assert.deepEqual([...hit.point],h.slice(5,7));
  count.damage++;
 }
 for(const s of control){
  const time=Math.round(s.from*1000);
  if(index.hero(s.target,time,'all')&&scene(time,'all').badges.get(s.target)?.some(x=>x.skill===skill))count.stun++;
 }
 if(String(d.id)==='9168999782'){
  // Independently observed with HomingMissileAudit.java. These are raw
  // combat-log deaths of the missile, with a hero as the attacker.
  for(const [atMs,handle] of [[62333,7227206],[275067,15156925],[523900,5425325],
      [1616467,5523681],[2325867,2247444]]){
   const r=rows.find(r=>r[3]===handle&&Math.abs(r[1]-atMs)<=34);
   assert.ok(r,'missile death corroborates exact track removal');
   const c=b.casts[r[2]],from=Math.max(r[0],r[14],r[22]??0),end=r[1],t=Math.max(from,Math.min(atMs,end-1));
   assert.ok(scene(t,'all').missiles.some(m=>m.handle===handle),'unit exists until track ends');
   for(const view of ['all','rad','dire']){
    const result=scene(end,view);
    assert.ok(!result.missiles.some(m=>m.handle===handle));
    assert.ok(!result.hits.some(h=>h.key===skill&&h.target===c[3]&&h.actor===c[2]));
    assert.ok(!result.badges.get(c[3])?.some(a=>a.skill===skill),'no stun on a destroyed missile');
   }
   assert.ok(!control.some(s=>s.target===c[3]&&Math.abs(s.from*1000-atMs)<100));
   count.opponentDestroys++;
  }
 }
 const specimen=rows.find(r=>r[1]-Math.max(r[0],r[14],r[22]??0)>1);
 if(specimen){
  const t=Math.max(specimen[0],specimen[14],specimen[22]??0);
  index.p.layers.flights=false;
  assert.equal(scene(t,'all').missiles.length,0);
  index.p.layers.flights=true;
  index.p.overrides['skill:'+skill]=false;
  assert.equal(scene(t,'all').missiles.length,0);
  delete index.p.overrides['skill:'+skill];
  assert.ok(scene(t,'all').missiles.length,'re-enabling restores measured cue');
 }
 for(const [k,v] of Object.entries(count))totals[k]+=v;
 console.log(d.id,count);
}
const files=process.argv.slice(2);assert.ok(files.length,'supply native replay exports');
for(const f of files)check(JSON.parse(fs.readFileSync(f,'utf8')));
assert.ok(totals.tracked&&totals.waiting&&totals.moving&&totals.endedWithoutHit&&totals.damage&&totals.stun&&totals.lines);
console.log('all',totals);
