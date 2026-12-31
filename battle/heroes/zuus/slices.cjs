'use strict';
const assert=require('node:assert/strict');
const hands='zuus_lightning_hands';
module.exports={
 samples:[
  [45,'9170099995',1349600,1351700,hands],
  [46,'9170099995',1647400,1652900,hands]
 ],
 check({key,id,d,index,at,b,start}){
  if(key===hands){
   const expected=Array(start===1349600?1:5).fill(2);
   assert.deepEqual(b.actions.map(a=>a[5]),expected);
    assert.equal(b.casts.length,0);
    assert.ok(b.actions.every(a=>a[6]>=0&&a[2]!==a[6]&&a[8]===0));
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

    index.p.overrides['skill:'+key]=false;
    assert.equal(get(0),undefined);
   }
  }else assert.fail('unhandled fixture '+id+' '+key+' '+start);
 },
 ignoreDelay(key){return key==='zuus_thundergods_wrath'}
};
