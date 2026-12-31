'use strict';
const assert=require('node:assert/strict');
function check({by,sum,manifest,map,supplement,more,all,open,observations,atPacket}){
 const blocksByMatch=by(supplement('blocks'),'比赛');
 assert.deepEqual(new Set(blocksByMatch.keys()),new Set(all.keys()));
 for(const [id,r] of blocksByMatch){
  assert.equal(+r.抵挡特效,+r.肉山 + +r.其他单位 + +r.阵容英雄,id);
  assert.equal(+r.阵容英雄,+r.自身抵挡 + +r.仅有英雄特效,id);
  assert.equal(+r.主栏就绪后冷却,+r.同帧主动使用 + +r.自身抵挡 + +r.仅有自身冷却,id);
  assert.ok(+r.主栏就绪后冷却<=+r.冷却记录&&+r.同帧主动使用<=+r.主动施放,id);
  assert.equal(+r.自身抵挡,+r.画面可查 + +r.英雄不可见,id);
  for(const [field,reason] of [['其他单位','非阵容单位的抵挡特效'],['英雄不可见','抵挡取样时英雄不可见'],['仅有英雄特效','抵挡特效缺少唯一自身物品'],
     ['仅有自身冷却','自身冷却缺少匹配特效']]){
   assert.equal(+r[field],open.filter(x=>x.比赛===id&&x.内部名==='item_sphere'&&x.原因===reason).length,id);
  }
 }
 for(const [cohort,members] of [['main',manifest],['units',more]]){
  const rows=[...members.keys()].map(id=>blocksByMatch.get(id));
  const field=observations.find(r=>r.内部名==='item_sphere'&&r.样本===cohort);
  assert.equal(sum(rows,'自身抵挡'),+field.独立开关与触发);
  assert.equal(sum(rows,'主动施放'),+field.全部实例);
 }
 const wardenBlock=blocksByMatch.get('9166249995');
 assert.deepEqual([wardenBlock.其他单位,wardenBlock.自身抵挡],['1','3']);
 assert.deepEqual(['抵挡特效','肉山','其他单位','阵容英雄'].map(k=>sum([...blocksByMatch.values()],k)),[576,220,1,355]);
 const previewBlock=blocksByMatch.get('9165539324');
 assert.deepEqual([previewBlock.肉山,previewBlock.自身抵挡,previewBlock.同帧暗影冲刺],[10,10,6].map(String));

 assert.equal(atPacket('9166249995',61756,'item_sphere').实体与物品,'9767286');
}
module.exports={check,
 effects:["item_sphere"]
};
