'use strict';
const assert=require('node:assert/strict');
function check({path,dir,read,report,by,sum,manifest,base,matches,ids,vision,diagnostics,groups,blind,fields,reference,independent,confirmation,radius,previous,later,measurements,map}){
 assert.equal([...manifest.values()].filter(r=>r.group==='targeted').length,30);
 assert.equal([...manifest.values()].filter(r=>r.group==='validation').length,5);
 assert.equal(manifest.get('9168899849').group,'validation');
 assert.equal([...manifest.values()].filter(r=>r.group==='terminal').length,5);
 assert.equal([...manifest.values()].filter(r=>r.group==='rare').length,2);
 assert.equal([...manifest.values()].filter(r=>r.group==='confirmation').length,5);
 assert.equal([...manifest.values()].filter(r=>r.group==='radius').length,5);
 assert.equal(manifest.size,133);
 assert.equal(ids.size,manifest.size);
 assert.equal(vision.size,ids.size);
 assert.equal(new Set([...manifest.values()].map(r=>r.sha256)).size,manifest.size);
 assert.deepEqual([...new Set(matches.map(r=>r.构建))].sort(),[3,4,5,6,7].map(n=>'dota_v705'+n));
 for(const [id,row] of manifest){
  assert.match(row.sha256,/^[a-f0-9]{64}$/);
  const m=ids.get(id),v=vision.get(id);
  assert.equal(m.分组,row.group,id);
  if(row.build)assert.equal(m.构建,row.build,id);
  assert.equal(v.构建,m.构建,id);
  assert.equal(m.地标一致,'1',id);
  assert.equal(m.异常天赋,'0',id);
  assert.ok(+m.字节>0&&+m.字节<=64*1024*1024,id);
  assert.ok(+v.采样时刻>0&&+v.公开标记检查>0&&+v.隐藏头像检查>0,id);
  for(const [k,col] of [['ability','技能日志'],['item','物品日志'],['damage','伤害日志']])
   if(row[k])assert.equal(m[col],row[k],id+' '+k);
  assert.equal(+m.技能日志 + +m.物品日志,+m.已配对 + +m.未配对,id+' denominator');
  const diag=diagnostics.filter(r=>r.比赛===id);
  for(const [k,label] of [['linearNoSpell','直线未识别'],['trackingNoSpell','追踪未识别'],['unresolvedCaster','来源未知']])
   assert.equal(sum(diag.filter(r=>r.诊断===k),'消息数'),+m[label],id+' '+k);
 }
 assert.equal(sum(matches,'越界存活点'),report('edges').length);
 assert.ok(report('edges').every(r=>Number(Object.values(r).at(-1))<=10.5));
 assert.equal(sum(groups,'局数'),matches.length);
 for(const g of groups){
  const rows=matches.filter(r=>r.分组===g.分组);
  assert.equal(rows.length,+g.局数);
  assert.equal(Math.max(...rows.map(r=>+r.字节)),+g.最大字节);
  for(const k of ['技能日志','物品日志','伤害日志','未配对','额外','有区域实例','有尺寸实例','飞行段','伤害落点','状态时段'])
   assert.equal(sum(rows,k),+g[k],g.分组+' '+k);
  assert.equal(sum(rows,'已配对'),+g.配对);
 }
 assert.deepEqual(['局数','英雄数','技能日志','物品日志','伤害日志'].map(k=>+reference[k]),[19,115,34926,22398,188109]);
 assert.equal(+independent.局数,10);
 // Retain the first measurements before the late end-of-game log fix.
 // The five rechecked fixtures are excluded from the final holdout.
 const second=read(path.join(dir,'../round-2.tsv'));
 assert.equal(second.length,5);
 assert.equal(sum(second,'已配对'),22455);
 assert.equal(sum(second,'未配对'),1);
 for(const prev of second){
  const current=ids.get(prev.比赛);
  assert.equal(current.分组,'terminal');
  for(const col of ['构建','基础帧','技能日志','物品日志','伤害日志'])assert.equal(prev[col],current[col]);
  if(prev.比赛==='9166828402'){
   assert.equal(+prev.未配对,1);
   assert.equal(+current.未配对,0);
   assert.equal(+current.已配对,+prev.已配对+1);
  }
 }
 function compare(rows,group){
  assert.equal(sum(rows,'阵容日志'),+group.技能日志 + +group.物品日志);
  for(const [field,metric] of [['已配对','配对'],['未配对日志','未配对'],['额外选中主体','额外'],['总段','飞行段'],
   ['有区域实例','有区域实例'],['有尺寸实例','有尺寸实例'],['全部实例','全部实例'],['伤害落点','伤害落点'],['有效时段','状态时段']])
   assert.equal(sum(rows,field),+group[metric],field);
  for(const r of rows){
   assert.equal(+r.阵容日志,+r.已配对 + +r.未配对日志,r.内部名);
   assert.equal(+r.伤害落点,+r.英雄落点 + +r.非英雄落点,r.内部名);
   assert.equal(+r.独立开关与触发,+r.自动开 + +r.自动关 + +r.普攻转移 + +r.飞镖转移 + +r.普攻引雷,r.内部名);
   assert.ok(+r.有区域实例<=+r.全部实例&&+r.有尺寸实例<=+r.有区域实例,r.内部名);
   assert.ok(+r.其中已知所属英雄<=+r.非选中主体&&+r.未归属段<=+r.总段,r.内部名);
   assert.ok(+r.中心交叉数>=+r['中心偏差≥1']&&+r.尺寸对照数>=+r.尺寸不符,r.内部名);
  }
 }
 compare(blind,independent);
 compare(confirmation,by(groups,'分组').get('confirmation'));
 compare(radius,by(groups,'分组').get('radius'));
 assert.equal(previous.length,3);
 for(const prev of previous){
  const cur=later[prev.分组].get(prev.内部名);
  for(const k of ['全部实例','可显示施放','专项目标','有区域实例','总段','未归属段','伤害落点','有效时段'])
   assert.equal(cur[k],prev[k],prev.内部名+' '+k);
 }
 compare(fields,Object.fromEntries(Object.keys(reference).map(k=>[k,sum(groups,k)])));
 const historic=report('comparison');
 assert.equal(base.size,602);
 assert.equal(historic.length,base.size);
 for(const r of historic){
  const old=base.get(r.内部名);
  assert.equal(r.原日志,old.logs);
  assert.equal(r.现日志,old.logs);
  assert.equal(+r.现日志,+r.配对 + +r.未配对);
  for(const [k,label] of [['mask','掩码'],['targets','原目标名'],['point','原候选位置'],['radius','原半径候选'],
   ['tracking','原追踪'],['linear','原直线']])assert.equal(r[label],old[k]);
 }
 assert.equal(sum(historic,'原日志'),57324);
 assert.equal(report('unmatched').length,sum(fields,'未配对日志')+sum(fields,'额外选中主体'));
}
module.exports={check};
