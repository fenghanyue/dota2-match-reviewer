'use strict';
const assert=require('node:assert/strict');
function check({by,sum,manifest,fields,switches,map,more,games,equipment,open,observations}){
 assert.equal(switches.length,+by(fields,'内部名').get('item_power_treads').全部实例);
 assert.ok(new Set(switches.filter(x=>x.对照==='一致').map(x=>x.切换属性)).size===3);

 for(const id of games.keys()){
  const i=equipment.get(id);
  const pending=open.filter(g=>g.比赛===id);
  assert.equal(+i.假腿导出,+i.分组 - +i.多次切换组 + +i.组内多次使用,id);
  assert.equal(+i.分组,+i.血蓝直接符合 + +i.同时转属性 + +i.待查组,id);
  assert.ok(+i.其中转回原属性<=+i.血蓝直接符合&&+i.轮换符合<=+i.前后可查&&+i.前后可查<=+i.分组,id);
  const boots=pending.filter(g=>g.内部名==='item_power_treads');
  assert.equal(+i.待查组,boots.filter(g=>g.原因!=='日志次数减导出次数').length,id);
  const extra=boots.filter(g=>g.原因==='日志次数减导出次数');
  assert.equal(+i.假腿日志 - +i.假腿导出,sum(extra,'补充数据'),id);
  assert.equal(+i.日志差异,extra.reduce((n,g)=>n+Math.abs(+g.补充数据),0),id);
 }

 {
  const k='item_power_treads';
  for(const row of observations.filter(r=>r.内部名===k)){
   const cohort=row.样本,members=cohort==='units'?more:manifest;
   const items=[...members.keys()].map(id=>equipment.get(id));
   if(cohort==='v0.7.0')continue;
   assert.equal(+row.全部实例,sum(items,'假腿导出'),k);
  }
 }
}
module.exports={check,
 effects:["item_power_treads"]
};
