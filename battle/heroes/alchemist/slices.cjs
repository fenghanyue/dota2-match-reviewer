'use strict';
const assert=require('node:assert/strict');
const greed='alchemist_goblins_greed';
module.exports={
 samples:[
  [58,'9166189874',105350,106750,greed]
 ],
 check({key,id,d,model,index,at,b,start,end}){
  if(key===greed){
   const j=model.slot('alchemist'),hero=d.teams[j]===2?'rad':'dire',enemy=hero==='rad'?'dire':'rad';
   assert.equal(b.casts.length,0);
   assert.equal(b.innates.length,3);
   const read=(t,side)=>index.innates(j,t,side).find(a=>a.key===greed)?.records[0];
   const check=(t,value)=>{
    assert.equal(read(t,'all').count,value);
    assert.equal(read(t,hero).count,value);
    assert.equal(read(t,enemy),undefined);
    assert.equal(read(t,hero).kind,'modifier_alchemist_goblins_greed');
    assert.ok(!at(t).casts.some(c=>c.key===greed));
   };
   check(105.399,2);check(105.4,4);check(106.667,6);check(105.4,4);
   assert.equal(read(105.4,hero).at,105.4);
   assert.ok(!('end' in read(105.4,hero)),'future change revealed');
  }else assert.fail('unhandled fixture '+id+' '+key+' '+start);
 },
 includeInnate(key){return key===greed}
};
