// node scripts/test-battle-death-ward.cjs <fresh-export-dir> [--sample-only]
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{load}=require('../../../scripts/battle-tests/player.cjs');
const dir=process.argv[2],specimen='9166249993',WD='witch_doctor',ult='witch_doctor_death_ward',shard='witch_doctor_voodoo_switcheroo';
assert.ok(dir);
let tested=0,ordinary=0,transformed=0,channels=0;
const checks=new Set([specimen]);
const sampleOnly=process.argv.includes('--sample-only');
const sources=sampleOnly?[specimen+'.json']:fs.readdirSync(dir).filter(x=>/^\d+\.json$/.test(x));
for(const file of sources){
 const data=JSON.parse(fs.readFileSync(path.join(dir,file),'utf8')),b=data.battle,actor=data.heroNames.indexOf(WD);
 if(b?.version!==1||actor<0)continue;
 const rows=b.deathWards??[],native=b.channels.filter(r=>{
  const c=b.casts[r[2]];return c[2]===actor&&b.names[c[1]]===ult;
 });
 const {at,index}=load(data),query=(t,s)=>at(t/1000,s);
 const team=data.teams[actor]===2?'rad':'dire',enemy=team==='rad'?'dire':'rad',ms={rad:5,dire:10};
 const active=(t,h,s)=>query(t,s).deathWards.some(q=>q.handle===h);
 const vis=(v,s)=>(v&ms[s])===ms[s];
 for(const [start,end,kind,slot,h,x,y,nominal,mask,source,track] of rows){
  assert.equal(slot,actor);assert.ok(h>0&&end>start&&[0,1].includes(kind));
  const mid=Math.floor((start+end)/2),prior=query(start-1),now=query(mid),last=query(end);
  assert.ok(!prior.deathWards.some(q=>q.handle===h));
  assert.ok(!last.deathWards.some(q=>q.handle===h));
  for(const view of ['all','rad','dire']){
   const scene=query(mid,view);
   assert.ok(!scene.areas.some(a=>a.key===ult&&a.actor===actor),'never draw attack range');
   if(view===enemy&&!vis(mask,enemy)&&!track.some((v,i)=>i%4===3&&track[i-3]<=mid&&vis(v,enemy))){
    assert.ok(!scene.deathWards.some(q=>q.handle===h));
    assert.ok(!scene.wardForms.get(slot)?.enabled);
   }
  }
  if(kind===0){
   assert.ok(active(mid,h));ordinary++;
   const cue=now.deathWards.find(q=>q.handle===h);
   if(!track.some((v,i)=>i%4===0&&v<=mid))assert.equal(cue.point.join(),[x,y].join());
  }else{
   transformed++; assert.ok(nominal>0);
   assert.equal(now.wardForms.get(actor).handle,h);
   assert.equal(now.wardForms.get(actor).remaining,Math.max(0,nominal-(mid-start)));
   assert.ok(!now.deathWards.some(q=>q.handle===h),'form replaces portrait without duplicate');
   if(!rows.some(r=>r[2]===1&&r[0]<=end&&r[1]>end))
    assert.ok(!last.wardForms.has(actor),'restore hero after exact end');
  }
 }
 for(const [start,end,cast,normal] of native){
  const live=query(start).channels.find(q=>q.cast===cast);
  assert.ok(live&&live.key===ult&&live.elapsed===0&&live.remaining===normal);
  assert.ok(!query(end).channels.some(q=>q.cast===cast&&q.remaining!=null));
  channels++;
 }
 if(file===specimen+'.json'){
  const get=(t,h)=>query(t).deathWards.find(x=>x.handle===h);
  const c=(t)=>query(t).channels.find(x=>x.key===ult&&x.actor===actor&&x.remaining!=null);
  assert.ok(c(991267)&&get(991267,10225375));
  assert.ok(c(991440)&&get(991440,10225375));
  assert.ok(!c(991467)&&!get(991467,10225375));
  assert.ok(!query(991720).casts.some(c=>c.key===ult&&c.actor===actor),'no stale cast caption after real cease-fire');
  assert.ok(!get(996500,10225375));
  assert.ok(c(1754000)&&get(1754000,12323474));
  assert.ok(c(1761100)&&get(1761100,12323474));
  assert.ok(!c(1761200)&&!get(1761200,12323474));
  assert.equal(query(2258400).wardForms.get(actor)?.handle,13044442);
  assert.ok(!query(2261000).wardForms.has(actor));
  index.p.overrides['skill:'+ult]=false;
  assert.ok(!c(1754500));assert.ok(!get(1754500,12323474));
  delete index.p.overrides['skill:'+ult];
  index.p.overrides['skill:'+shard]=false;
  assert.ok(!query(2258400).wardForms.get(actor)?.enabled);
  delete index.p.overrides['skill:'+shard];
  assert.equal(query(2258400).wardForms.get(actor)?.handle,13044442);
  assert.ok(get(991300,10225375),'rewind returns the early active ward');
  checks.delete(specimen);
 }
 tested++;
 console.log(file,{wardRows:rows.length,shard:rows.filter(r=>r[2]===1).length,channels:native.length});
}
assert.ok(tested&&!checks.size&&ordinary&&transformed&&channels);
console.log({tested,ordinary,transformed,channels});
