'use strict';
const assert=require('node:assert/strict');
function check(load){
 const h=(x,v)=>[x,15000,100,100,100,100,1,v,[]];
 const data={id:'123',duration:8,heroNames:['axe','faceless_void'],teams:[2,3],events:[],scores:[0,0],
  frames:[[1,0,[h(10000,15),h(10100,10)]],[2,2,[h(10000,15),h(10100,15)]],[3,3,[h(10000,15),h(10100,10)]]]};
 const {index:legacy,run}=load(data);
 const empty={version:1,names:[],casts:[],paths:[[],[]],
   life:[[0,1],[0,1]],moves:[],flights:[],globals:[],channels:[],regions:[],hits:[],links:[]};
 const construct=run('(b,states)=>BattleIndex.create({...data,battle:b},states,[],[])');
 // Counters are readable by the owner or omniscient viewer only, even
 // while both heroes are visible, and never extend past an observed end.
 const passive={...empty,names:['sniper_keen_scope','modifier_sniper_keen_scope'],
  innates:[[1000,2000,1,41,75,0,1,7,2],[2000,3000,1,41,75,0,1,7,4]]};
 const panel=construct(passive,[[],[]]);
 const value=(t,side)=>panel.innates(1,t,side)[0]?.records[0]?.count;
 assert.equal(value(.999,'all'),undefined);
 assert.equal(value(1,'all'),2);
 assert.equal(value(2,'dire'),4);
 assert.equal(value(2,'rad'),undefined);
 assert.equal(value(2,'unknown'),undefined);
 assert.equal(value(3,'all'),undefined);
 assert.equal(value(1.999,'dire'),2);
 assert.equal(panel.innates(0,2,'all').length,0);
 assert.equal(legacy.innates(1,2,'all').length,0);
 for(const [col,x] of [[1,1000],[2,2],[4,16777215],[5,-1],[6,2],[7,-1],[8,1.5]]){
  const row=passive.innates[0].slice();row[col]=x;
  assert.throws(()=>construct({...passive,innates:[row]},[[],[]]),/innates/);
 }
}
if(require.main===module)check(require('../../../scripts/battle-tests/player.cjs').load);
module.exports={check};
