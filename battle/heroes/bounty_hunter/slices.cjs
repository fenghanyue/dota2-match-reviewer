'use strict';
const assert=require('node:assert/strict');
const jinada='bounty_hunter_jinada';
module.exports={
 samples:[
  [23,'9165679289',511150,512100,jinada],
  [24,'9165679289',1045800,1046800,jinada]
 ],
 check({key,id,d,index,at,b,start}){
  if(key===jinada){
   const expected=[start===511150?2:3];
   assert.deepEqual(b.actions.map(a=>a[5]),expected);

   for(const a of b.actions){
    const ms=a[0],team=d.teams[a[2]]===2?'rad':'dire',enemy=team==='rad'?'dire':'rad';
    const get=(offset,view='all')=>at((ms+offset)/1000,view).actions.find(v=>v.at===ms&&v.key===key);
    index.p.overrides['skill:'+key]=true;
    assert.equal(get(-1),undefined);
    assert.equal(get(0)?.type,a[5]);
    assert.equal(get(759,team)?.actor,a[2]);
    assert.equal(get(760),undefined);
    assert.equal(get(0,enemy),undefined);
    assert.equal(get(0,team).target,undefined);
    assert.equal(get(0,team).amount,undefined);
    assert.ok(a[8]>0&&a[6]>=0&&a[2]!==a[6]);
    index.p.overrides['skill:'+key]=false;
    assert.equal(get(0),undefined);
   }
  }else assert.fail('unhandled fixture '+id+' '+key+' '+start);
 }
};
