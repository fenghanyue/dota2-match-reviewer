// Real, freshly parsed 7.42 DEMs: node scripts/test-battle-phoenix.cjs <exports...>
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {createLoader}=require('../../../scripts/battle-tests/player.cjs');
const totals=Array(6).fill(0);
const coverage={stop:0,egg:0,ally:0,eggRay:0,stuns:0,scepterPips:0};
const args=process.argv.slice(2);
assert.ok(args.length,'provide one or more Phoenix battle exports');
for(const file of args){
 const d=JSON.parse(fs.readFileSync(file,'utf8'));
 const model=createLoader()(d),rows=d.battle.phoenixCues,counts=Array(6).fill(0);
 const id=d.id??file;
 assert.ok(Array.isArray(rows)&&rows.length,id+': parser has no Phoenix cues');
 for(const r of rows){
  const [start,end,kind,cast,actor,handle,normal,radius,other,result,data]=r;
  const at=Math.floor((start+end)/2),get=(t,v)=>model.at(t/1000,v).phoenixCues.find(c=>c.kind===kind&&c.cast===cast&&c.handle===handle&&c.from===start);
  assert.ok(get(at,'all'),id+': missing default cue '+kind+' @'+at);
  assert.equal(get(start-1,'all'),undefined);
  const before=JSON.stringify(get(at,'all'));
  for(const view of ['rad','dire']){
   const cue=get(at,view),team=view==='rad'?2:3,own=d.teams[actor]===team;
   if(own)assert.ok(cue,'own team should see current cue');
   else if(kind===3)assert.equal(cue,undefined,'ground particle visibility not established for opponent');
   else if(cue){
    let i=0;
    while(i+6<data.length&&data[i+6]<=at)i+=6;
    assert.ok(model.run('BattleIndex.visible('+data[i+3]+','+JSON.stringify(view)+')'),'opponent cue must be backed by current visibility');
   }
   if(cue?.passenger>=0)assert.equal(cue.passenger,other);
  }
  assert.equal(JSON.stringify(get(at,'all')),before,'seek must recompute from evidence');
  counts[kind]++;
  if(kind===0){assert.ok(data.length>=12);if(result===1)coverage.stop++;if(result===2)coverage.egg++}
  if(kind===1){
   const c=get(at,'all'),distance=Math.hypot(c.tip[0]-c.point[0],c.tip[1]-c.point[1]);
   assert.ok(distance>150&&distance<=2301);
   if(c.inEgg)coverage.eggRay++;
  }
  if(kind===2){
   assert.equal(get(end,'all'),undefined);
   assert.equal(get(at,'all').radius,radius);
   assert.ok(data[5]%4===0&&data[5]>=24&&data[5]<=60);
   if(other>=0){coverage.ally++;assert.equal(get(at,'all').passenger,other)}
   if(data[5]>=52)coverage.scepterPips++;
  }
  if(kind===3){assert.ok(radius>=180&&radius<=350);assert.equal(end,start+1)}
 }
 for(const row of d.battle.links){
  if(d.battle.names[row[8]]!=='phoenix_supernova'||d.battle.names[row[2]]!=='modifier_stunned')continue;
  const cue=model.at(row[0]/1000,'all').phoenixCues.find(x=>x.kind===6&&x.target===row[1]);
  assert.ok(cue,'actual recorded nova stun at '+row[0]);coverage.stuns++;
 }
 console.log(id,counts.join(' / '));
 counts.forEach((n,i)=>totals[i]+=n);
 if(global.gc)global.gc();
}
assert.ok(totals.every(x=>x>0),'need actual examples of all six cue kinds');
console.log('Phoenix real-replay cues:',totals.join(' / '),coverage);
