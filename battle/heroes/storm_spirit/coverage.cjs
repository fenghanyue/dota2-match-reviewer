'use strict';
const assert=require('node:assert/strict');
function check({open,leaps}){
 {
  const k='storm_spirit_overload';
  for(const r of leaps.filter(r=>r.内部名===k)){
   const id=r.比赛,key=id+'/'+k;
  assert.ok(+r.原始发射>0&&+r.其中未见天赋<=+r.待查,key);
  assert.equal(+r.原始发射,+r.发射配对 + +r.待查,key);
  assert.ok(+r.其中兵野<=+r.发射配对&&+r.其中兵野伤害<=+r.同名伤害日志,key);
  assert.ok(+r.最大时间差毫秒<=70&&+r.最大起点距离<=1,key);
   if(+r.发射配对)assert.ok(+r.天赋学习帧>0,key);
   assert.equal(r.绑定幽魂,'0',key);
   assert.ok(+r.起点同帧伤害<=+r.发射配对,key);
  assert.equal(+r.待查,open.filter(g=>g.比赛===id&&g.内部名===k).length,key);
  }
  assert.ok(leaps.some(r=>r.内部名===k&&+r.其中兵野>0),k);
 }
}
module.exports={check,
 effects:["storm_spirit_overload"],
 bounces:["storm_spirit_overload"]
};
