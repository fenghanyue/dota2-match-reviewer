// node scripts/test-battle-faceless-void.cjs /path/to/replay-json-directory
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const walk='faceless_void_time_walk',reverse=walk+'_reverse',lock='faceless_void_time_lock';
const freeze='modifier_faceless_void_timelock_freeze',chrono='modifier_faceless_void_chronosphere_freeze';
const file=process.argv[2];assert.ok(file,'provide fresh exports from the raw Valve demos');
const reports=[];
const near=(xy,ref)=>assert.ok(Math.hypot(xy[0]-ref[0],xy[1]-ref[1])<1,xy+' vs '+ref);
for(const id of ['9166249949','9165034472','9168899930','9168709901']){
 const input=path.join(file,id+'.json');
 if(!fs.existsSync(input)&&id!=='9166249949'&&id!=='9165034472')continue;
 const data=JSON.parse(fs.readFileSync(input,'utf8')),{index,at,slot,run}=load(data),b=data.battle;
 const actor=slot('faceless_void'),team=data.teams[actor]===2?'rad':'dire',enemy=team==='rad'?'dire':'rad';
 assert.ok(actor>=0);
 const key=r=>b.names[b.casts[r[2]][1]],reversals=b.moves.filter(r=>key(r)===reverse&&r[3]===actor);
 const map=(t,side='all')=>at(t/1000,side);
 const marks=(t,j,side='all')=>map(t,side).badges.get(j)||[];
 const moves=(t,side)=>map(t,side).moves.filter(m=>m.actor===actor&&(m.key===walk||m.key===reverse));
 assert.equal(new Set(reversals.map(r=>r[2])).size,reversals.length);
 for(const q of reversals){
  const [start,end,cid]=q,atEnd=moves(end).find(m=>m.cast===cid);
  assert.ok(start>=b.casts[cid][0]&&start<end);
  assert.ok(!moves(start-1).some(m=>m.cast===cid),'do not display future return');
  assert.ok(!moves(start,'all').some(m=>m.key===walk),'previous arrow cleared at return');
  near(atEnd.origin,q.slice(4,6));near(atEnd.dest,q.slice(6,8));
  assert.ok(!moves(end,enemy).some(m=>m.cast===cid),'no enemy return endpoint');
  assert.ok(moves(end,team).some(m=>m.cast===cid));
  assert.ok(!moves(end+1450).some(m=>m.cast===cid),'linger expires');
  assert.ok(moves(end).some(m=>m.cast===cid),'rewind restores return');
  index.p.overrides['skill:'+reverse]=false;
  assert.ok(!moves(end).some(m=>m.cast===cid),'skill toggle off');
  delete index.p.overrides['skill:'+reverse];
 }
 const lockStates=run('statuses').flat().filter(s=>s.kind===freeze);
 let visible=0,hidden=0;
 for(const s of lockStates){
  const t=Math.round(s.from*1000),end=Math.round(s.end*1000);
  if(!index.alive(s.target,t)||end<=t)continue;
  const presented=marks(t,s.target).filter(m=>m.icon===lock);
  assert.equal(presented.length,1);
  visible++;
  if(!index.sourceKnown(s,enemy,t)&&index.stateAllowed(s,enemy,t)){
   const badge=marks(t,s.target,enemy);
   // A separate, observable application still entitles its own icon.
   const other=lockStates.some(x=>x!==s&&x.target===s.target&&x.from<=t/1000&&t/1000<x.end&&index.sourceKnown(x,enemy,t));
   if(!other){assert.ok(!badge.some(m=>m.icon===lock));assert.ok(badge.some(m=>m.rank===1&&m.key===null));hidden++;}
  }
 }
 if(id==='9166249949'){
  assert.equal(reversals.length,8);
  const first=reversals[0],tide=slot('tidehunter');
  assert.equal(first[0],2133200);
  near(first.slice(4,6),[19193.906,22344.844]);near(first.slice(6,8),[18776.031,21943.031]);
  assert.ok(moves(2132300).some(m=>m.key===walk));
  assert.ok(!moves(2133450).some(m=>m.key===walk));
  assert.ok(moves(2133450).some(m=>m.key===reverse));
  assert.ok(marks(88332,tide).every(x=>x.icon!==lock));
  assert.equal(marks(88333,tide).filter(x=>x.icon===lock).length,1);
  assert.ok(marks(88833,tide).every(x=>x.icon!==lock));
  // Old bash ends at 16:10.000, new bash runs until 16:10.333.
  if(b.links.some(l=>b.names[l[2]]===freeze)){
   for(const t of [969867,969999,970001,970332])
    assert.equal(marks(t,tide).filter(x=>x.icon===lock).length,1,'refresh '+t);
   assert.ok(marks(970333,tide).every(x=>x.icon!==lock));
  }
  index.p.layers.states=false;
  assert.ok(marks(88500,tide).every(x=>x.icon!==lock));
  index.p.layers.states=true;
  index.p.overrides['state:'+freeze]=false;
  assert.ok(marks(88500,tide).every(x=>x.icon!==lock));
  delete index.p.overrides['state:'+freeze];
  const scepter=b.casts.find(c=>b.names[c[1]]===walk&&c[0]>3238000&&c[0]<3238734&&c[10]&2);
  assert.ok(scepter,'confirmed Scepter state at cast');
  assert.equal(['tidehunter','grimstroke','lich'].filter(h=>marks(3238790,slot(h)).some(x=>x.icon===lock)).length,3);
 }
 if(id==='9165034472'){
  assert.ok(moves(124800).some(m=>m.key===walk),'normal Time Walk stays available');
  const dilation=t=>run('seekTime='+t+';view="all";statusIcons('+slot('dragon_knight')+')');
  assert.ok(!dilation(246.466).includes('时间膨胀'));
  assert.match(dilation(246.467),/时间膨胀 · 剩余 6\.0 秒/);
  assert.match(dilation(246.567),/时间膨胀 · 3 层 · 剩余 5\.9 秒/);
  assert.ok(!dilation(252.467).includes('时间膨胀'));
  assert.ok([...map(1848565).badges.values()].filter(x=>x[0]?.key===chrono).length===5);
  assert.deepEqual([1848565,1849200,1850100,1850767].map(t=>map(t).cards[0]?.count??0),[5,4,3,0]);
 }
 if(id==='9168709901'){
  assert.ok(moves(1884867).some(m=>m.key===walk));
  assert.ok(moves(1884933).some(m=>m.key===reverse));
  assert.ok(!moves(1884933).some(m=>m.key===walk),'66 ms turn retains one direction');
 }
 // Old exports lack return geometry. Their current player still loads and
 // renders Time Lock from the original combat logs.
 const legacy=load({...data,battle:{...b,moves:b.moves.filter(r=>key(r)!==reverse)}});
 assert.ok(!legacy.at(2133.5,'all').moves.some(r=>r.key===reverse));
 reports.push({id,returns:reversals.length,timelock:visible,genericRedactions:hidden});
}
console.log('PASS Faceless Void replay boundaries, view and filters',reports);
