// Read the masks in the actual exported rows independently of BattleIndex.
// Compare both teams with observer mode with every filter enabled.
// REPLAY_BOUNDARY_VISION=1 includes each visibility and effect boundary
// together with its preceding millisecond, not just a deterministic spread.
'use strict';
const assert=require('node:assert/strict');
const {timeline}=require('./battle-tests/vision/timeline.cjs');
const {subscribe}=require('./battle-tests/vision/subscriptions.cjs');
const {observe,sources}=require('./battle-tests/vision/sources.cjs');
const {layers}=require('./battle-tests/vision/layers.cjs');
const {badges}=require('./battle-tests/vision/badges.cjs');
function checkVision(d,model,boundaries=process.env.REPLAY_BOUNDARY_VISION==='1'){
 const {index,run,at}=model,{p}=index,b=d.battle;
 const saved=JSON.stringify(p);
 const api=run('BattleIndex'),frameIndex=run('Replay.frameIndex');
 for(const g of ['global','state','skill','item'])api.select(p,g,'all');
 p.layers.attacks=true;
 const atMs=t=>Math.floor(t*1000+.000001);
 const log=run('highlights.filter(e=>["death","tower","aegis","roshan","barracks","buyback"].includes(e[2]))');
 const visible=(mask,team)=>Number.isInteger(mask)&&((team===2?5:10)&mask)===(team===2?5:10);
 try{
  const samples=timeline({d,b,run,atMs,log,boundaries});
  const stats={globals:0,pins:0,marks:0,cues:0,hidden:0,redacted:0};
  const known=(slot,t,team)=>slot>=0&&(d.teams[slot]===team||
   !rules.restrictions.some(hidden=>hidden(slot,t))&&
   visible(d.frames[frameIndex(d.frames,t/1000)]?.[2]?.[slot]?.[7],team));
  const context={d,b,index,frameIndex,visible,known,atMs,boundaries,...samples};
  const rules=subscribe(context);
  for(const t of [...samples.times].sort((a,b)=>a-b)){
   const all=at(t/1000);
   const expected=observe(context,rules,all,t,stats);
   for(const [side,team] of [['rad',2],['dire',3]]){
    const s=at(t/1000,side);
    assert.equal(JSON.stringify(s.globals),expected,d.id+' public mismatch at '+t);
    const view={all,s,t,team,side};
    layers(context,rules,view);
    badges(context,rules,view,stats);
    sources(context,rules,view,stats);
   }
  }
  const {globals,pins,marks,redacted,cues,hidden}=stats;
  return [d.id,d.mapBuild,samples.times.size,log.length,globals,pins,marks,redacted,cues,hidden];
 }finally{
  Object.assign(p,JSON.parse(saved));
 }
}
module.exports={checkVision};
if(require.main===module){
 const fs=require('node:fs'),{load}=require('./test-battle.cjs');
 for(const path of process.argv.slice(2)){
  const d=JSON.parse(fs.readFileSync(path));
  const counts=checkVision(d,load(d),true);
  console.log('PASS',d.id,counts[2],'visibility and effect boundary samples');
 }
}
