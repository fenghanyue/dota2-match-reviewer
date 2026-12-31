'use strict';
const assert=require('node:assert/strict');
function check({report,by,sum,ids,later,inventory,entries,measurements,rawInnates}){
 // Edda grants an inventory item. Its free level can be selected much later.
 const books=by(report('edda'),'比赛'),bookName='winter_wyvern_eldwurms_edda';
 assert.equal(books.size,+measurements.get('item_eldwurms_edda').持有局数);
 assert.equal(books.size,9);
 for(const x of rawInnates.filter(r=>r.内部名===bookName)){
  const r=books.get(x.比赛);
  assert.equal(r.英雄句柄,x.英雄句柄);
  assert.equal('['+r.先天句柄+']',x.技能句柄);
 }
 for(const [id,r] of books){
  assert.equal(r.核对帧数,ids.get(id).基础帧);
  assert.ok(+r.英雄句柄>0&&+r.先天句柄>0&&+r.书句柄>0&&+r.开局物品栏===16,id);
  if(+r.离栏毫秒<0){
   assert.equal(r.所选技能,'保留至终场');
   assert.ok(+r.升级毫秒===-1&&+r.五级施放===0&&+r.首次五级施放毫秒===-1,id);
   continue;
  }
  assert.equal(entries.get(r.所选技能).所属英雄,'winter_wyvern');
  assert.equal(+r.新等级,+r.原等级+1,id);
  assert.equal(+r.已用点数变化,0,id);
  assert.ok(+r.离栏毫秒<=+r.升级毫秒&&+r.升级毫秒<=+r.首次可见等级变化毫秒,id);
  assert.ok(+r.五级施放>0&&+r.首次五级施放毫秒>=+r.升级毫秒,id);
 }
 const edda=books.get('9166522882');
 assert.equal(+edda.升级毫秒 - +edda.离栏毫秒,17867);
 assert.equal(sum([...books.values()],'五级施放'),339);
}
module.exports={check};
