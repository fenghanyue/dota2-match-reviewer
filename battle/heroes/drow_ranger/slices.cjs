'use strict';
const assert=require('node:assert/strict');
const multi='drow_ranger_multishot';
const frostArrow='drow_ranger_frost_arrows';
module.exports={
 samples:[
  [18,'9166189874',203000,203940,multi],
  [19,'9166189874',1322200,1324250,frostArrow]
 ],
 check({key,id,d,index,at,b,start}){
  if(key===multi){
   index.p.overrides['skill:'+key]=true;
   assert.equal(b.flights.length,0);
   assert.equal(at(203.032).channels.length,0);
   assert.equal(at(203.033).channels[0]?.interrupted,true);
   assert.equal(at(203.733).channels.length,0);
  }else if(key===frostArrow){
   const expected=[1,0];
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

    index.p.overrides['skill:'+key]=false;
    assert.equal(get(0),undefined);
   }
  }else assert.fail('unhandled fixture '+id+' '+key+' '+start);
 }
};
