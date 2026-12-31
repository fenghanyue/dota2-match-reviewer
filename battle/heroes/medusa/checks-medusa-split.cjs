// Real 7.42 recordings: map pulses are independent of the stored toggle state.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const dir=process.argv[2];
assert.ok(dir,'pass the directory containing both new replay exports');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const key='medusa_split_shot',modifier='modifier_'+key;
for(const id of ['9168899845','9169499955']){
 const d=JSON.parse(fs.readFileSync(path.join(dir,id+'.json')));
 const {index,at,slot,run}=load(d),actor=slot('medusa');
 assert.ok(actor>=0);
 assert.equal(index.p.skillMode,'default');
 const side=d.teams[actor]===2?'rad':'dire',other=side==='rad'?'dire':'rad';
 const casts=d.battle.casts.map((row,i)=>[row,i]).filter(([r])=>
  d.battle.names[r[1]]===key&&r[2]===actor&&(r[10]&24)!==0&&!(r[10]&32));
 const states=run('statuses').flat().filter(s=>s.target===actor&&s.kind===modifier&&s.switchSerial!=null);
 const pulses=cast=>cast[10]&24;
 for(const [r,i] of casts){
  assert.ok(at(r[0]/1000,side).casts.some(c=>c.cast===i&&c.toggle===pulses(r)),id+' map pulse '+i);
  assert.ok(!at((r[0]-1)/1000,side).casts.some(c=>c.cast===i),id+' future pulse '+i);
  assert.ok(!at((r[0]+760)/1000,side).casts.some(c=>c.cast===i),id+' lingering pulse '+i);
 }
 for(const s of states){
  const t=(s.from+s.end)/2;
  for(const perspective of ['all',side,other]){
   const scene=at(t,perspective);
   assert.ok(!scene.toggles.some(c=>c.actor===actor&&c.key===key));
   assert.ok(!scene.badges.get(actor)?.some(m=>m.key===modifier));
  }
  if(index.alive(actor,Math.round(t*1000)))assert.match(run('view='+JSON.stringify(side)+';seekTime='+t+';statusIcons('+actor+')'),/已开启/);
 }
 assert.equal(states.length,id==='9168899845'?29:35);
 assert.equal(casts.filter(([r])=>pulses(r)===8).length,states.length);
 assert.equal(casts.filter(([r])=>pulses(r)===16).length,states.length);
 console.log(id,states.length,'on/off pairs; no persistent map marks');
}
